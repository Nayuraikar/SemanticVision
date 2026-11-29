// Command-line front end: sequential reference, OpenMP, NEON, Metal and hybrid CPU+GPU.
#include <algorithm>
#include <charconv>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <exception>
#include <string>
#include <vector>

#include "pagp/backends.hpp"
#include "pagp/gpu.hpp"
#include "pagp/io.hpp"
#include "pagp/kernel.hpp"

namespace {

constexpr const char* kUsage =
    "usage: pagp_kernel run   <workload.bin> <result.bin> [--lab <lab.bin>] [backend options]\n"
    "       pagp_kernel bench <workload.bin> <result.bin> --warmup N --reps N [backend options]\n"
    "       pagp_kernel info  <workload.bin>\n"
    "       pagp_kernel de00  <lab_pairs.bin> <out.bin> [--backend seq|neon]   (6 doubles per pair in, 1 out)\n"
    "       pagp_kernel constants | backends\n"
    "       pagp_kernel metal-probe <op 0..11> <pairs.bin> <out.bin>    (GPU maths accuracy test)\n"
    "backend options: --backend seq|omp|neon|metal|hybrid (default seq)\n"
    "  omp, or hybrid with an OpenMP CPU part: --threads 1..256 (default 1) --schedule static|guided|dynamic\n"
    "                                          --min-parallel WORK (default 2000)\n"
    "  hybrid: --gpu-fraction 0..1 (default 0.5) --hybrid-cpu seq|omp|neon (default omp) --min-gpu DISTANCES\n"
    "  metal, hybrid: --fallback on|off (off: DIAGNOSTIC, pairs the GPU cannot decide keep the GPU value)\n";

struct UsageError {
    std::string what;
};

struct Options {
    std::string backend = "seq", lab;
    pagp::OmpOptions omp;
    pagp::HybridOptions hybrid;
    pagp::MetalOptions metal;
    long warmup = -1, reps = -1;
};

double fraction(const std::string& s) {
    double v = -1.0;
    const auto [end, err] = std::from_chars(s.data(), s.data() + s.size(), v);
    if (err != std::errc{} || end != s.data() + s.size() || !(v >= 0.0 && v <= 1.0))
        throw UsageError{"--gpu-fraction needs a number in [0, 1]"};
    return v;
}

long number(const std::string& s, long lo, long hi, const std::string& flag) {
    long v = 0;
    const auto [end, err] = std::from_chars(s.data(), s.data() + s.size(), v);
    if (err != std::errc{} || end != s.data() + s.size() || v < lo || v > hi)
        throw UsageError{flag + " needs an integer in [" + std::to_string(lo) + ", " + std::to_string(hi) + "]"};
    return v;
}

Options parse(const std::vector<std::string>& args, std::size_t from) {
    Options o;
    bool omp_only = false, hybrid_only = false, gpu_only = false;
    for (std::size_t k = from; k < args.size(); k += 2) {
        const std::string& flag = args[k];
        if (k + 1 >= args.size()) throw UsageError{flag + " needs a value"};
        const std::string& v = args[k + 1];
        if (flag == "--backend") {
            if (v != "seq" && v != "omp" && v != "neon" && v != "metal" && v != "hybrid")
                throw UsageError{"unknown backend " + v};
            o.backend = v;
        } else if (flag == "--gpu-fraction") {
            o.hybrid.gpu_fraction = fraction(v), hybrid_only = true;
        } else if (flag == "--hybrid-cpu") {
            if (v == "seq") o.hybrid.cpu = pagp::CpuBackend::Sequential;
            else if (v == "omp") o.hybrid.cpu = pagp::CpuBackend::Omp;
            else if (v == "neon") o.hybrid.cpu = pagp::CpuBackend::Neon;
            else throw UsageError{"unknown hybrid CPU backend " + v};
            hybrid_only = true;
        } else if (flag == "--min-gpu") {
            o.hybrid.min_gpu_distances = static_cast<std::size_t>(number(v, 0, 1L << 40, flag)), hybrid_only = true;
        } else if (flag == "--fallback") {
            if (v != "on" && v != "off") throw UsageError{"--fallback is on or off"};
            o.metal.fallback = v == "on", gpu_only = true;
        } else if (flag == "--threads") {
            o.omp.threads = static_cast<int>(number(v, 1, 256, flag)), omp_only = true;
        } else if (flag == "--schedule") {
            if (v == "static") o.omp.schedule = pagp::Schedule::Static;
            else if (v == "guided") o.omp.schedule = pagp::Schedule::Guided;
            else if (v == "dynamic") o.omp.schedule = pagp::Schedule::Dynamic;
            else throw UsageError{"unknown schedule " + v};
            omp_only = true;
        } else if (flag == "--min-parallel") {
            o.omp.min_parallel_work = static_cast<std::size_t>(number(v, 0, 1L << 40, flag)), omp_only = true;
        } else if (flag == "--lab") {
            o.lab = v;
        } else if (flag == "--warmup") {
            o.warmup = number(v, 0, 1000000, flag);
        } else if (flag == "--reps") {
            o.reps = number(v, 1, 1000000, flag);
        } else {
            throw UsageError{"unknown option " + flag};
        }
    }
    const bool omp_part = o.backend == "omp" || (o.backend == "hybrid" && o.hybrid.cpu == pagp::CpuBackend::Omp);
    if (omp_only && !omp_part) throw UsageError{"--threads, --schedule and --min-parallel need --backend omp"};
    if (hybrid_only && o.backend != "hybrid") throw UsageError{"hybrid options need --backend hybrid"};
    if (gpu_only && o.backend != "metal" && o.backend != "hybrid") throw UsageError{"--fallback needs a GPU backend"};
    o.hybrid.omp = o.omp;
    o.hybrid.metal = o.metal;
    return o;
}

bool uses_gpu(const Options& o) { return o.backend == "metal" || o.backend == "hybrid"; }

struct Stats {
    int threads = 1;
    pagp::MetalStats metal;
    pagp::HybridStats hybrid;
};

pagp::Result run_backend(const pagp::Workload& w, const Options& o, std::vector<double>* lab, Stats* s) {
    *s = Stats{};
    if (o.backend == "omp") return pagp::compute_omp(w, o.omp, lab, &s->threads);
    if (o.backend == "neon") return pagp::compute_neon(w, lab);
    if (o.backend == "metal") return pagp::compute_metal(w, o.metal, lab, &s->metal);
    if (o.backend == "hybrid") {
        pagp::Result r = pagp::compute_hybrid(w, o.hybrid, lab, &s->hybrid);
        s->metal = s->hybrid.gpu;
        s->threads = s->hybrid.cpu_candidates > 0 ? s->hybrid.cpu_threads : 0;
        return r;
    }
    return pagp::compute(w, lab);
}

/// " key=value ..." for the GPU stages (milliseconds) and, for hybrid, the split.
std::string stage_text(const Options& o, const Stats& s) {
    if (!uses_gpu(o)) return "";
    const pagp::MetalStats& m = s.metal;
    char text[640];
    std::snprintf(text, sizeof text,
                  " alloc_ms=%.6f upload_ms=%.6f encode_ms=%.6f gpu_ms=%.6f wait_ms=%.6f inflight_ms=%.6f "
                  "readback_ms=%.6f fallback_ms=%.6f fallback_pairs=%zu bytes_up=%zu bytes_down=%zu",
                  m.alloc, m.upload, m.encode, m.gpu, m.wait, m.inflight, m.readback, m.fallback, m.fallback_pairs,
                  m.bytes_up, m.bytes_down);
    std::string out = text;
    if (o.backend == "hybrid") {
        const pagp::HybridStats& h = s.hybrid;
        std::snprintf(text, sizeof text,
                      " cpu_candidates=%zu gpu_candidates=%zu split_ms=%.6f cpu_ms=%.6f merge_ms=%.6f",
                      h.cpu_candidates, h.gpu_candidates, h.split, h.cpu, h.merge);
        out += text;
    }
    return out;
}

void describe(const pagp::Workload& w) {
    std::printf("candidates=%zu entries=%zu observers=%zu pairs=%zu distances=%zu adaptation=%s\n", w.candidates,
                w.entries, w.observers.size(), w.pairs.size(),
                w.candidates * w.observers.size() * w.pairs.size(), w.adaptation.enabled ? "on" : "off");
}

/// Times ONLY the backend call (validation, result allocation, calculation). The file is read before; the result is
/// written, compared and freed outside the timed region. Prints one line per measured call, in nanoseconds.
int bench(const pagp::Workload& w, const std::string& out_path, const Options& o) {
    using Clock = std::chrono::steady_clock;
    const auto nanoseconds = [](Clock::time_point a, Clock::time_point b) {
        return static_cast<long long>(std::chrono::duration_cast<std::chrono::nanoseconds>(b - a).count());
    };
    // one-time GPU setup (device, run-time shader compilation, pipelines), then the first call of this process
    const double setup_ms = uses_gpu(o) ? pagp::metal_setup() : 0.0;
    Stats stats;
    const auto cold = Clock::now();
    run_backend(w, o, nullptr, &stats);
    const long long first_ns = nanoseconds(cold, Clock::now());
    const std::string first_stages = stage_text(o, stats);
    for (long k = 0; k < o.warmup; ++k) run_backend(w, o, nullptr, &stats);
    pagp::Result first;
    std::vector<long long> ns;
    std::vector<std::string> stages;
    ns.reserve(static_cast<std::size_t>(o.reps));
    stages.reserve(static_cast<std::size_t>(o.reps));
    long different = 0;
    for (long k = 0; k < o.reps; ++k) {
        const auto start = Clock::now();
        pagp::Result r = run_backend(w, o, nullptr, &stats);
        const auto stop = Clock::now();
        ns.push_back(nanoseconds(start, stop));
        stages.push_back(stage_text(o, stats));
        if (k == 0) first = std::move(r);  // reading every result also keeps the work from being optimised away
        else if (r.de00.size() != first.de00.size()
                 || std::memcmp(r.de00.data(), first.de00.data(), r.de00.size() * sizeof(double)) != 0)
            ++different;
    }
    pagp::write_result(out_path, first);
    std::printf("backend=%s threads_used=%d unstable_repeats=%ld\n", o.backend.c_str(), stats.threads, different);
    std::printf("setup_ms=%.6f first_ns=%lld\n", setup_ms, first_ns);
    if (uses_gpu(o)) std::printf("first_stages%s\n", first_stages.c_str());
    for (std::size_t k = 0; k < ns.size(); ++k) std::printf("ns=%lld%s\n", ns[k], stages[k].c_str());
    return different == 0 ? 0 : 1;
}

int dispatch(const std::vector<std::string>& args) {
    const std::string command = args.empty() ? "" : args[0];
    if (command == "run" && args.size() >= 3) {
        const Options o = parse(args, 3);
        if (o.warmup >= 0 || o.reps >= 0) throw UsageError{"--warmup and --reps belong to bench"};
        const pagp::Workload w = pagp::read_workload(args[1]);
        std::vector<double> lab;
        Stats stats;
        const double setup_ms = uses_gpu(o) ? pagp::metal_setup() : 0.0;
        const pagp::Result r = run_backend(w, o, o.lab.empty() ? nullptr : &lab, &stats);
        pagp::write_result(args[2], r);
        if (!o.lab.empty()) pagp::write_doubles(o.lab, lab);
        describe(w);
        std::printf("backend=%s threads_used=%d\n", o.backend.c_str(), stats.threads);
        if (uses_gpu(o))
            std::printf("device=\"%s\" setup_ms=%.6f%s\n", pagp::metal_device_name().c_str(), setup_ms,
                        stage_text(o, stats).c_str());
        if (!r.de00.empty()) {
            const auto [lo, hi] = std::minmax_element(r.de00.begin(), r.de00.end());
            std::printf("dE00 min=%.6f max=%.6f\n", *lo, *hi);
        }
        return 0;
    }
    if (command == "bench" && args.size() >= 3) {
        const Options o = parse(args, 3);
        if (o.warmup < 0 || o.reps < 1 || !o.lab.empty()) throw UsageError{"bench needs --warmup and --reps"};
        return bench(pagp::read_workload(args[1]), args[2], o);
    }
    if (command == "info" && args.size() == 2) {
        const pagp::Workload w = pagp::read_workload(args[1]);
        pagp::validate(w);
        describe(w);
        return 0;
    }
    if (command == "de00" && args.size() >= 3) {
        const Options o = parse(args, 3);
        if (o.backend != "seq" && o.backend != "neon") throw UsageError{"de00 supports seq and neon"};
        const std::vector<double> in = pagp::read_doubles(args[1]);
        if (in.size() % 6 != 0) throw pagp::KernelError("de00 input needs 6 doubles per pair");
        if (!std::all_of(in.begin(), in.end(), [](double x) { return std::isfinite(x); }))
            throw pagp::KernelError("de00 input has a NaN or infinite value");
        std::vector<double> out;
        if (o.backend == "neon") {
            out = pagp::ciede2000_neon(in);
        } else {
            for (std::size_t k = 0; k < in.size(); k += 6)
                out.push_back(pagp::ciede2000({in[k], in[k + 1], in[k + 2]}, {in[k + 3], in[k + 4], in[k + 5]}));
        }
        pagp::write_doubles(args[2], out);
        return 0;
    }
    if (command == "constants" && args.size() == 1) {
        for (const auto& c : pagp::constants()) {
            std::printf("%s", c.name.c_str());
            for (double x : c.values) std::printf(" %.17g", x);
            std::printf("\n");
        }
        return 0;
    }
    if (command == "backends" && args.size() == 1) {  // what is in this BUILD
        std::printf("seq%s%s%s\n", pagp::has_openmp() ? " omp" : "", pagp::has_neon() ? " neon" : "",
                    pagp::has_metal() ? " metal hybrid" : "");
        return 0;
    }
    if (command == "metal-probe" && args.size() == 4) {
        const int op = static_cast<int>(number(args[1], 0, 11, "op"));
        pagp::write_doubles(args[3], pagp::metal_math_probe(op, pagp::read_doubles(args[2])));
        return 0;
    }
    throw UsageError{""};
}

}  // namespace

int main(int argc, char** argv) {
    try {
        return dispatch({argv + 1, argv + argc});
    } catch (const UsageError& e) {
        if (!e.what.empty()) std::fprintf(stderr, "error: %s\n", e.what.c_str());
        std::fputs(kUsage, stderr);
        return 2;
    } catch (const std::exception& e) {  // KernelError, or std::bad_alloc for a workload too large for this machine
        std::fprintf(stderr, "error: %s\n", e.what());
        return 1;
    }
}

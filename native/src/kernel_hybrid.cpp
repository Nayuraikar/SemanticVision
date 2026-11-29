// Hybrid CPU + GPU. Unit of work = one candidate (its colours, observers and pairs are independent of the others).
//   1. split: candidates [0, n_cpu) -> CPU workload, [n_cpu, B) -> GPU workload (disjoint, together all of them);
//   2. submit the GPU part (returns at once);
//   3. run the CPU part with the unchanged sequential, OpenMP or NEON backend while the GPU works;
//   4. wait for the GPU, then copy each part into its own slice of one result: CPU at offset 0, GPU at n_cpu.
// The CPU slice is bit-identical to the sequential reference; the GPU slice equals the pure Metal result.
#include <algorithm>
#include <chrono>
#include <cmath>

#include "pagp/gpu.hpp"

namespace pagp {
namespace {

using Clock = std::chrono::steady_clock;
double since(Clock::time_point t) { return std::chrono::duration<double, std::milli>(Clock::now() - t).count(); }

Workload slice(const Workload& w, std::size_t first, std::size_t count) {
    const std::size_t stride = w.entries * 3;
    Workload s;
    s.candidates = count;
    s.entries = w.entries;
    s.rgb.assign(w.rgb.begin() + static_cast<std::ptrdiff_t>(first * stride),
                 w.rgb.begin() + static_cast<std::ptrdiff_t>((first + count) * stride));
    s.observers = w.observers;
    s.pairs = w.pairs;
    s.adaptation = w.adaptation;
    return s;
}

Result run_cpu(const Workload& w, const HybridOptions& o, std::vector<double>* lab, int* threads) {
    *threads = 1;
    switch (o.cpu) {
        case CpuBackend::Omp: return compute_omp(w, o.omp, lab, threads);
        case CpuBackend::Neon: return compute_neon(w, lab);
        case CpuBackend::Sequential: break;
    }
    return compute(w, lab);
}

}  // namespace

Result compute_hybrid(const Workload& w, const HybridOptions& o, std::vector<double>* lab, HybridStats* stats) {
    if (!(o.gpu_fraction >= 0.0 && o.gpu_fraction <= 1.0)) throw KernelError("gpu fraction must be in [0, 1]");
    validate(w);  // the whole workload, before any part is started
    const std::size_t nb = w.candidates, nm = w.observers.size(), np = w.pairs.size();
    const std::size_t per_candidate = nm * np, colours_per_candidate = nm * w.entries * 3;
    HybridStats s;
    std::size_t gpu = static_cast<std::size_t>(std::llround(o.gpu_fraction * static_cast<double>(nb)));
    gpu = std::min(gpu, nb);
    if (nb * per_candidate < o.min_gpu_distances) gpu = 0;  // too small to pay for a GPU dispatch
    const std::size_t cpu = nb - gpu;
    s.cpu_candidates = cpu, s.gpu_candidates = gpu;

    auto start = Clock::now();
    const Workload cpu_part = slice(w, 0, cpu), gpu_part = slice(w, cpu, gpu);
    s.split = since(start);

    std::unique_ptr<MetalJob> job;  // if the CPU part throws, ~MetalJob waits for the GPU before anything is released
    if (gpu > 0) job = MetalJob::begin(gpu_part, o.metal, lab != nullptr);

    start = Clock::now();
    Result from_cpu;
    std::vector<double> cpu_lab, gpu_lab;
    if (cpu > 0) from_cpu = run_cpu(cpu_part, o, lab ? &cpu_lab : nullptr, &s.cpu_threads);
    s.cpu = cpu > 0 ? since(start) : 0.0;

    Result from_gpu;
    if (job) from_gpu = job->finish(lab ? &gpu_lab : nullptr, &s.gpu);

    start = Clock::now();
    if (from_cpu.de00.size() != cpu * per_candidate || from_gpu.de00.size() != gpu * per_candidate)
        throw KernelError("hybrid parts do not have the expected sizes");
    Result out{nb, nm, np, std::vector<double>()};
    out.de00.reserve(nb * per_candidate);  // appended in order: no slot can be written twice or skipped
    out.de00.insert(out.de00.end(), from_cpu.de00.begin(), from_cpu.de00.end());
    out.de00.insert(out.de00.end(), from_gpu.de00.begin(), from_gpu.de00.end());
    if (lab) {
        if (cpu_lab.size() != cpu * colours_per_candidate || gpu_lab.size() != gpu * colours_per_candidate)
            throw KernelError("hybrid Lab parts do not have the expected sizes");
        lab->clear();
        lab->reserve(nb * colours_per_candidate);
        lab->insert(lab->end(), cpu_lab.begin(), cpu_lab.end());
        lab->insert(lab->end(), gpu_lab.begin(), gpu_lab.end());
    }
    s.merge = since(start);
    if (stats) *stats = s;
    return out;
}

}  // namespace pagp

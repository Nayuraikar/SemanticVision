#include "pagp/io.hpp"

#include <bit>
#include <cstring>
#include <fstream>
#include <iterator>

namespace pagp {
namespace {

static_assert(std::endian::native == std::endian::little, "the file format is little-endian");

std::vector<char> slurp(const std::string& path) {
    std::ifstream in(path, std::ios::binary);
    if (!in) throw KernelError("cannot open " + path);
    return {std::istreambuf_iterator<char>(in), std::istreambuf_iterator<char>()};
}

class Reader {
public:
    explicit Reader(std::vector<char> data) : data_(std::move(data)) {}
    template <class T>
    void read(T* out, std::size_t count) {
        if (count > remaining() / sizeof(T)) throw KernelError("file is truncated");
        std::memcpy(out, data_.data() + at_, count * sizeof(T));
        at_ += count * sizeof(T);
    }
    template <class T>
    T one() {
        T v{};
        read(&v, 1);
        return v;
    }
    std::size_t remaining() const { return data_.size() - at_; }

private:
    std::vector<char> data_;
    std::size_t at_ = 0;
};

void put(std::ofstream& out, const void* p, std::size_t n) {
    out.write(static_cast<const char*>(p), static_cast<std::streamsize>(n));
}

std::ofstream open_out(const std::string& path) {
    std::ofstream out(path, std::ios::binary | std::ios::trunc);
    if (!out) throw KernelError("cannot write " + path);
    return out;
}

}  // namespace

Workload read_workload(const std::string& path) {
    Reader r(slurp(path));
    char magic[8];
    r.read(magic, 8);
    if (std::memcmp(magic, "PAGPW001", 8) != 0) throw KernelError("not a PAGPW001 workload file");
    const auto nb = r.one<std::uint32_t>(), ne = r.one<std::uint32_t>(), nm = r.one<std::uint32_t>(),
               np = r.one<std::uint32_t>(), flags = r.one<std::uint32_t>();
    r.one<std::uint32_t>();  // reserved
    if (flags > 1) throw KernelError("unknown flags");

    Workload w;
    w.candidates = nb;
    w.entries = ne;
    w.adaptation.enabled = flags == 1;
    r.read(w.adaptation.white_xyz.data(), 3);
    w.adaptation.la = r.one<double>();
    w.adaptation.f = r.one<double>();

    // sizes are checked against the bytes present BEFORE allocating
    constexpr std::size_t kObserverBytes = 8 + 8 * (1 + 9 + 9 + 9 + 3 + 1);
    if (nm > r.remaining() / kObserverBytes) throw KernelError("file is truncated");
    w.observers.resize(nm);
    for (Observer& o : w.observers) {
        o.model = static_cast<Model>(r.one<std::uint32_t>());
        r.one<std::uint32_t>();
        o.blend = r.one<double>();
        r.read(o.matrix.data(), 9);
        r.read(o.plane1.data(), 9);
        r.read(o.plane2.data(), 9);
        r.read(o.separator.data(), 3);
        o.sign1 = r.one<double>();
    }
    if (np > r.remaining() / 8) throw KernelError("file is truncated");
    w.pairs.resize(np);
    for (Pair& p : w.pairs) {
        p.i = r.one<std::uint32_t>();
        p.j = r.one<std::uint32_t>();
    }
    const std::size_t colours = static_cast<std::size_t>(nb) * ne;  // two u32: cannot overflow 64 bits
    if (colours > r.remaining() / (3 * sizeof(double))) throw KernelError("file is truncated");
    w.rgb.resize(colours * 3);
    r.read(w.rgb.data(), w.rgb.size());
    if (r.remaining() != 0) throw KernelError("file has trailing bytes");
    return w;
}

void write_result(const std::string& path, const Result& r) {
    auto out = open_out(path);
    const std::uint32_t head[4] = {static_cast<std::uint32_t>(r.candidates), static_cast<std::uint32_t>(r.observers),
                                   static_cast<std::uint32_t>(r.pairs), 0};
    put(out, "PAGPD001", 8);
    put(out, head, sizeof head);
    put(out, r.de00.data(), r.de00.size() * sizeof(double));
    if (!out.flush()) throw KernelError("write failed: " + path);
}

void write_doubles(const std::string& path, const std::vector<double>& v) {
    auto out = open_out(path);
    put(out, v.data(), v.size() * sizeof(double));
    if (!out.flush()) throw KernelError("write failed: " + path);
}

std::vector<double> read_doubles(const std::string& path) {
    Reader r(slurp(path));
    if (r.remaining() % sizeof(double) != 0) throw KernelError("file size is not a multiple of 8");
    std::vector<double> v(r.remaining() / sizeof(double));
    r.read(v.data(), v.size());
    return v;
}

}  // namespace pagp

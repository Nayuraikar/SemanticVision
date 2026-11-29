// Metal and hybrid CPU+GPU backends. Same inputs and output layout as the sequential reference (kernel.hpp).
// Left out with `make METAL=0`; calling them then throws KernelError.
#pragma once

#include <memory>
#include <string>
#include <vector>

#include "pagp/backends.hpp"
#include "pagp/kernel.hpp"

namespace pagp {

/// Largest |linear RGB| the GPU backend accepts. Double-float shares float's exponent range; larger values are refused
/// (never silently processed). Application colours are within [0, about 2].
inline constexpr double kMetalInputLimit = 1e4;

struct MetalOptions {
    bool fallback = true;  // false: diagnostic only; flagged pairs keep the GPU value
};

/// Milliseconds spent in each part of ONE call (setup is once per process and reported apart).
struct MetalStats {
    double alloc = 0;     // creating or growing shared buffers (0 when reused)
    double upload = 0;    // double -> double-float conversion into shared buffers
    double encode = 0;    // building and committing the command buffer
    double gpu = 0;       // GPU execution time reported by Metal (GPUEndTime - GPUStartTime)
    double wait = 0;      // time the host BLOCKED in waitUntilCompleted
    double inflight = 0;  // commit -> completion observed by the host
    double readback = 0;  // double-float -> double into the result
    double fallback = 0;  // flagged pairs recomputed in double on the host
    std::size_t fallback_pairs = 0;
    std::size_t bytes_up = 0, bytes_down = 0;
};

bool has_metal();
/// Creates the device, compiles the shaders and builds the pipelines (once). Returns the milliseconds it took on the
/// first call. Throws KernelError if there is no usable Metal device or the shaders do not compile.
double metal_setup();
std::string metal_device_name();

Result compute_metal(const Workload& w, const MetalOptions& o = {}, std::vector<double>* lab = nullptr,
                     MetalStats* stats = nullptr);

/// One submitted GPU computation: begin() returns while the GPU works; finish() waits and delivers.
class MetalJob {
public:
    static std::unique_ptr<MetalJob> begin(const Workload& w, const MetalOptions& o, bool want_lab);
    virtual ~MetalJob() = default;  // waits for the GPU if finish() was never called
    virtual Result finish(std::vector<double>* lab, MetalStats* stats) = 0;
};

enum class CpuBackend { Sequential, Omp, Neon };

struct HybridOptions {
    double gpu_fraction = 0.5;  // share of the CANDIDATES given to the GPU (the last ones)
    CpuBackend cpu = CpuBackend::Omp;
    OmpOptions omp;             // used when cpu == Omp
    /// Below this many distances nothing is sent to the GPU.
    std::size_t min_gpu_distances = 0;
    MetalOptions metal;
};

struct HybridStats {
    std::size_t cpu_candidates = 0, gpu_candidates = 0;
    int cpu_threads = 0;
    double split = 0;  // building the two sub-workloads
    double cpu = 0;    // CPU part (runs while the GPU works)
    double merge = 0;  // copying both parts into the one result
    MetalStats gpu;
};

/// Candidates [0, B - n_gpu) run on the CPU, [B - n_gpu, B) on the GPU, n_gpu = round(gpu_fraction * B). The two ranges
/// are disjoint and cover every candidate; each writes its own slice of the output.
Result compute_hybrid(const Workload& w, const HybridOptions& o, std::vector<double>* lab = nullptr,
                      HybridStats* stats = nullptr);

/// GPU double-float function number `op` on pairs (a, b); for accuracy tests (see native/metal/kernel.metal).
std::vector<double> metal_math_probe(int op, const std::vector<double>& ab);

}  // namespace pagp

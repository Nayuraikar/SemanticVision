// Stands in for a backend left out of the build.
#include "pagp/backends.hpp"
#include "pagp/gpu.hpp"

namespace pagp {

#ifndef PAGP_HAS_METAL
namespace {
[[noreturn]] void no_metal() { throw KernelError("the Metal backend is not in this build"); }
}  // namespace
bool has_metal() { return false; }
double metal_setup() { no_metal(); }
std::string metal_device_name() { no_metal(); }
std::unique_ptr<MetalJob> MetalJob::begin(const Workload&, const MetalOptions&, bool) { no_metal(); }
Result compute_metal(const Workload&, const MetalOptions&, std::vector<double>*, MetalStats*) { no_metal(); }
Result compute_hybrid(const Workload&, const HybridOptions&, std::vector<double>*, HybridStats*) { no_metal(); }
std::vector<double> metal_math_probe(int, const std::vector<double>&) { no_metal(); }
#endif

#ifndef PAGP_HAS_OPENMP
bool has_openmp() { return false; }
Result compute_omp(const Workload&, const OmpOptions&, std::vector<double>*, int*) {
    throw KernelError("the OpenMP backend is not in this build");
}
#endif

#ifndef PAGP_HAS_NEON
bool has_neon() { return false; }
Result compute_neon(const Workload&, std::vector<double>*) {
    throw KernelError("the NEON backend is not in this build");
}
std::vector<double> ciede2000_neon(const std::vector<double>&) {
    throw KernelError("the NEON backend is not in this build");
}
#endif

}  // namespace pagp

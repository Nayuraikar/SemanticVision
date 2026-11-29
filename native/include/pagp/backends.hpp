// CPU backends next to the sequential reference (kernel.hpp). Same inputs, same output layout, same double precision.
// Each can be left out of a build (make OPENMP=0 / NEON=0); calling a missing one throws KernelError.
#pragma once

#include <cstddef>
#include <vector>

#include "pagp/kernel.hpp"

namespace pagp {

enum class Schedule { Static, Guided, Dynamic };  // Dynamic (chunk 1) exists to stress interleavings in tests

struct OmpOptions {
    int threads = 1;  // 1..256
    Schedule schedule = Schedule::Static;
    /// Below this many work units (perceived colours + distances) the region runs on one thread.
    /// A fixed starting value chosen before benchmarking; not tuned.
    std::size_t min_parallel_work = 2000;
};

bool has_openmp();
bool has_neon();

/// OpenMP. `threads_used` (optional) receives the actual team size.
Result compute_omp(const Workload& w, const OmpOptions& o, std::vector<double>* lab = nullptr,
                   int* threads_used = nullptr);

/// Single thread, ARM NEON (2 x double): arithmetic is vectorised; cbrt, hypot, atan2, sin, cos, exp and pow are
/// scalar libm calls made once per lane. See native/README.md.
Result compute_neon(const Workload& w, std::vector<double>* lab = nullptr);

/// NEON CIEDE2000 of n colour pairs given as 6 doubles each (an odd last pair uses the scalar function).
std::vector<double> ciede2000_neon(const std::vector<double>& pairs6);

}  // namespace pagp

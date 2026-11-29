// OpenMP backend. It calls the SAME compiled per-colour and per-pair functions as the sequential reference; only the
// loops are shared out. Two phases inside one parallel region:
//   1. perceive: iterations = (candidate, observer) tile x entry; iteration k writes only seen[k].
//   2. distances: iterations = tile x pair; iteration (t, k) writes only de00[t*P + k]; reads seen[], written in phase 1.
// The implicit barrier at the end of phase 1 orders every write of seen[] before every read. No other shared writes
// (the two flags are OpenMP reductions). default(none) makes the compiler reject any undeclared sharing.
#include <omp.h>

#include <cmath>

#include "detail.hpp"
#include "pagp/backends.hpp"

namespace pagp {

Result compute_omp(const Workload& w, const OmpOptions& o, std::vector<double>* lab, int* threads_used) {
    if (o.threads < 1 || o.threads > 256) throw KernelError("threads must be in [1, 256]");
    validate(w);
    const std::size_t nb = w.candidates, ne = w.entries, nm = w.observers.size(), np = w.pairs.size();
    const std::size_t tiles = nb * nm;
    Result out{nb, nm, np, std::vector<double>(tiles * np)};
    std::vector<Vec3> seen(tiles * ne);  // perceived Lab, [b][m][e]
    const Mat3 cat = detail::adaptation_matrix(w);
    const bool parallel = o.threads > 1 && tiles * ne + tiles * np >= o.min_parallel_work;
    const int team = parallel ? o.threads : 1;

    omp_set_dynamic(0);  // ask for exactly `team` threads
    switch (o.schedule) {  // applied by schedule(runtime) below
        case Schedule::Static: omp_set_schedule(omp_sched_static, 0); break;  // equal contiguous blocks
        case Schedule::Guided: omp_set_schedule(omp_sched_guided, 64); break;
        case Schedule::Dynamic: omp_set_schedule(omp_sched_dynamic, 1); break;
    }

    int used = 1, bad_lab = 0, bad_distance = 0;
    double* const distances = out.de00.data();
    Vec3* const perceived = seen.data();
#pragma omp parallel num_threads(team) default(none) shared(w, cat, used, distances, perceived) \
    firstprivate(tiles, ne, nm, np) reduction(| : bad_lab, bad_distance)
    {
#pragma omp single nowait
        used = omp_get_num_threads();

#pragma omp for collapse(2) schedule(runtime)
        for (std::size_t t = 0; t < tiles; ++t)
            for (std::size_t e = 0; e < ne; ++e) {
                const std::size_t b = t / nm, m = t % nm;
                perceived[t * ne + e] = detail::perceive_colour(w, cat, w.observers[m], &w.rgb[(b * ne + e) * 3]);
                bad_lab |= !detail::finite(perceived[t * ne + e].data(), 3);
            }
        // implicit barrier: all of perceived[] is written
#pragma omp for collapse(2) schedule(runtime)
        for (std::size_t t = 0; t < tiles; ++t)
            for (std::size_t k = 0; k < np; ++k) {
                const double d = ciede2000(perceived[t * ne + w.pairs[k].i], perceived[t * ne + w.pairs[k].j]);
                distances[t * np + k] = d;
                bad_distance |= !std::isfinite(d);
            }
    }
    // exceptions must not leave a parallel region: report afterwards, with the reference's messages
    if (bad_lab) throw KernelError("a perceived colour is not finite");
    if (bad_distance) throw KernelError("a distance is not finite");

    if (lab) {
        lab->clear();
        lab->reserve(seen.size() * 3);
        for (const Vec3& v : seen) lab->insert(lab->end(), v.begin(), v.end());
    }
    if (threads_used) *threads_used = used;
    return out;
}

bool has_openmp() { return true; }

}  // namespace pagp

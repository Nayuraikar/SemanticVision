// ARM NEON backend: two doubles per register, one thread. A HYBRID, not a fully vectorised kernel.
//
// VECTOR (IEEE-exact NEON instructions: add, sub, mul, div, sqrt, negate, compare, bit select):
//   white-point matrices, clipping, observer matrices, Brettel half-plane choice, severity blend, the Lab matrix,
//   white division and L*a*b* combination; in CIEDE2000 every sum, product, quotient, square root and branch.
// SCALAR (libm, one call per lane, because NEON has no instruction for them):
//   cbrt (and the Lab curve's branch), hypot, atan2, sin, cos, exp, pow(x, 7).
// Not used on purpose: fused multiply-add (vfmaq), reciprocal/sqrt estimates, vendor or hand-made transcendental
// approximations. Every operation has the same operands in the same order as src/kernel.cpp, so results are expected to
// be bit-identical to the reference; tests check that, not only the tolerances.
#include <arm_neon.h>

#include <cmath>

#include "detail.hpp"
#include "pagp/backends.hpp"

namespace pagp {
namespace {

using f64x2 = float64x2_t;

struct Triple {
    f64x2 x, y, z;
};

inline f64x2 k2(double v) { return vdupq_n_f64(v); }
inline f64x2 add(f64x2 a, f64x2 b) { return vaddq_f64(a, b); }
inline f64x2 sub(f64x2 a, f64x2 b) { return vsubq_f64(a, b); }
inline f64x2 mul(f64x2 a, f64x2 b) { return vmulq_f64(a, b); }
inline f64x2 divide(f64x2 a, f64x2 b) { return vdivq_f64(a, b); }
inline f64x2 root(f64x2 a) { return vsqrtq_f64(a); }
inline f64x2 pick(uint64x2_t mask, f64x2 yes, f64x2 no) { return vbslq_f64(mask, yes, no); }
inline f64x2 make(double lane0, double lane1) { return vsetq_lane_f64(lane1, vdupq_n_f64(lane0), 1); }

/// Scalar fallback: apply a libm function to each lane.
template <class Fn>
inline f64x2 lanes(f64x2 a, Fn fn) {
    return make(fn(vgetq_lane_f64(a, 0)), fn(vgetq_lane_f64(a, 1)));
}
template <class Fn>
inline f64x2 lanes(f64x2 a, f64x2 b, Fn fn) {
    return make(fn(vgetq_lane_f64(a, 0), vgetq_lane_f64(b, 0)), fn(vgetq_lane_f64(a, 1), vgetq_lane_f64(b, 1)));
}
inline f64x2 hypot2(f64x2 a, f64x2 b) {
    return lanes(a, b, [](double x, double y) { return std::hypot(x, y); });
}
inline f64x2 sin2(f64x2 a) { return lanes(a, [](double x) { return std::sin(x); }); }
inline f64x2 cos2(f64x2 a) { return lanes(a, [](double x) { return std::cos(x); }); }
inline f64x2 pow7(f64x2 a) { return lanes(a, [](double x) { return std::pow(x, 7); }); }

/// std::min(std::max(x, 0), 1) with compare-and-select, so signed zeros and NaN behave as in the reference.
inline f64x2 clip(f64x2 x) {
    x = pick(vcltq_f64(x, k2(0.0)), k2(0.0), x);
    return pick(vcltq_f64(k2(1.0), x), k2(1.0), x);
}
inline Triple clip(const Triple& v) { return {clip(v.x), clip(v.y), clip(v.z)}; }

inline f64x2 dot(double m0, double m1, double m2, const Triple& v) {
    return add(add(mul(k2(m0), v.x), mul(k2(m1), v.y)), mul(k2(m2), v.z));
}
inline Triple matrix(const Mat3& m, const Triple& v) {
    return {dot(m[0], m[1], m[2], v), dot(m[3], m[4], m[5], v), dot(m[6], m[7], m[8], v)};
}

Triple simulate(const Observer& o, const Triple& input) {
    if (o.model == Model::None) return input;
    const Triple rgb = clip(input);
    Triple full;
    if (o.model == Model::Matrix) {
        full = clip(matrix(o.matrix, rgb));
    } else {
        const Triple lms = matrix(detail::kRgbToLms, rgb);
        const f64x2 side = dot(o.separator[0], o.separator[1], o.separator[2], {lms.x, lms.y, lms.z});
        const f64x2 sign = sub(pick(vcgtq_f64(side, k2(0.0)), k2(1.0), k2(0.0)),
                               pick(vcltq_f64(side, k2(0.0)), k2(1.0), k2(0.0)));
        const uint64x2_t first = vceqq_f64(sign, k2(o.sign1));
        // both half-planes are evaluated; each lane keeps its own
        const Triple p = matrix(o.plane1, lms), q = matrix(o.plane2, lms);
        full = clip(matrix(detail::kLmsToRgb,
                           {pick(first, p.x, q.x), pick(first, p.y, q.y), pick(first, p.z, q.z)}));
    }
    const f64x2 keep = k2(1.0 - o.blend), take = k2(o.blend);
    return {clip(add(mul(keep, rgb.x), mul(take, full.x))), clip(add(mul(keep, rgb.y), mul(take, full.y))),
            clip(add(mul(keep, rgb.z), mul(take, full.z)))};
}

/// Two consecutive interleaved RGB colours -> their Lab, written to separate L, a, b arrays.
void perceive2(const Workload& w, const Mat3& cat, const Observer& o, const double* rgb6, double* l, double* a,
               double* b) {
    const float64x2x3_t loaded = vld3q_f64(rgb6);  // de-interleaves into R, G, B
    Triple v = {loaded.val[0], loaded.val[1], loaded.val[2]};
    if (w.adaptation.enabled) v = matrix(detail::kXyzToRgb, matrix(cat, matrix(detail::kRgbToXyz, v)));
    const Triple xyz = matrix(detail::kRgbToXyz, simulate(o, v));
    const auto curve = [](double t) { return detail::lab_f(t); };
    const f64x2 fx = lanes(divide(xyz.x, k2(detail::kD65[0])), curve);
    const f64x2 fy = lanes(divide(xyz.y, k2(detail::kD65[1])), curve);
    const f64x2 fz = lanes(divide(xyz.z, k2(detail::kD65[2])), curve);
    vst1q_f64(l, sub(mul(k2(116.0), fy), k2(16.0)));
    vst1q_f64(a, mul(k2(500.0), sub(fx, fy)));
    vst1q_f64(b, mul(k2(200.0), sub(fy, fz)));
}

/// Two CIEDE2000 distances at once; line by line the same arithmetic as pagp::ciede2000.
f64x2 ciede2000x2(f64x2 l1, f64x2 a1, f64x2 b1, f64x2 l2, f64x2 a2, f64x2 b2) {
    using detail::kDegToRad;
    const f64x2 zero = k2(0.0), one = k2(1.0), two = k2(2.0), half = k2(0.5);
    const f64x2 deg = k2(kDegToRad), c25 = k2(std::pow(25.0, 7));
    const f64x2 cb = divide(add(hypot2(a1, b1), hypot2(a2, b2)), two);
    const f64x2 cb7 = pow7(cb);
    const f64x2 g = mul(half, sub(one, root(divide(cb7, add(cb7, c25)))));
    const f64x2 a1p = mul(add(one, g), a1), a2p = mul(add(one, g), a2);
    const f64x2 c1p = hypot2(a1p, b1), c2p = hypot2(a2p, b2);
    const auto hue = [](f64x2 y, f64x2 x) {
        const f64x2 h = mul(lanes(y, x, [](double p, double q) { return std::atan2(p, q); }),
                            k2(detail::kRadToDeg));
        return pick(vcltq_f64(h, k2(0.0)), add(h, k2(360.0)), h);
    };
    const f64x2 h1p = hue(b1, a1p), h2p = hue(b2, a2p);
    const f64x2 dl = sub(l2, l1), dc = sub(c2p, c1p);
    const f64x2 raw = sub(h2p, h1p);
    // hue wrap: subtract 360 above 180, else add 360 below -180, else keep (exactly +-180 is kept)
    f64x2 dh = pick(vcgtq_f64(raw, k2(180.0)), sub(raw, k2(360.0)),
                    pick(vcltq_f64(raw, k2(-180.0)), add(raw, k2(360.0)), raw));
    const uint64x2_t achromatic = vceqq_f64(mul(c1p, c2p), zero);
    dh = pick(achromatic, zero, dh);
    const f64x2 dH = mul(mul(two, root(mul(c1p, c2p))), sin2(divide(mul(dh, deg), two)));
    const f64x2 lb = divide(add(l1, l2), two), cbp = divide(add(c1p, c2p), two);
    const f64x2 hs = add(h1p, h2p);
    // mean hue: the 180-degree decision uses the same comparison as the reference on bit-identical hues
    const f64x2 wrapped = pick(vcltq_f64(hs, k2(360.0)), divide(add(hs, k2(360.0)), two),
                               divide(sub(hs, k2(360.0)), two));
    f64x2 hb = pick(vcleq_f64(vabsq_f64(sub(h1p, h2p)), k2(180.0)), divide(hs, two), wrapped);
    hb = pick(achromatic, hs, hb);
    const f64x2 t1 = mul(k2(0.17), cos2(mul(sub(hb, k2(30.0)), deg)));
    const f64x2 t2 = mul(k2(0.24), cos2(mul(mul(two, hb), deg)));
    const f64x2 t3 = mul(k2(0.32), cos2(mul(add(mul(k2(3.0), hb), k2(6.0)), deg)));
    const f64x2 t4 = mul(k2(0.20), cos2(mul(sub(mul(k2(4.0), hb), k2(63.0)), deg)));
    const f64x2 t = sub(add(add(sub(one, t1), t2), t3), t4);
    const f64x2 u = divide(sub(hb, k2(275.0)), k2(25.0));
    const f64x2 dtheta = mul(k2(30.0), lanes(vnegq_f64(mul(u, u)), [](double x) { return std::exp(x); }));
    const f64x2 cbp7 = pow7(cbp);
    const f64x2 rc = mul(two, root(divide(cbp7, add(cbp7, c25))));
    const f64x2 l50 = mul(sub(lb, k2(50.0)), sub(lb, k2(50.0)));
    const f64x2 sl = add(one, divide(mul(k2(0.015), l50), root(add(k2(20.0), l50))));
    const f64x2 sc = add(one, mul(k2(0.045), cbp));
    const f64x2 sh = add(one, mul(mul(k2(0.015), cbp), t));
    const f64x2 rt = mul(vnegq_f64(sin2(mul(mul(two, dtheta), deg))), rc);
    const f64x2 x = divide(dl, sl), y = divide(dc, sc), z = divide(dH, sh);
    return root(add(add(add(mul(x, x), mul(y, y)), mul(z, z)), mul(mul(rt, y), z)));
}

inline f64x2 gather(const double* v, std::size_t i, std::size_t j) {
    return vcombine_f64(vld1_f64(v + i), vld1_f64(v + j));
}

}  // namespace

Result compute_neon(const Workload& w, std::vector<double>* lab) {
    validate(w);
    const std::size_t nb = w.candidates, ne = w.entries, nm = w.observers.size(), np = w.pairs.size();
    Result out{nb, nm, np, std::vector<double>(nb * nm * np)};
    if (lab) lab->assign(nb * nm * ne * 3, 0.0);
    const Mat3 cat = detail::adaptation_matrix(w);
    std::vector<double> l(ne), a(ne), b(ne);  // perceived Lab of one tile, one array per component
    for (std::size_t c = 0; c < nb; ++c) {
        for (std::size_t m = 0; m < nm; ++m) {
            const double* rgb = w.rgb.data() + c * ne * 3;
            std::size_t e = 0;
            for (; e + 2 <= ne; e += 2)
                perceive2(w, cat, w.observers[m], rgb + e * 3, &l[e], &a[e], &b[e]);
            if (e < ne) {  // scalar tail
                const Vec3 v = detail::perceive_colour(w, cat, w.observers[m], rgb + e * 3);
                l[e] = v[0], a[e] = v[1], b[e] = v[2];
            }
            if (!detail::finite(l.data(), ne) || !detail::finite(a.data(), ne) || !detail::finite(b.data(), ne))
                throw KernelError("a perceived colour is not finite");
            if (lab)
                for (std::size_t k = 0; k < ne; ++k) {
                    double* at = lab->data() + ((c * nm + m) * ne + k) * 3;
                    at[0] = l[k], at[1] = a[k], at[2] = b[k];
                }
            double* row = out.de00.data() + (c * nm + m) * np;
            std::size_t k = 0;
            for (; k + 2 <= np; k += 2) {
                const std::size_t i0 = w.pairs[k].i, j0 = w.pairs[k].j, i1 = w.pairs[k + 1].i, j1 = w.pairs[k + 1].j;
                vst1q_f64(row + k, ciede2000x2(gather(l.data(), i0, i1), gather(a.data(), i0, i1),
                                               gather(b.data(), i0, i1), gather(l.data(), j0, j1),
                                               gather(a.data(), j0, j1), gather(b.data(), j0, j1)));
            }
            if (k < np) {  // scalar tail
                const std::size_t i = w.pairs[k].i, j = w.pairs[k].j;
                row[k] = ciede2000({l[i], a[i], b[i]}, {l[j], a[j], b[j]});
            }
            if (!detail::finite(row, np)) throw KernelError("a distance is not finite");
        }
    }
    return out;
}

std::vector<double> ciede2000_neon(const std::vector<double>& in) {
    if (in.size() % 6 != 0) throw KernelError("de00 input needs 6 doubles per pair");
    const std::size_t n = in.size() / 6;
    std::vector<double> out(n);
    std::size_t k = 0;
    for (; k + 2 <= n; k += 2) {
        const double *p = &in[6 * k], *q = p + 6;
        vst1q_f64(&out[k], ciede2000x2(make(p[0], q[0]), make(p[1], q[1]), make(p[2], q[2]), make(p[3], q[3]),
                                       make(p[4], q[4]), make(p[5], q[5])));
    }
    if (k < n) {
        const double* p = &in[6 * k];
        out[k] = ciede2000({p[0], p[1], p[2]}, {p[3], p[4], p[5]});
    }
    return out;
}

bool has_neon() { return true; }

}  // namespace pagp

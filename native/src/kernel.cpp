// Sequential reference. Operation order follows the Python reference deliberately; do not "simplify" the arithmetic
// (compiled without -ffast-math and with -ffp-contract=off).
#include "pagp/kernel.hpp"

#include "detail.hpp"

#include <algorithm>
#include <cmath>
#include <limits>

namespace pagp {
using namespace detail;
namespace {

inline Vec3 mul(const Mat3& m, const Vec3& v) {
    return {m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
            m[6] * v[0] + m[7] * v[1] + m[8] * v[2]};
}

Mat3 mul(const Mat3& a, const Mat3& b) {
    Mat3 out{};
    for (int r = 0; r < 3; ++r)
        for (int c = 0; c < 3; ++c)
            out[3 * r + c] = a[3 * r] * b[c] + a[3 * r + 1] * b[3 + c] + a[3 * r + 2] * b[6 + c];
    return out;
}

inline double clip01(double x) { return std::min(std::max(x, 0.0), 1.0); }
inline Vec3 clip01(const Vec3& v) { return {clip01(v[0]), clip01(v[1]), clip01(v[2])}; }

inline double sign(double x) { return static_cast<double>((x > 0.0) - (x < 0.0)); }

/// CIECAM16 degree of adaptation, limited to [0, 1] as in distance.perceived.
double adaptation_degree(const Adaptation& a) {
    return clip01(a.f * (1.0 - (1.0 / 3.6) * std::exp((-a.la - 42.0) / 92.0)));
}

/// XYZ -> XYZ adaptation from the scene white to D65.
Mat3 cat16_matrix(const Adaptation& a) {
    const Vec3 ws = mul(kCat16, a.white_xyz), wd = mul(kCat16, kD65);
    const double d = adaptation_degree(a);
    Mat3 scaled = kCat16Inv;  // M16^-1 * diag(gain)
    for (int c = 0; c < 3; ++c) {
        const double gain = d * wd[c] / ws[c] + (1.0 - d);
        for (int r = 0; r < 3; ++r) scaled[3 * r + c] *= gain;
    }
    return mul(scaled, kCat16);
}

inline Vec3 adapt(const Mat3& m, const Vec3& rgb) { return mul(kXyzToRgb, mul(m, mul(kRgbToXyz, rgb))); }

Vec3 simulate(const Observer& o, const Vec3& input) {
    if (o.model == Model::None) return input;
    const Vec3 rgb = clip01(input);  // the reference clips BEFORE any observer model
    Vec3 full;
    if (o.model == Model::Matrix) {
        full = clip01(mul(o.matrix, rgb));
    } else {
        const Vec3 lms = mul(kRgbToLms, rgb);
        const double side = lms[0] * o.separator[0] + lms[1] * o.separator[1] + lms[2] * o.separator[2];
        full = clip01(mul(kLmsToRgb, mul(sign(side) == o.sign1 ? o.plane1 : o.plane2, lms)));
    }
    Vec3 out;
    for (int c = 0; c < 3; ++c) out[c] = clip01((1.0 - o.blend) * rgb[c] + o.blend * full[c]);
    return out;
}

Vec3 linear_to_lab(const Vec3& rgb) {
    const Vec3 xyz = mul(kRgbToXyz, rgb);
    const double fx = lab_f(xyz[0] / kD65[0]), fy = lab_f(xyz[1] / kD65[1]), fz = lab_f(xyz[2] / kD65[2]);
    return {116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)};
}

/// Hue angle in degrees with Python's `% 360` (a tiny negative angle rounds to exactly 360, as there).
inline double hue_deg(double b, double a) {
    const double h = std::atan2(b, a) * kRadToDeg;
    return h < 0.0 ? h + 360.0 : h;
}

std::size_t checked_mul(std::size_t a, std::size_t b) {
    if (b != 0 && a > std::numeric_limits<std::size_t>::max() / b) throw KernelError("size overflows");
    return a * b;
}

}  // namespace

namespace detail {

Mat3 adaptation_matrix(const Workload& w) { return w.adaptation.enabled ? cat16_matrix(w.adaptation) : Mat3{}; }

Vec3 perceive_colour(const Workload& w, const Mat3& cat, const Observer& o, const double* p) {
    Vec3 rgb = {p[0], p[1], p[2]};
    if (w.adaptation.enabled) rgb = adapt(cat, rgb);
    return linear_to_lab(simulate(o, rgb));
}

}  // namespace detail

double ciede2000(const Vec3& lab1, const Vec3& lab2) {
    const double l1 = lab1[0], a1 = lab1[1], b1 = lab1[2];
    const double l2 = lab2[0], a2 = lab2[1], b2 = lab2[2];
    const double pow25_7 = std::pow(25.0, 7);
    const double cb = (std::hypot(a1, b1) + std::hypot(a2, b2)) / 2.0;
    const double g = 0.5 * (1.0 - std::sqrt(std::pow(cb, 7) / (std::pow(cb, 7) + pow25_7)));
    const double a1p = (1.0 + g) * a1, a2p = (1.0 + g) * a2;
    const double c1p = std::hypot(a1p, b1), c2p = std::hypot(a2p, b2);
    const double h1p = hue_deg(b1, a1p), h2p = hue_deg(b2, a2p);
    const double dl = l2 - l1;
    const double dc = c2p - c1p;
    double dh = h2p - h1p;
    if (dh > 180.0) dh -= 360.0;
    else if (dh < -180.0) dh += 360.0;
    const bool achromatic = c1p * c2p == 0.0;
    if (achromatic) dh = 0.0;
    const double dH = 2.0 * std::sqrt(c1p * c2p) * std::sin(dh * kDegToRad / 2.0);
    const double lb = (l1 + l2) / 2.0;
    const double cbp = (c1p + c2p) / 2.0;
    const double hs = h1p + h2p;
    double hb = std::abs(h1p - h2p) <= 180.0 ? hs / 2.0 : (hs < 360.0 ? (hs + 360.0) / 2.0 : (hs - 360.0) / 2.0);
    if (achromatic) hb = hs;
    const double t = 1.0 - 0.17 * std::cos((hb - 30.0) * kDegToRad) + 0.24 * std::cos(2.0 * hb * kDegToRad)
                     + 0.32 * std::cos((3.0 * hb + 6.0) * kDegToRad) - 0.20 * std::cos((4.0 * hb - 63.0) * kDegToRad);
    const double u = (hb - 275.0) / 25.0;
    const double dtheta = 30.0 * std::exp(-(u * u));
    const double rc = 2.0 * std::sqrt(std::pow(cbp, 7) / (std::pow(cbp, 7) + pow25_7));
    const double l50 = (lb - 50.0) * (lb - 50.0);
    const double sl = 1.0 + 0.015 * l50 / std::sqrt(20.0 + l50);
    const double sc = 1.0 + 0.045 * cbp;
    const double sh = 1.0 + 0.015 * cbp * t;
    const double rt = -std::sin(2.0 * dtheta * kDegToRad) * rc;
    const double x = dl / sl, y = dc / sc, z = dH / sh;
    // |rt| <= 2 sin 60 deg < 2, so the quadratic form is non-negative; no clamp is needed
    return std::sqrt(x * x + y * y + z * z + rt * y * z);
}

void validate(const Workload& w) {
    if (w.rgb.size() != checked_mul(checked_mul(w.candidates, w.entries), 3))
        throw KernelError("rgb must hold candidates * entries * 3 values");
    if (!finite(w.rgb.data(), w.rgb.size())) throw KernelError("rgb has a NaN or infinite value");
    for (const Pair& p : w.pairs)
        if (p.i >= w.entries || p.j >= w.entries) throw KernelError("pair index out of range");
    for (const Observer& o : w.observers) {
        if (o.model != Model::None && o.model != Model::Matrix && o.model != Model::Brettel)
            throw KernelError("unknown observer model");
        if (!(o.blend >= 0.0 && o.blend <= 1.0)) throw KernelError("observer blend must be in [0, 1]");
        if (!finite(o.matrix.data(), 9) || !finite(o.plane1.data(), 9) || !finite(o.plane2.data(), 9)
            || !finite(o.separator.data(), 3) || !(o.sign1 == -1.0 || o.sign1 == 0.0 || o.sign1 == 1.0))
            throw KernelError("observer parameters are not finite, or sign1 is not -1, 0 or 1");
    }
    if (w.adaptation.enabled) {
        const Adaptation& a = w.adaptation;
        if (!finite(a.white_xyz.data(), 3) || !std::isfinite(a.la) || !std::isfinite(a.f) || a.la < 0.0)
            throw KernelError("adaptation parameters must be finite, with L_A >= 0");
        const Vec3 cone = mul(kCat16, a.white_xyz);
        if (!(cone[0] > 0.0 && cone[1] > 0.0 && cone[2] > 0.0))
            throw KernelError("white point must give positive CAT16 cone responses");
    }
    checked_mul(checked_mul(w.candidates, w.observers.size()), w.pairs.size());
}

Result compute(const Workload& w, std::vector<double>* lab) {
    validate(w);
    const std::size_t nb = w.candidates, ne = w.entries, nm = w.observers.size(), np = w.pairs.size();
    Result out{nb, nm, np, std::vector<double>(nb * nm * np)};
    if (lab) lab->assign(checked_mul(checked_mul(checked_mul(nb, nm), ne), 3), 0.0);

    const Mat3 cat = adaptation_matrix(w);
    std::vector<Vec3> seen(ne);  // perceived Lab of one candidate under one observer
    for (std::size_t b = 0; b < nb; ++b) {
        for (std::size_t m = 0; m < nm; ++m) {
            for (std::size_t e = 0; e < ne; ++e) {
                seen[e] = perceive_colour(w, cat, w.observers[m], &w.rgb[(b * ne + e) * 3]);
                if (!finite(seen[e].data(), 3)) throw KernelError("a perceived colour is not finite");
                if (lab) std::copy(seen[e].begin(), seen[e].end(), lab->begin() + (((b * nm + m) * ne + e) * 3));
            }
            double* row = out.de00.data() + (b * nm + m) * np;
            for (std::size_t k = 0; k < np; ++k) {
                row[k] = ciede2000(seen[w.pairs[k].i], seen[w.pairs[k].j]);
                if (!std::isfinite(row[k])) throw KernelError("a distance is not finite");
            }
        }
    }
    return out;
}

std::vector<NamedConstant> constants() {
    const auto v = [](const auto& a) { return std::vector<double>(a.begin(), a.end()); };
    return {{"M_RGB2XYZ", v(kRgbToXyz)}, {"M_XYZ2RGB", v(kXyzToRgb)}, {"D65_XYZ", v(kD65)}, {"M16", v(kCat16)},
            {"M16_INV", v(kCat16Inv)},   {"M_RGB2LMS", v(kRgbToLms)}, {"M_LMS2RGB", v(kLmsToRgb)}};
}

}  // namespace pagp

// PAGP kernel on the GPU in double-float ("float-float") arithmetic: MSL has no 64-bit float.
// MUST be compiled with safe math: the error-free transformations below are destroyed by reassociation.
// Operation order follows src/kernel.cpp (which follows the Python reference).
#include <metal_stdlib>
using namespace metal;
#pragma clang fp contract(off)

typedef pagp_dd dd;

// ---------------------------------------------------------------- double-float arithmetic (Dekker / Knuth)
inline dd quick_two_sum(float a, float b) { float s = a + b; return dd(s, b - (s - a)); }          // |a| >= |b|
inline dd two_sum(float a, float b) { float s = a + b; float v = s - a; return dd(s, (a - (s - v)) + (b - v)); }
inline dd two_prod(float a, float b) { float p = a * b; return dd(p, fma(a, b, -p)); }
inline dd D(float a) { return dd(a, 0.0f); }

inline dd add(dd a, dd b) {
    dd s = two_sum(a.x, b.x), t = two_sum(a.y, b.y);
    s.y += t.x;
    s = quick_two_sum(s.x, s.y);
    s.y += t.y;
    return quick_two_sum(s.x, s.y);
}
inline dd sub(dd a, dd b) { return add(a, -b); }
inline dd mul(dd a, dd b) {
    dd p = two_prod(a.x, b.x);
    p.y += a.x * b.y + a.y * b.x;
    return quick_two_sum(p.x, p.y);
}
inline dd mulf(dd a, float b) {
    dd p = two_prod(a.x, b);
    p.y += a.y * b;
    return quick_two_sum(p.x, p.y);
}
inline dd dd_div(dd a, dd b) {  // three quotient digits
    float q1 = a.x / b.x;
    dd r = sub(a, mulf(b, q1));
    float q2 = r.x / b.x;
    r = sub(r, mulf(b, q2));
    float q3 = r.x / b.x;
    return add(quick_two_sum(q1, q2), D(q3));
}
inline bool lt(dd a, dd b) { return a.x < b.x || (a.x == b.x && a.y < b.y); }
inline bool le(dd a, dd b) { return !lt(b, a); }
inline dd absd(dd a) { return (a.x < 0.0f || (a.x == 0.0f && a.y < 0.0f)) ? -a : a; }
inline dd ldexp_dd(dd a, int k) { return dd(ldexp(a.x, k), ldexp(a.y, k)); }  // exact unless it underflows

// ---------------------------------------------------------------- functions: a float estimate refined in double-float
inline dd sqrt_dd(dd a) {
    if (!(a.x > 0.0f)) return D(0.0f);
    float s = sqrt(a.x);
    dd r = sub(a, two_prod(s, s));  // one Newton step
    return quick_two_sum(s, r.x / (2.0f * s));
}
inline dd cbrt_dd(dd a) {  // a > 0 (only called above the Lab knee)
    dd y = D(pow(a.x, 1.0f / 3.0f));
    for (int k = 0; k < 2; ++k) {  // Newton: y -= (y^3 - a) / (3 y^2)
        dd y2 = mul(y, y);
        y = sub(y, dd_div(sub(mul(y2, y), a), mulf(y2, 3.0f)));
    }
    return y;
}
inline dd reduce3(dd x, float k, constant float* c) {  // x - k * (c[0] + c[1] + c[2])
    for (int i = 0; i < 3; ++i) x = sub(x, two_prod(k, c[i]));
    return x;
}
inline dd exp_dd(dd a, constant PagpConstants& K) {  // used for exp(-u^2) only
    if (a.x < -80.0f) return D(0.0f);                  // below 2e-35: no effect on the result
    float k = rint(a.x * 1.44269504f);
    dd r = reduce3(a, k, K.ln2);                       // |r| <= ln2/2
    dd s = K.inv_factorial[13];
    for (int n = 12; n >= 0; --n) s = add(mul(s, r), K.inv_factorial[n]);
    return ldexp_dd(s, int(k));
}
inline void sincos_dd(dd a, constant PagpConstants& K, thread dd& sine, thread dd& cosine) {
    float k = rint(a.x * 0.636619772f);
    dd r = reduce3(a, k, K.half_pi);                   // |r| <= pi/4
    dd r2 = mul(r, r);
    dd s = K.inv_factorial[17], c = K.inv_factorial[16];
    for (int n = 15; n >= 1; n -= 2) s = add(mul(s, -r2), K.inv_factorial[n]);
    s = mul(s, r);
    for (int n = 14; n >= 0; n -= 2) c = add(mul(c, -r2), K.inv_factorial[n]);
    switch (int(k) & 3) {
        case 0: sine = s; cosine = c; break;
        case 1: sine = c; cosine = -s; break;
        case 2: sine = -s; cosine = -c; break;
        default: sine = -c; cosine = s; break;
    }
}
inline dd sin_dd(dd a, constant PagpConstants& K) { dd s, c; sincos_dd(a, K, s, c); return s; }
inline dd cos_dd(dd a, constant PagpConstants& K) { dd s, c; sincos_dd(a, K, s, c); return c; }

inline dd atan2_dd(dd y, dd x, constant PagpConstants& K) {
    if (y.x == 0.0f && x.x == 0.0f) {  // signed zeros as IEEE atan2
        float z = signbit(x.x) ? copysign(3.14159274f, y.x) : copysign(0.0f, y.x);
        return D(z);
    }
    float z = atan2(y.x, x.x);
    dd s, c;
    sincos_dd(D(z), K, s, c);
    // one correction step: tan(theta - z) = (y cos z - x sin z) / (x cos z + y sin z), and atan(t) ~ t for t ~ 1e-7
    return add(D(z), dd_div(sub(mul(y, c), mul(x, s)), add(mul(x, c), mul(y, s))));
}
inline dd hypot_dd(dd a, dd b) {
    float m = max(fabs(a.x), fabs(b.x));
    if (m == 0.0f) return D(0.0f);
    int e;
    frexp(m, e);  // scale by a power of two so the squares neither underflow nor overflow
    dd as = ldexp_dd(a, -e), bs = ldexp_dd(b, -e);
    return ldexp_dd(sqrt_dd(add(mul(as, as), mul(bs, bs))), e);
}
inline dd pow7_dd(dd a) { dd a2 = mul(a, a), a3 = mul(a2, a), a4 = mul(a2, a2); return mul(a4, a3); }

// ---------------------------------------------------------------- colour pipeline
struct dd3 { dd x, y, z; };
inline dd dot3(constant dd* m, int row, dd3 v) {
    return add(add(mul(m[row * 3], v.x), mul(m[row * 3 + 1], v.y)), mul(m[row * 3 + 2], v.z));
}
inline dd3 apply3(constant dd* m, dd3 v) { return {dot3(m, 0, v), dot3(m, 1, v), dot3(m, 2, v)}; }
inline dd clip01(dd x) {
    if (lt(x, D(0.0f))) x = D(0.0f);
    if (lt(D(1.0f), x)) x = D(1.0f);
    return x;
}
inline dd3 clip01(dd3 v) { return {clip01(v.x), clip01(v.y), clip01(v.z)}; }

inline dd3 simulate(constant PagpObserver& o, dd3 input, constant PagpConstants& K) {
    if (o.model == 0u) return input;  // no observer: no clipping either
    dd3 rgb = clip01(input);          // clip BEFORE any observer model
    dd3 full;
    if (o.model == 1u) {
        full = clip01(apply3(o.matrix, rgb));
    } else {
        dd3 lms = apply3(K.rgb_to_lms, rgb);
        dd side = add(add(mul(lms.x, o.separator[0]), mul(lms.y, o.separator[1])), mul(lms.z, o.separator[2]));
        float sgn = lt(D(0.0f), side) ? 1.0f : (lt(side, D(0.0f)) ? -1.0f : 0.0f);
        // the two half-planes agree on the separator, so a rounding-level difference in sgn cannot jump the result
        dd3 projected = sgn == o.sign1 ? apply3(o.plane1, lms) : apply3(o.plane2, lms);
        full = clip01(apply3(K.lms_to_rgb, projected));
    }
    return {clip01(add(mul(o.keep, rgb.x), mul(o.take, full.x))), clip01(add(mul(o.keep, rgb.y), mul(o.take, full.y))),
            clip01(add(mul(o.keep, rgb.z), mul(o.take, full.z)))};
}

inline dd lab_f(dd t, constant PagpConstants& K) {
    return lt(K.knee_cubed, t) ? cbrt_dd(t) : add(dd_div(t, K.lab_slope_divisor), K.lab_offset);
}

// iteration id = (candidate * observers + observer) * entries + entry; writes lab[id] only
kernel void pagp_perceive(constant PagpParams& p [[buffer(0)]], constant PagpConstants& K [[buffer(1)]],
                          constant PagpObserver* observers [[buffer(2)]], device const dd* rgb [[buffer(3)]],
                          device PagpLab* lab [[buffer(4)]], uint id [[thread_position_in_grid]]) {
    uint tile = id / p.entries, e = id % p.entries;
    uint b = tile / p.observers, m = tile % p.observers;
    uint at = (b * p.entries + e) * 3;
    dd3 v = {rgb[at], rgb[at + 1], rgb[at + 2]};
    if (p.adapt != 0u) v = apply3(K.xyz_to_rgb, apply3(p.adaptation, apply3(K.rgb_to_xyz, v)));
    dd3 xyz = apply3(K.rgb_to_xyz, simulate(observers[m], v, K));
    dd fx = lab_f(dd_div(xyz.x, K.white_d65[0]), K), fy = lab_f(dd_div(xyz.y, K.white_d65[1]), K),
       fz = lab_f(dd_div(xyz.z, K.white_d65[2]), K);
    lab[id] = {sub(mulf(fy, 116.0f), D(16.0f)), mulf(sub(fx, fy), 500.0f), mulf(sub(fy, fz), 200.0f)};
}

struct DE { dd value; bool undecidable; };

inline DE ciede2000(PagpLab c1, PagpLab c2, constant PagpConstants& K) {
    dd l1 = c1.l, a1 = c1.a, b1 = c1.b, l2 = c2.l, a2 = c2.a, b2 = c2.b;
    dd ch1 = hypot_dd(a1, b1), ch2 = hypot_dd(a2, b2);
    dd cb = mulf(add(ch1, ch2), 0.5f);
    dd cb7 = pow7_dd(cb);
    dd g = mulf(sub(D(1.0f), sqrt_dd(dd_div(cb7, add(cb7, K.pow25_7)))), 0.5f);
    dd a1p = mul(add(D(1.0f), g), a1), a2p = mul(add(D(1.0f), g), a2);
    dd c1p = hypot_dd(a1p, b1), c2p = hypot_dd(a2p, b2);
    dd h1p = mul(atan2_dd(b1, a1p, K), K.rad_to_deg), h2p = mul(atan2_dd(b2, a2p, K), K.rad_to_deg);
    if (lt(h1p, D(0.0f))) h1p = add(h1p, D(360.0f));
    if (lt(h2p, D(0.0f))) h2p = add(h2p, D(360.0f));
    dd dl = sub(l2, l1), dc = sub(c2p, c1p);
    dd raw = sub(h2p, h1p);
    dd dh = raw;
    if (lt(D(180.0f), dh)) dh = sub(dh, D(360.0f));
    else if (lt(dh, D(-180.0f))) dh = add(dh, D(360.0f));
    bool achromatic = c1p.x == 0.0f || c2p.x == 0.0f;
    if (achromatic) dh = D(0.0f);
    dd dH = mul(mulf(sqrt_dd(mul(c1p, c2p)), 2.0f), sin_dd(mulf(mul(dh, K.deg_to_rad), 0.5f), K));
    dd lb = mulf(add(l1, l2), 0.5f), cbp = mulf(add(c1p, c2p), 0.5f);
    dd hs = add(h1p, h2p);
    dd hb = mulf(hs, 0.5f);
    if (!le(absd(sub(h1p, h2p)), D(180.0f)))
        hb = lt(hs, D(360.0f)) ? mulf(add(hs, D(360.0f)), 0.5f) : mulf(sub(hs, D(360.0f)), 0.5f);
    if (achromatic) hb = hs;

    // decisions that a ~1e-12 error could flip, where flipping changes the result
    float spread = fabs(raw.x);
    float chroma_low = min(ch1.x, ch2.x), chroma_high = max(ch1.x, ch2.x);
    bool undecidable = chroma_low < PAGP_CHROMA_LIMIT || chroma_high > PAGP_MAX_CHROMA_RATIO * chroma_low
        || fabs(sub(absd(raw), D(180.0f)).x) < PAGP_HUE_MARGIN
        || (spread > 180.0f && fabs(sub(hs, D(360.0f)).x) < PAGP_HUE_MARGIN)
        || h1p.x < PAGP_HUE_MARGIN || h2p.x < PAGP_HUE_MARGIN
        || sub(D(360.0f), h1p).x < PAGP_HUE_MARGIN || sub(D(360.0f), h2p).x < PAGP_HUE_MARGIN;

    dd t = sub(D(1.0f), mul(K.c0_17, cos_dd(mul(sub(hb, D(30.0f)), K.deg_to_rad), K)));
    t = add(t, mul(K.c0_24, cos_dd(mul(mulf(hb, 2.0f), K.deg_to_rad), K)));
    t = add(t, mul(K.c0_32, cos_dd(mul(add(mulf(hb, 3.0f), D(6.0f)), K.deg_to_rad), K)));
    t = sub(t, mul(K.c0_20, cos_dd(mul(sub(mulf(hb, 4.0f), D(63.0f)), K.deg_to_rad), K)));
    dd u = dd_div(sub(hb, D(275.0f)), D(25.0f));
    dd dtheta = mulf(exp_dd(-mul(u, u), K), 30.0f);
    dd cbp7 = pow7_dd(cbp);
    dd rc = mulf(sqrt_dd(dd_div(cbp7, add(cbp7, K.pow25_7))), 2.0f);
    dd lm = sub(lb, D(50.0f)), l50 = mul(lm, lm);
    dd sl = add(D(1.0f), dd_div(mul(K.c0_015, l50), sqrt_dd(add(D(20.0f), l50))));
    dd sc = add(D(1.0f), mul(K.c0_045, cbp));
    dd sh = add(D(1.0f), mul(mul(K.c0_015, cbp), t));
    dd rt = mul(-sin_dd(mul(mulf(dtheta, 2.0f), K.deg_to_rad), K), rc);
    dd x = dd_div(dl, sl), y = dd_div(dc, sc), z = dd_div(dH, sh);
    dd sum = add(add(add(mul(x, x), mul(y, y)), mul(z, z)), mul(mul(rt, y), z));
    return {sqrt_dd(sum), undecidable};
}

// iteration id = tile * pairs + pair; writes de[id] and flag[id] only. Runs after pagp_perceive (serial encoder).
kernel void pagp_distance(constant PagpParams& p [[buffer(0)]], constant PagpConstants& K [[buffer(1)]],
                          device const uint2* pairs [[buffer(2)]], device const PagpLab* lab [[buffer(3)]],
                          device dd* de [[buffer(4)]], device uchar* flag [[buffer(5)]],
                          constant uint& first [[buffer(6)]], uint offset [[thread_position_in_grid]]) {
    uint id = first + offset;
    uint tile = id / p.pairs, k = id % p.pairs;
    uint2 pr = pairs[k];
    DE r = ciede2000(lab[tile * p.entries + pr.x], lab[tile * p.entries + pr.y], K);
    de[id] = r.value;
    flag[id] = r.undecidable ? 1 : 0;
}

// Test probe: one function of (a, b) per thread, so its accuracy can be checked against double on the host.
kernel void pagp_math_probe(constant PagpConstants& K [[buffer(0)]], constant uint& op [[buffer(1)]],
                            device const dd* in [[buffer(2)]], device dd* out [[buffer(3)]],
                            uint i [[thread_position_in_grid]]) {
    dd a = in[2 * i], b = in[2 * i + 1], r = D(0.0f);
    switch (op) {
        case 0: r = add(a, b); break;
        case 1: r = sub(a, b); break;
        case 2: r = mul(a, b); break;
        case 3: r = dd_div(a, b); break;
        case 4: r = sqrt_dd(a); break;
        case 5: r = cbrt_dd(a); break;
        case 6: r = exp_dd(a, K); break;
        case 7: r = sin_dd(a, K); break;
        case 8: r = cos_dd(a, K); break;
        case 9: r = atan2_dd(a, b, K); break;
        case 10: r = hypot_dd(a, b); break;
        case 11: r = pow7_dd(a); break;
    }
    out[i] = r;
}

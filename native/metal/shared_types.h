// Structures shared by the host (Objective-C++) and the shader. This text is prepended to the shader source, because
// shaders are compiled at run time and cannot include files.
#ifndef PAGP_SHARED_TYPES_H
#define PAGP_SHARED_TYPES_H

#ifdef __METAL_VERSION__
typedef float2 pagp_dd;  // double-float: value = x (high) + y (low)
typedef uint pagp_u32;
#else
#include <cstdint>
struct pagp_dd {
    float x, y;
};
typedef std::uint32_t pagp_u32;
#endif

/// Every constant the shader needs, converted by the HOST from the reference's doubles (nothing is retyped in MSL).
struct PagpConstants {
    pagp_dd rgb_to_xyz[9], xyz_to_rgb[9], rgb_to_lms[9], lms_to_rgb[9], white_d65[3];
    pagp_dd knee_cubed, lab_slope_divisor, lab_offset;  // (6/29)^3, 3 (6/29)^2, 4/29
    pagp_dd deg_to_rad, rad_to_deg, pow25_7;
    pagp_dd c0_015, c0_045, c0_16, c0_17, c0_24, c0_32, c0_20;
    pagp_dd inv_factorial[18];  // 1/n!
    float half_pi[3], ln2[3];   // split into three floats for argument reduction
};

struct PagpObserver {
    pagp_dd matrix[9], plane1[9], plane2[9], separator[3];
    pagp_dd keep, take;  // 1 - blend (computed in double on the host), blend
    float sign1;
    pagp_u32 model;      // 0 none, 1 matrix, 2 brettel
};

struct PagpParams {
    pagp_dd adaptation[9];  // CAT16 matrix, computed in double on the host
    pagp_u32 entries, observers, pairs, adapt;
};

struct PagpLab {
    pagp_dd l, a, b;
};

// A pair is flagged (and recomputed by the host in double) when double-float precision cannot be relied on for it.
// These are routing rules, not tolerances.
//  - hue within PAGP_HUE_MARGIN degrees of a CIEDE2000 discontinuity or decision;
//  - a chroma below PAGP_CHROMA_LIMIT: the hue is rounding noise (the near-neutral class of tolerances.py);
//  - ill-conditioning: a Lab error d changes dE00 by up to about sqrt(chroma_max / chroma_min) * d. With a GPU Lab error
//    bound of 2e-11 and a budget of a quarter of the 1e-9 dE00 tolerance, amplification up to 12.5 is allowed, i.e. a
//    chroma ratio of 156. (REPLACED the first version, which only had the fixed limit above: white against a saturated
//    colour, chroma 1.9e-5 against 38, then missed the tolerance on 2 of 15625 values, 1.13e-9.)
#define PAGP_CHROMA_LIMIT 1e-6f
#define PAGP_MAX_CHROMA_RATIO 156.0f
#define PAGP_HUE_MARGIN 1e-7f

#endif

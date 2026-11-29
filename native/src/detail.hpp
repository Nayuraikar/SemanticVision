// Internal: what the sequential, OpenMP and NEON kernels share. Not part of the public interface.
#pragma once

#include <algorithm>
#include <cmath>
#include <vector>

#include "pagp/kernel.hpp"

namespace pagp::detail {

// core/perception/color.py, printed with 17 significant digits (checked by tests/test_pagp_kernel.py).
inline constexpr Mat3 kRgbToXyz = {0.4124564, 0.35757610000000001, 0.1804375, 0.2126729, 0.71515220000000002,
                                   0.072175000000000003, 0.019333900000000001, 0.11919200000000001,
                                   0.95030409999999998};
inline constexpr Mat3 kXyzToRgb = {3.2404548360214087, -1.5371388501025751, -0.49853154686848089,
                                   -0.96926638987565383, 1.8760109288424911, 0.041556082346673538,
                                   0.055643419604213658, -0.20402585426769815, 1.0572251624579287};
inline constexpr Vec3 kD65 = {0.95047000000000004, 1.0000001000000001, 1.08883};
inline constexpr Mat3 kCat16 = {0.40128799999999998, 0.650173, -0.051461, -0.25026799999999999, 1.2044140000000001,
                                0.045853999999999999, -0.0020790000000000001, 0.048952000000000002,
                                0.95312699999999995};
inline constexpr Mat3 kCat16Inv = {1.8620678550872327, -1.0112546305316843, 0.14918677544445175,
                                   0.38752654323613722, 0.62144744193147528, -0.0089739851676125162,
                                   -0.015841498849333863, -0.03412293802851557, 1.0499644368778496};
inline constexpr Mat3 kRgbToLms = {0.30574456703399999, 0.62269851812700006, 0.045275503037000009, 0.157787790875,
                                   0.76966825065900002, 0.088049166405999996, 0.019333900000000001,
                                   0.11919200000000001, 0.95030409999999998};
inline constexpr Mat3 kLmsToRgb = {5.6197047765606634, -4.5707309845000355, 0.15575444994195861,
                                   -1.1555831696838927, 2.2580569723604023, -0.15416162553130142,
                                   0.030606475318181163, -0.19022570866352764, 1.0684616550750377};

inline constexpr double kPi = 3.141592653589793238462643383279502884;
inline constexpr double kDegToRad = kPi / 180.0;
inline constexpr double kRadToDeg = 180.0 / kPi;
inline constexpr double kLabKnee = 6.0 / 29.0;

inline double lab_f(double t) {
    constexpr double d = kLabKnee;
    return t > d * d * d ? std::cbrt(t) : t / (3.0 * d * d) + 4.0 / 29.0;
}

inline bool finite(const double* p, std::size_t n) {
    return std::all_of(p, p + n, [](double x) { return std::isfinite(x); });
}

/// XYZ -> XYZ adaptation matrix (all zeros when adaptation is off). Call only on a validated workload.
Mat3 adaptation_matrix(const Workload& w);

/// One candidate colour (3 doubles) under one observer: adaptation, observer simulation, Lab.
Vec3 perceive_colour(const Workload& w, const Mat3& cat, const Observer& o, const double* rgb);

}  // namespace pagp::detail

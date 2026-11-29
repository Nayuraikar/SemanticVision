// PAGP hot kernel, sequential double-precision reference:
//   candidate linear RGB -> CAT16 white-point adaptation -> observer simulation -> CIELAB -> pairwise CIEDE2000.
// Mirrors core.solver.problem.Problem.distance_tensor after to_rgb (core.perception.distance.perceived, color, cvd).
#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>

namespace pagp {

using Vec3 = std::array<double, 3>;
using Mat3 = std::array<double, 9>;  // row-major

enum class Model : std::uint32_t {
    None = 0,     // no observer: no clipping either (as the reference)
    Matrix = 1,   // one RGB->RGB matrix: Machado (blend = 1, matrix carries severity) or Vienot (blend = severity)
    Brettel = 2,  // two LMS half-plane projectors (blend = severity)
};

/// Observer parameters, already resolved from (model, kind, severity). Resolving them is setup, not hot-kernel work.
struct Observer {
    Model model = Model::None;
    double blend = 1.0;  // out = clip((1 - blend) * rgb + blend * clip(simulated))
    Mat3 matrix{};       // Matrix
    Mat3 plane1{}, plane2{};  // Brettel
    Vec3 separator{};         // Brettel: LMS normal choosing the half-plane
    double sign1 = 1.0;       // Brettel: sign of separator.lms that selects plane1 (-1, 0 or +1)
};

struct Adaptation {
    bool enabled = false;
    Vec3 white_xyz{};  // scene illuminant, any positive XYZ scale
    double la = 0.0;   // adapting luminance L_A (cd/m^2)
    double f = 1.0;    // surround factor F
};

struct Pair {
    std::uint32_t i = 0, j = 0;  // entry indices
};

/// B candidates x E palette entries of linear RGB, M observers, P entry pairs.
struct Workload {
    std::size_t candidates = 0;  // B
    std::size_t entries = 0;     // E
    std::vector<double> rgb;     // B*E*3, order [candidate][entry][channel]
    std::vector<Observer> observers;  // M
    std::vector<Pair> pairs;          // P
    Adaptation adaptation;
};

struct Result {
    std::size_t candidates = 0, observers = 0, pairs = 0;
    std::vector<double> de00;  // B*M*P, order [candidate][observer][pair] (the reference's (B, M, P))
};

/// Invalid input, or an input whose result is not finite.
struct KernelError : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/// Throws KernelError: wrong rgb size, non-finite value, pair index out of range, blend outside [0,1], unknown model,
/// unusable white point, or a size that overflows.
void validate(const Workload& w);

/// Validates, then computes every dE00. If `lab` is given it receives the perceived Lab, [b][m][e][3].
Result compute(const Workload& w, std::vector<double>* lab = nullptr);

/// CIEDE2000 (kL = kC = kH = 1) of two Lab colours.
double ciede2000(const Vec3& lab1, const Vec3& lab2);

/// Names and values of the embedded colour-space constants, for checking against the reference.
struct NamedConstant {
    std::string name;
    std::vector<double> values;
};
std::vector<NamedConstant> constants();

}  // namespace pagp

"""Acceptance tolerances for the C++ kernel against the Python reference. WRITTEN BEFORE THE KERNEL EXISTED.

Both sides use IEEE double, bit-identical inputs and constants, and the same operation order. Expected differences come
only from rounding: numpy/BLAS summation order, pow and libm results differing by a few ulp (about 1e-16 relative).

CONSTANT   matrices are copied as 17-digit literals; M_XYZ2RGB etc. come from numpy's LAPACK inverse.
LAB        perceived Lab, per component. Values up to ~1e2, amplification by the 500x in a* is ~1e3 ulp -> far below 1e-10.
DE00       general case. dE00 is at most ~1.5e2; 1e-9 leaves several orders of magnitude over rounding.
DE00_NEAR_NEUTRAL  applies only to a pair where one side has reference chroma sqrt(a^2+b^2) < NEAR_NEUTRAL_CHROMA.
           A grey converts to a*, b* that are rounding noise (~1e-13), so its hue is arbitrary, and the term
           dH = 2 sqrt(C1' C2') sin(dh/2) scales that noise by a square root: sqrt(1e-13 * 1e2) ~ 3e-6.
SHARMA     published CIEDE2000 test values are given to 4 decimals.

Not exempted: CIEDE2000 is discontinuous where the two hues are exactly 180 degrees apart. A failure there must be
reported, not waved through."""
CONSTANT = 1e-15
LAB = 1e-10
DE00 = 1e-9
DE00_NEAR_NEUTRAL = 1e-5
NEAR_NEUTRAL_CHROMA = 1e-6
SHARMA = 5e-5

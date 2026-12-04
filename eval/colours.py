"""Colour maths: colour-science only (CIEDE2000, Oklab, CAM16-UCS); skimage/numpy for image metrics."""
import numpy as np, colour
from observers import SRGB2XYZ
D65 = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]
def lin(s8):  # sRGB8 -> linear
    x = np.asarray(s8, float) / 255; return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def enc(l):
    x = np.clip(l, 0, 1); return np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)
def to8(l): return (enc(l) * 255 + 0.5).astype(np.uint8)
def xyz(l): return np.asarray(l, float) @ SRGB2XYZ.T
def lab(l): return colour.XYZ_to_Lab(xyz(l), D65)
def oklab(l): return colour.XYZ_to_Oklab(xyz(l))
def cam16ucs(l): return colour.XYZ_to_CAM16UCS(xyz(l) * 100, XYZ_w=colour.xy_to_XYZ(D65) * 100, L_A=64 / np.pi / 5, Y_b=20)
def de00(a_lin, b_lin): return colour.delta_E(lab(a_lin), lab(b_lin), method="CIE 2000")
def de_ok(a_lin, b_lin): return np.linalg.norm(oklab(a_lin) - oklab(b_lin), axis=-1)
def de_cam(a_lin, b_lin): return colour.delta_E(cam16ucs(a_lin), cam16ucs(b_lin), method="CAM16-UCS")
def lch_ok(l):
    o = oklab(l); return o[..., 0], np.hypot(o[..., 1], o[..., 2]), (np.degrees(np.arctan2(o[..., 2], o[..., 1])) + 360) % 360
def hue_apart(a, b): d = np.abs(a - b) % 360; return np.minimum(d, 360 - d)
_INV = np.linalg.inv(SRGB2XYZ)
def oklab_to_lin(o): return colour.Oklab_to_XYZ(np.asarray(o, float)) @ _INV.T

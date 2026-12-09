"""Render hasil paintSkinnedModel() dari dump biner menjadi dua gambar:
seluruh tubuh (depan) dan potret wajah, untuk memeriksa penempatan warna.

Pakai:
  node tools/dump-paint.mjs ~/vtmp/paint.bin
  ~/hermes-py311-venv/bin/python tools/preview-wajah.py
"""
import os
import struct
import sys

SRC = os.path.expanduser("~/vtmp/paint.bin")
OUT_BODY = os.path.expanduser("~/vtmp/karakter-depan.png")
OUT_FACE = os.path.expanduser("~/vtmp/karakter-wajah.png")

raw = open(SRC, "rb").read()
count = len(raw) // (6 * 4)
vals = struct.unpack("<%df" % (count * 6), raw)
verts = [vals[i * 6:i * 6 + 6] for i in range(count)]


def to_srgb(c):
    c = max(0.0, min(1.0, c))
    return int(round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055)))


rgb = [(to_srgb(v[3]), to_srgb(v[4]), to_srgb(v[5])) for v in verts]
xs = [v[0] for v in verts]
ys = [v[1] for v in verts]
x0, x1 = min(xs), max(xs)
y0, y1 = min(ys), max(ys)

try:
    from PIL import Image
except ImportError:
    print("PIL tidak tersedia")
    sys.exit(1)


def render(sel_filter, path, W, H, pad=12, zoom=None):
    picks = [(v, rgb[i]) for i, v in enumerate(verts) if sel_filter(v)]
    if not picks:
        print("kosong:", path)
        return
    if zoom:
        (zx0, zx1, zy0, zy1) = zoom
    else:
        zx0, zx1 = x0, x1
        zy0, zy1 = y0, y1

    img = Image.new("RGB", (W, H), (240, 240, 240))
    pix = img.load()

    # gambar dari belakang ke depan supaya sisi depan menang
    for v, c in sorted(picks, key=lambda p: p[0][2]):
        px = int((v[0] - zx0) / (zx1 - zx0) * (W - 2 * pad) + pad)
        py = int(H - pad - (v[1] - zy0) / (zy1 - zy0) * (H - 2 * pad))
        r = 1 if zoom is None else 2
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                qx, qy = px + dx, py + dy
                if 0 <= qx < W and 0 <= qy < H:
                    pix[qx, qy] = c

    img.save(path)
    print("tulis", path, os.path.getsize(path), "bytes")


render(lambda v: True, OUT_BODY, 420, 760)

# Potret: hanya kepala bagian depan, supaya fitur wajah kelihatan jelas.
render(lambda v: v[1] > 1.52 and v[2] > 0.0, OUT_FACE, 520, 460,
       zoom=(-0.16, 0.16, 1.50, 1.82))

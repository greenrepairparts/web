"""Příď auta z trojúhelníčků; nárazník zvýrazněný (vlevo opotřebovaný, vpravo renovovaný).

Použití: python3 tools/carfront.py naraznik.svg
"""
import math
import random
import sys

random.seed(11)
W, H = 640, 390
CX = 320


def mirror(left):
    """Left-half polygon (x <= CX, listed top→bottom along the outside) -> full symmetric polygon."""
    right = [(2 * CX - x, y) for x, y in reversed(left)]
    return left + right


def mirror_pair(poly):
    return [poly, [(2 * CX - x, y) for x, y in poly]]


def inside(pt, poly):
    x, y = pt
    c = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


# ---- shapes (left half, then mirrored) ----
BODY = mirror([(320, 40), (236, 42), (204, 54), (186, 80), (160, 140), (126, 152), (92, 170),
               (76, 194), (68, 236), (66, 290), (72, 326), (86, 338), (320, 338)][::-1])
GLASS = mirror([(320, 140), (176, 142), (198, 84), (216, 62), (320, 58)][::-1])
MIRRORS = mirror_pair([(104, 136), (146, 134), (150, 156), (110, 164), (100, 150)])
LIGHTS = mirror_pair([(84, 200), (222, 212), (230, 236), (100, 240), (80, 224)])
UPPER_GRILLE = [(252, 208), (388, 208), (382, 236), (258, 236)]
BUMPER = mirror([(320, 248), (74, 246), (70, 290), (76, 326), (88, 336), (320, 336)][::-1])
LOWER_GRILLE = [(222, 292), (418, 292), (434, 322), (206, 322)]
FOGS = mirror_pair([(90, 276), (142, 280), (136, 306), (94, 304)])
PLATE = [(276, 262), (364, 262), (364, 276), (276, 276)]
WHEELS = mirror_pair([(86, 338), (146, 338), (146, 372), (86, 372)])

STEP = 7.0
out = []


def tri(cx, cy, s, fill, op):
    out.append(f'<path d="M{cx - s / 2:.1f} {cy - s / 2:.1f}L{cx + s / 2:.1f} {cy:.1f}L{cx - s / 2:.1f} {cy + s / 2:.1f}Z" fill="{fill}" fill-opacity="{op:.2f}"/>')


y = 36.0
row = 0
while y < H:
    x = 4.0 + (STEP / 2 if row % 2 else 0)
    while x < W:
        p = (x, y)
        u = x / W
        if any(inside(p, w) for w in WHEELS):
            tri(x, y, 3.2, "#12352E", 0.85)
        elif inside(p, BUMPER):
            holes = [LOWER_GRILLE, PLATE] + FOGS
            if not any(inside(p, h) for h in holes):
                # damaged on the left, renovated on the right
                drop = max(0.0, 0.55 - u * 1.2)
                crack_x = 158 + 10 * math.sin(y / 6) + (y - 248) * 0.3
                if abs(x - crack_x) < 4:
                    drop = 0.95
                if random.random() >= drop:
                    t = min(1.0, max(0.0, (u - 0.34) / 0.3))
                    a, b = (0x7A, 0x8C, 0x84), (0x16, 0x7C, 0x59)
                    col = '#%02X%02X%02X' % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
                    j = max(0.0, 0.5 - u) * 3
                    tri(x + (random.random() - .5) * j, y + (random.random() - .5) * j, 3.8, col, 0.95)
        elif inside(p, BODY) or any(inside(p, m) for m in MIRRORS):
            if any(inside(p, l) for l in LIGHTS):
                tri(x, y, 3.2, "#12352E", 0.75)       # headlights: dark
            elif inside(p, UPPER_GRILLE):
                pass                                   # grille opening: empty
            elif inside(p, GLASS):
                tri(x, y, 2.4, "#52665E", 0.12)       # glass: faint
            else:
                tri(x, y, 2.8, "#52665E", 0.40)       # body: light
        x += STEP
    y += STEP * 0.866
    row += 1

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 30 {W} {H - 14}" role="img" '
       f'aria-label="Příď auta z bodů se zvýrazněným nárazníkem">{"".join(out)}</svg>\n')
open(sys.argv[1], "w", encoding="utf-8").write(svg)
print(len(out), "triangles", len(svg) // 1024, "KB")

"""Generate a front-view bumper silhouette built from small triangles.

Left side is sparse and broken (damaged part), right side is complete
(renovated part). Output: SVG written to the path given as argv[1].
"""
import math
import random
import sys

random.seed(7)
W, H = 640, 250


def outline():
    return [(14, 74), (38, 40), (150, 48), (178, 80), (462, 80), (490, 48),
            (602, 40), (626, 74), (634, 150), (614, 212), (566, 226),
            (74, 226), (26, 212), (6, 150)]


def rounded_rect(x0, y0, x1, y1, r, n=6):
    pts = []
    corners = [(x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)]
    for cx, cy, a0 in corners:
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def trapezoid(top_l, top_r, bot_l, bot_r, y0, y1):
    return [(top_l, y0), (top_r, y0), (bot_r, y1), (bot_l, y1)]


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


OUTER = outline()
HOLES = [
    rounded_rect(206, 94, 434, 116, 8),                       # upper grille slot
    trapezoid(196, 444, 162, 478, 136, 206),                  # lower grille
    [(72, 120), (120, 126), (112, 198), (50, 192)],           # side intake L
    [(568, 120), (520, 126), (528, 198), (590, 192)],         # side intake R
]

STEP = 7.0
SIZE = 3.0
out = []
y = 40.0
row = 0
while y < H:
    x = 4.0 + (STEP / 2 if row % 2 else 0)
    while x < W:
        p = (x, y)
        if inside(p, OUTER) and not any(inside(p, h) for h in HOLES):
            u = x / W  # 0 = left (damaged), 1 = right (renovated)
            # dropout grows toward the left edge
            drop = max(0.0, 0.5 - u * 1.15)
            # a jagged crack running down the left third
            crack_x = 138 + 14 * math.sin(y / 11) + (y - 56) * 0.22
            if abs(x - crack_x) < 4.5:
                drop = 0.92
            if random.random() >= drop:
                shade = 0.5 + 0.42 * (max(0.0, y - 40) / 186) ** 1.2
                if u < 0.45:
                    shade *= 0.55 + 0.45 * random.random()
                op = max(0.18, min(0.92, shade))
                jx = (random.random() - 0.5) * 2.4 * max(0, 0.5 - u)
                jy = (random.random() - 0.5) * 2.4 * max(0, 0.5 - u)
                cx, cy = x + jx, y + jy
                s = SIZE
                # colour: worn slate on the left, green on the renovated right
                t = min(1.0, max(0.0, (u - 0.32) / 0.36))
                a, b = (0x52, 0x66, 0x5E), (0x16, 0x7C, 0x59)
                col = '#%02X%02X%02X' % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
                out.append(
                    f'<path d="M{cx - s / 2:.1f} {cy - s / 2:.1f}L{cx + s / 2:.1f} {cy:.1f}L{cx - s / 2:.1f} {cy + s / 2:.1f}Z" fill="{col}" fill-opacity="{op:.2f}"/>'
                )
        x += STEP
    y += STEP * 0.866
    row += 1

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 30 {W} {H - 20}" role="img" '
    f'aria-label="Nárazník složený z bodů: vlevo poškozený, vpravo kompletní">'
    f'<g>{"".join(out)}</g></svg>\n'
)
with open(sys.argv[1], "w", encoding="utf-8") as fh:
    fh.write(svg)
print(len(out), "triangles,", len(svg) // 1024, "KB")

"""Ikony dílů z trojúhelníčků pro dlaždice v úvodu (nárazník, blatník, kapota, dveře).

Vlevo řídké a šedé (opotřebované), vpravo plné a zelené (renovované).
Použití: python3 tools/parts.py <výstupní složka>
"""
import math
import os
import random
import sys

W, H = 200, 120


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


def arc(cx, cy, r, a0, a1, n=24):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)),
             cy + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


SHAPES = {
    # front bumper, front view
    "narazniky": ([(10, 40), (26, 22), (64, 26), (76, 40), (124, 40), (136, 26), (174, 22), (190, 40),
                   (194, 74), (186, 98), (162, 108), (38, 108), (14, 98), (6, 74)],
                  [[(72, 80), (128, 80), (136, 100), (64, 100)],
                   [(22, 66), (40, 68), (37, 86), (24, 84)], [(178, 66), (160, 68), (163, 86), (176, 84)]]),
    # front wing, side view with wheel arch
    "blatniky": ([(12, 34), (110, 22)] + arc(150, 52, 36, -90, -20) + [(188, 60), (190, 104), (170, 104)]
                 + arc(118, 106, 46, 0, -180)[::-1][::-1] + [(72, 104), (14, 98)],
                 []),
    # bonnet, seen from above at an angle
    "kapoty": ([(46, 18), (154, 18), (186, 92), (172, 104), (100, 108), (28, 104), (14, 92)],
               []),
    # front door, side view with window and handle
    "dvere": ([(24, 10), (132, 10), (176, 50), (178, 108), (24, 108)],
              [[(34, 18), (128, 18), (162, 48), (34, 48)], rect(138, 62, 160, 68)]),
}


def wing_outline():
    top = [(12, 40), (60, 30), (110, 24)]
    nose = arc(150, 56, 38, -100, -10)
    front = [(190, 66), (190, 106)]
    arch = arc(122, 108, 44, 0, -180)  # from right end of arch over the top to the left end
    back = [(18, 106), (10, 72)]
    return top + nose + front + [(166, 108)] + arch + [(78, 108)][:0] + back


SHAPES["blatniky"] = (wing_outline(), [])


def render(outer, holes, seed):
    rnd = random.Random(seed)
    out = []
    step = 5.6
    y, row = 6.0, 0
    while y < H:
        x = 4.0 + (step / 2 if row % 2 else 0)
        while x < W:
            if inside((x, y), outer) and not any(inside((x, y), h) for h in holes):
                u = x / W
                drop = max(0.0, 0.5 - u * 1.1)
                if rnd.random() >= drop:
                    t = min(1.0, max(0.0, (u - 0.3) / 0.38))
                    a, b = (0x9F, 0xB3, 0xAB), (0x42, 0x79, 0x5B)
                    col = "#%02X%02X%02X" % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
                    j = max(0.0, 0.45 - u) * 2.2
                    cx, cy, s = x + (rnd.random() - .5) * j, y + (rnd.random() - .5) * j, 3.0
                    out.append(f'<path d="M{cx - s / 2:.1f} {cy - s / 2:.1f}L{cx + s / 2:.1f} {cy:.1f}L{cx - s / 2:.1f} {cy + s / 2:.1f}Z" fill="{col}"/>')
            x += step
        y += step * 0.866
        row += 1
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" aria-hidden="true">{"".join(out)}</svg>\n'


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for i, (name, (outer, holes)) in enumerate(SHAPES.items()):
        open(os.path.join(out, f"{name}.svg"), "w").write(render(outer, holes, 20 + i))
    print("ok")


def render_progress(outer, holes, p, seed):
    """Same part at a stage of renovation: p = 0 (worn) .. 1 (fully renovated, left to right)."""
    rnd = random.Random(seed)
    out = []
    step = 5.6
    y, row = 6.0, 0
    front = -0.1 + p * 1.25
    while y < H:
        x = 4.0 + (step / 2 if row % 2 else 0)
        while x < W:
            if inside((x, y), outer) and not any(inside((x, y), h) for h in holes):
                u = x / W
                t = min(1.0, max(0.0, (front - u) / 0.12 + 0.5))  # 1 = renovated
                drop = 0.42 * (1 - t)
                if rnd.random() >= drop:
                    a, b = (0x9F, 0xB3, 0xAB), (0x42, 0x79, 0x5B)
                    col = "#%02X%02X%02X" % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
                    j = 2.2 * (1 - t)
                    cx, cy, s = x + (rnd.random() - .5) * j, y + (rnd.random() - .5) * j, 3.0
                    out.append(f'<path d="M{cx - s / 2:.1f} {cy - s / 2:.1f}L{cx + s / 2:.1f} {cy:.1f}L{cx - s / 2:.1f} {cy + s / 2:.1f}Z" fill="{col}"/>')
            x += step
        y += step * 0.866
        row += 1
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" aria-hidden="true">{"".join(out)}</svg>\n'


def write_steps(out):
    outer, holes = SHAPES["narazniky"]
    for i, p in enumerate([0.0, 0.3, 0.65, 1.0], 1):
        open(os.path.join(out, f"krok-{i}.svg"), "w").write(render_progress(outer, holes, p, 40))

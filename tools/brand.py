"""Koncept značky: trojúhelníček jako základní prvek. Generuje SVG prvky do složky argv[1]."""
import math
import os
import random
import sys

DARK, GREEN, MINT, PAPER, SLATE = "#243B33", "#42795B", "#B7E2C2", "#F5F8F6", "#52665E"


def tri_path(cx, cy, s, angle=0.0):
    """Triangle pointing in direction `angle` (degrees)."""
    a = math.radians(angle)
    ca, sa = math.cos(a), math.sin(a)
    pts = [(-s / 2, -s / 2), (s / 2, 0), (-s / 2, s / 2)]
    rot = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]
    return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in rot) + "Z"


def mark_triangles(size=55.4, light="#fff", accent=MINT, bg=DARK):
    """Logo mark: the four-step ring built from triangles that run clockwise."""
    c = size / 2
    out = [f'<circle cx="{c}" cy="{c}" r="{c}" fill="{bg}"/>']
    r_in, r_out = 13.2, 21.4
    rings = 4
    for k in range(rings):
        r = r_in + (r_out - r_in) * (k + 0.5) / rings
        n = int(2 * math.pi * r / 2.75)
        for i in range(n):
            ang = 360 * i / n - 90
            seg = int(((ang + 90) % 360) // 90)
            local = (ang + 90) % 90
            if local < 8 or local > 82:
                continue  # gaps between the four steps
            x = c + r * math.cos(math.radians(ang))
            y = c + r * math.sin(math.radians(ang))
            col = accent if seg == 3 else light
            out.append(f'<path d="{tri_path(x, y, 2.25, ang + 90)}" fill="{col}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{"".join(out)}</svg>'


def pattern(w, h, step=10, size=5.4, seed=3, bg=None, from_col=(0x9F, 0xB3, 0xAB), to_col=(0x42, 0x79, 0x5B), mint_last=False):
    """Field of triangles: sparse and grey on the left, full and green on the right ("second life")."""
    rnd = random.Random(seed)
    out = [f'<rect width="{w}" height="{h}" fill="{bg}"/>'] if bg else []
    y, row = step / 2, 0
    while y < h + step:
        x = step / 2 + (step / 2 if row % 2 else 0)
        while x < w + step:
            u = x / w
            if rnd.random() >= max(0.0, 0.75 - u * 1.3):
                t = min(1.0, max(0.0, (u - 0.25) / 0.45))
                col = "#%02X%02X%02X" % tuple(round(from_col[i] + (to_col[i] - from_col[i]) * t) for i in range(3))
                if mint_last and u > 0.82 and rnd.random() < 0.35:
                    col = MINT
                op = 0.35 + 0.65 * t
                j = max(0.0, 0.45 - u) * 4
                out.append(f'<path d="{tri_path(x + (rnd.random() - .5) * j, y + (rnd.random() - .5) * j, size)}" fill="{col}" fill-opacity="{op:.2f}"/>')
            x += step
        y += step * 0.866
        row += 1
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">{"".join(out)}</svg>'


def logo_with_mark(logo_src, mark_svg, text_fill=None):
    """Swap the solid ring in the user's logo for another mark; optionally recolour the wordmark."""
    s = logo_src
    a = s.index('<circle')
    b = s.index('</g>\n    </g>\n  </g>', a)
    inner = mark_svg[mark_svg.index('>') + 1:mark_svg.rindex('</svg>')]
    s = s[:a] + inner + s[b + 4:]  # drop the closing tag of the replaced inner group
    if text_fill:
        s = s.replace('<g id="Vrstva_1-2" data-name="Vrstva 1">\n    <g>', f'<g id="Vrstva_1-2" data-name="Vrstva 1">\n    <g fill="{text_fill}">', 1)
    return s


if __name__ == "__main__":
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    logo = open(os.path.join(root, "logo.svg"), encoding="utf-8").read()
    m = mark_triangles()
    open(os.path.join(OUT, "znak-trojuhelniky.svg"), "w").write(m)
    open(os.path.join(OUT, "logo-trojuhelniky.svg"), "w").write(logo_with_mark(logo, m))
    open(os.path.join(OUT, "logo-trojuhelniky-negativ.svg"), "w").write(
        logo_with_mark(logo, mark_triangles(bg="none"), text_fill="#fff"))
    open(os.path.join(OUT, "vzor.svg"), "w").write(pattern(1200, 400))
    open(os.path.join(OUT, "vzor-tmavy.svg"), "w").write(pattern(1200, 400, bg=DARK, from_col=(0x52, 0x66, 0x5E), to_col=(0xB7, 0xE2, 0xC2)))
    print("ok")

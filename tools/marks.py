"""Skici symbolu Green Repair Parts. Výstup: SVG soubory do složky z argv[1]."""
import math
import os
import sys

DARK, GREEN, MINT, WHITE = "#243B33", "#42795B", "#B7E2C2", "#FFFFFF"


def pt(cx, cy, r, deg):
    a = math.radians(deg)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def arc(cx, cy, r, a0, a1):
    """Clockwise arc path from angle a0 to a1 (degrees, 0 = right, 90 = down)."""
    x0, y0 = pt(cx, cy, r, a0)
    x1, y1 = pt(cx, cy, r, a1)
    large = 1 if (a1 - a0) % 360 > 180 else 0
    return f"M{x0:.2f} {y0:.2f}A{r} {r} 0 {large} 1 {x1:.2f} {y1:.2f}"


def arrowhead(cx, cy, r, a, w, length):
    """Triangle at angle a on the circle, pointing clockwise."""
    tip = pt(cx, cy, r, a + length / r * 57.2958)
    bx, by = pt(cx, cy, r, a)
    # radial unit vector at the base
    ux, uy = math.cos(math.radians(a)), math.sin(math.radians(a))
    p1 = (bx + ux * w, by + uy * w)
    p2 = (bx - ux * w, by - uy * w)
    return f"M{p1[0]:.2f} {p1[1]:.2f}L{tip[0]:.2f} {tip[1]:.2f}L{p2[0]:.2f} {p2[1]:.2f}Z"


def four_steps(cx, cy, r, sw, color, active=None, dim=None, arrow=True):
    """Ring of four arcs = Výkup, Kontrola, Renovace, Dodání. Last one ends in an arrow."""
    gap = 16
    parts = []
    for i in range(4):
        a0 = -90 + i * 90 + gap / 2
        a1 = -90 + (i + 1) * 90 - gap / 2
        if i == 3 and arrow:
            a1 -= sw * 0.9 / r * 57.2958
        col = color if (active is None or i == active) else (dim or color)
        parts.append(f'<path d="{arc(cx, cy, r, a0, a1)}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="butt"/>')
        if i == 3 and arrow:
            colA = color if (active is None or active == 3) else (dim or color)
            parts.append(f'<path d="{arrowhead(cx, cy, r, a1, sw * 1.05, sw * 1.5)}" fill="{colA}"/>')
    return "".join(parts)


def g_return(cx, cy, r, sw, color):
    """Open ring with an arrow at the top end and a crossbar: reads as G and as 'return'."""
    a0, a1 = 8, 300  # from right-middle, clockwise round to upper right
    p = f'<path d="{arc(cx, cy, r, a0, a1)}" fill="none" stroke="{color}" stroke-width="{sw}"/>'
    p += f'<path d="{arrowhead(cx, cy, r, a1, sw * 1.05, sw * 1.5)}" fill="{color}"/>'
    x0, y0 = pt(cx, cy, r, a0)
    p += f'<path d="M{cx + 1:.2f} {y0:.2f}H{x0 + sw / 2:.2f}" stroke="{color}" stroke-width="{sw}"/>'
    return p


def single_loop(cx, cy, r, sw, color, dot):
    """One arrow returning to its start, with the part (dot) inside."""
    a0, a1 = -60, 230
    p = f'<path d="{arc(cx, cy, r, a0, a1)}" fill="none" stroke="{color}" stroke-width="{sw}"/>'
    p += f'<path d="{arrowhead(cx, cy, r, a1, sw * 1.05, sw * 1.6)}" fill="{color}"/>'
    p += f'<rect x="{cx - r * 0.32:.2f}" y="{cy - r * 0.32:.2f}" width="{r * 0.64:.2f}" height="{r * 0.64:.2f}" rx="{r * 0.1:.2f}" fill="{dot}"/>'
    return p


def badge(inner):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 55.4 55.4">'
            f'<circle cx="27.7" cy="27.7" r="27.7" fill="{DARK}"/>{inner}</svg>\n')


def main():
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    marks = {
        "A-ctyri-kroky": four_steps(27.7, 27.7, 15.5, 5.2, WHITE),
        "B-navrat": single_loop(27.7, 27.7, 15.5, 5.2, WHITE, MINT),
        "C-g-navrat": g_return(27.7, 27.7, 15.5, 5.2, WHITE),
    }
    for name, inner in marks.items():
        open(os.path.join(OUT, f"{name}.svg"), "w").write(badge(inner))

    # step icons for the web: four rings, one quarter active each
    for i in range(4):
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">'
               f'{four_steps(20, 20, 14, 4.2, GREEN, active=i, dim="#C3D4CB")}</svg>\n')
        open(os.path.join(OUT, f"krok-{i + 1}.svg"), "w").write(svg)
    print("ok")


if __name__ == "__main__":
    main()


def ring_svg(labels):
    """Big interactive process ring for the web: each arc carries data-seg."""
    cx = cy = 100
    r, sw, gap = 78, 16, 10
    out = []
    for i in range(4):
        a0 = -90 + i * 90 + gap / 2
        a1 = -90 + (i + 1) * 90 - gap / 2
        if i == 3:
            a1 -= sw * 0.9 / r * 57.2958
        out.append(f'<path class="ring__seg" data-seg="{i}" d="{arc(cx, cy, r, a0, a1)}" fill="none" stroke-width="{sw}"/>')
        if i == 3:
            out.append(f'<path class="ring__seg ring__head" data-seg="3" d="{arrowhead(cx, cy, r, a1, sw * 1.05, sw * 1.5)}"/>')
    return ('<svg class="ring" viewBox="0 0 200 200" aria-hidden="true">' + "".join(out) + "</svg>")

"""Sestaví statické stránky ze šablony src/template.html a textů src/content.py.

Spuštění z kořene repozitáře:  python3 tools/build.py
Výstup: index.html (CZ), de/index.html, en/index.html
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "src"))
from content import LANGS  # noqa: E402
sys.path.insert(0, os.path.join(ROOT, "tools"))
from marks import ring_svg, four_steps  # noqa: E402

ICONS = ['<path d="M4 6l6 6 4-4 6 6"/><path d="M15 14h5V9"/>', '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2"/>', '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.2l2.8 2.8L16 9.8"/>', '<path d="M5 7h14M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/><path d="M9.5 13.5h5"/>', '<circle cx="19.50" cy="12.00" r="1.1" fill="currentColor" stroke="none"/><circle cx="18.50" cy="15.75" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.75" cy="18.50" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.00" cy="19.50" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.25" cy="18.50" r="1.1" fill="currentColor" stroke="none"/><circle cx="5.50" cy="15.75" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.50" cy="12.00" r="1.1" fill="currentColor" stroke="none"/><circle cx="5.50" cy="8.25" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.25" cy="5.50" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.00" cy="4.50" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.75" cy="5.50" r="1.1" fill="currentColor" stroke="none"/><circle cx="18.50" cy="8.25" r="1.1" fill="currentColor" stroke="none"/>']

# Czech: keep one-letter prepositions/conjunctions with the next word
CZ_NBSP = re.compile(r"(?<![\w&])([kKsSvVzZoOuUaAiI]) ")


# Kruh ze čtyř oblouků se stejnou geometrií jako znak v logu; krok N = N vybarvených oblouků.
RING_ARCS = [
    "M42.28,25.65c-.91-6.47-6.06-11.62-12.53-12.53l.91-6.43c9.32,1.31,16.74,8.74,18.05,18.05L42.28,25.65Z",
    "M30.66,48.71l-.91-6.43c6.47-.91,11.62-6.06,12.53-12.53l6.43.91C47.4,39.98,39.98,47.4,30.66,48.71Z",
    "M24.74,48.71c-9.31-1.31-16.74-8.73-18.05-18.05l6.43-.91c.91,6.47,6.06,11.62,12.53,12.53L24.74,48.71Z",
    "M13.12,25.65l-6.43-.91c1.31-9.31,8.74-16.74,18.05-18.05l.91,6.43C19.18,14.03,14.03,19.18,13.12,25.65Z",
]
STEP_ICONS = [
    '<path d="M4 8.5l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8.5l8 4 8-4M12 12.5v9"/>',
    '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L20.5 20.5"/><path d="M7.8 10.6l2 2 3.6-3.7"/>',
    '<path d="M7.5 10h7v11h-7z"/><path d="M9.5 10V6.5h3V10"/><path d="M16.5 5.5h.01M19 4h.01M19 7h.01M21 5.5h.01"/>',
    '<path d="M2.5 7h11v9h-11zM13.5 10h4l3 3v3h-7z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
]


def step_ring(n):
    arcs = "".join(f'<path d="{d}" fill="{"#42795B" if k < n else "#C9DDD2"}"/>' for k, d in enumerate(RING_ARCS))
    icon = ""
    return f'<svg class="how__ring" viewBox="5.5 5.5 44.4 44.4" aria-hidden="true">{arcs}{icon}</svg>'


def nbsp_cs(text):
    return CZ_NBSP.sub(r"\1&nbsp;", text)


def esc(text):
    # values may contain deliberate entities/markup (&nbsp; &shy; <br>) – escape only bare quotes for attributes
    return text.replace('"', "&quot;")


def render(lang, home, data, page="home"):
    tpl = open(os.path.join(ROOT, "src", "template.html"), encoding="utf-8").read()
    fix = nbsp_cs if lang == "cs" else (lambda s: s)

    values = {}
    for key, val in data.items():
        if key in ("steps", "usp", "types", "states", "sav_rows", "sav_total", "cats", "tiers", "order"):
            continue
        if isinstance(val, list) and val and isinstance(val[0], tuple):
            if key in ("pilot", "law_time"):
                values[key] = "".join(f'<li><span class="pilot__when">{fix(a)}</span><p>{fix(b)}</p></li>' for a, b in val)
            else:
                values[key] = "".join(f'<div class="col"><h3>{fix(a)}</h3><p>{fix(b)}</p></div>' for a, b in val)
            continue
        if isinstance(val, list):
            values[key] = "".join(f"<li>{fix(v)}</li>" for v in val)
        else:
            values[key] = esc(fix(val))

    steps = []
    for i, (title, body) in enumerate(data["steps"], 1):
        art = step_ring(i)
        steps.append(
            f'''        <li class="how__step">
          <div class="how__head">{art}<span class="how__no">{i:02d}</span></div>
          <h3 class="how__name">{fix(title)}</h3>
          <p class="how__text">{fix(body)}</p>
        </li>'''
        )
    values["steps"] = "\n".join(steps)
    tiers = []
    for i, (name, body, badge) in enumerate(data["tiers"], 1):
        level = "".join(f'<span class="tiers__tri{" is-on" if k <= i else ""}"></span>' for k in (1, 2, 3))
        tiers.append(
            f'''        <li class="tiers__item{" tiers__item--main" if badge else ""}">
          <div class="tiers__head"><span class="tiers__level" aria-hidden="true">{level}</span>{f'<span class="tiers__badge">{fix(badge)}</span>' if badge else ""}</div>
          <h3 class="tiers__name">{name}</h3>
          <p class="tiers__text">{fix(body)}</p>
        </li>'''
        )
    values["tiers"] = "\n".join(tiers)
    values["order"] = "".join(
        f'<li><span class="order__no">{i:02d}</span><div><strong>{fix(t)}</strong><span>{fix(b)}</span></div></li>'
        for i, (t, b) in enumerate(data["order"], 1))
    # trojúhelníček místo tečky na konci velkých nadpisů (jako v logu)
    dot = '<span class="tri-dot" aria-hidden="true"></span>'
    for k in ("hero_title", "how_title", "off_title", "cat_title", "pass_title", "gar_title",
              "ins_title", "law_title", "q_title", "base_title", "tier_title"):
        v = values.get(k, "")
        if v.endswith(".</em>"):
            values[k] = v[:-6] + "</em>" + dot
        elif v.endswith("."):
            values[k] = v[:-1] + dot
    values["ring"] = ring_svg([t for t, _ in data["steps"]])
    import segno
    qr = segno.make("https://www.greenparts.cz/pas/GP-000012", error="m").svg_inline(scale=1, border=0, dark="#243B33", omitsize=True)
    values["qr"] = qr
    values["sav_rows"] = "".join(f"<div><dt>{fix(k)}</dt><dd>{v}</dd></div>" for k, v in data["sav_rows"])
    values["sav_total_k"], values["sav_total_v"] = fix(data["sav_total"][0]), data["sav_total"][1]
    icons = ICONS
    values["usp"] = "".join(
        f'<div class="usp__item"><svg class="usp__icon" viewBox="0 0 24 24" aria-hidden="true">{icons[i]}</svg>'
        f'<div><p class="usp__t">{fix(a)}</p><p class="usp__s">{fix(s)}</p></div></div>'
        for i, (a, s) in enumerate(data["usp"]))
    cat_url = home + "katalog/"
    values["cat_url"] = cat_url
    values["page_title"] = esc({"home": data["meta_title"], "catalog": data["cat_page_title"], "pass": data["pp_page_title"]}[page])
    tiles = [("bumper", "narazniky"), ("wing", "blatniky"), ("bonnet", "kapoty"), ("door", "dvere"), ("light", "svetla")]
    values["popular"] = "".join(
        f'<a class="tile" href="{cat_url}?kat={k}">'
        f'{open(os.path.join(ROOT, "dily", f + ".svg"), encoding="utf-8").read().strip()}'
        f'<span class="tile__name">{data["cats"][k]}</span><span class="tri-arrow" aria-hidden="true"></span></a>'
        for k, f in tiles)
    cat = {k: data[k] for k in ("types", "states", "cats", "cat_count", "cat_count1", "cat_count24", "cat_ask", "cat_prefill", "cat_all")}
    cat["lang"] = lang
    cat["pass_url"] = home + "pas/"
    cat["cat_open"] = data["cat_open"]
    pp = {k: v for k, v in data.items() if k.startswith("pp_")}
    pp.update({k: data[k] for k in ("types", "states", "cats", "cat_prefill")})
    pp["lang"] = lang
    pp["home"] = home
    values["pp_i18n"] = json.dumps(pp, ensure_ascii=False).replace("</", "<\\/")
    values["cat_i18n"] = json.dumps(cat, ensure_ascii=False).replace("</", "<\\/")
    values["lang"] = lang
    values["home"] = home
    values["langs"] = " ".join(
        f'<a href="{h + {"home": "", "catalog": "katalog/", "pass": "pas/"}[page]}" hreflang="{l}"{" aria-current=\"page\"" if l == lang else ""}>{label}</a>'
        for l, label, h, _ in LANGS
    )

    def sub(m):
        key = m.group(1)
        if key not in values:
            raise KeyError(f"missing text '{key}' for {lang}")
        return values[key]

    keep = {"home": "HOME", "catalog": "CATALOG", "pass": "PASS"}[page]
    for drop in ("HOME", "CATALOG", "PASS"):
        if drop != keep:
            tpl = re.sub(r"<!--%s-->.*?<!--/%s-->\n" % (drop, drop), "", tpl, flags=re.S)
    tpl = tpl.replace("<!--%s-->\n" % keep, "").replace("<!--/%s-->\n" % keep, "")
    return re.sub(r"\{\{(\w+)\}\}", sub, tpl)


for lang, _label, home, data in LANGS:
    out_dir = ROOT if home == "/" else os.path.join(ROOT, home.strip("/"))
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(render(lang, home, data))
    cat_dir = os.path.join(out_dir, "katalog")
    os.makedirs(cat_dir, exist_ok=True)
    with open(os.path.join(cat_dir, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(render(lang, home, data, "catalog"))
    pass_dir = os.path.join(out_dir, "pas")
    os.makedirs(pass_dir, exist_ok=True)
    with open(os.path.join(pass_dir, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(render(lang, home, data, "pass"))
    print("built", os.path.relpath(out_dir, ROOT) or ".", "+ katalog + pas")

# QR kód pro každý díl: vede na jeho digitální pas
import segno
qr_dir = os.path.join(ROOT, "pas", "qr")
os.makedirs(qr_dir, exist_ok=True)
for _p in json.load(open(os.path.join(ROOT, "data", "dily.json"), encoding="utf-8"))["dily"]:
    with open(os.path.join(qr_dir, _p["grp"] + ".svg"), "w", encoding="utf-8") as fh:
        fh.write(segno.make("https://www.greenparts.cz/pas/" + _p["grp"], error="m").svg_inline(scale=1, border=0, dark="#243B33", omitsize=True).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
print("qr", len(os.listdir(qr_dir)))

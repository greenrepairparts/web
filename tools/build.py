"""Sestaví statické stránky ze šablony src/template.html a textů src/content.py.

Spuštění z kořene repozitáře:  python3 tools/build.py
Výstup: index.html (CZ), de/index.html, en/index.html
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "src"))
from content import LANGS  # noqa: E402

# Czech: keep one-letter prepositions/conjunctions with the next word
CZ_NBSP = re.compile(r"(?<![\w&])([kKsSvVzZoOuUaAiI]) ")


def nbsp_cs(text):
    return CZ_NBSP.sub(r"\1&nbsp;", text)


def esc(text):
    # values may contain deliberate entities/markup (&nbsp; &shy; <br>) – escape only bare quotes for attributes
    return text.replace('"', "&quot;")


def render(lang, home, data):
    tpl = open(os.path.join(ROOT, "src", "template.html"), encoding="utf-8").read()
    fix = nbsp_cs if lang == "cs" else (lambda s: s)

    values = {}
    for key, val in data.items():
        if isinstance(val, list) and val and isinstance(val[0], tuple):
            continue
        if isinstance(val, list):
            values[key] = "".join(f"<li>{fix(v)}</li>" for v in val)
        else:
            values[key] = esc(fix(val))

    steps = []
    for i, (title, body) in enumerate(data["steps"], 1):
        steps.append(
            f'''      <details class="step">
        <summary>
          <span class="step__no">({i:02d})</span>
          <span class="step__title">{fix(title)}</span>
          <span class="step__icon" aria-hidden="true">↓</span>
        </summary>
        <div class="step__body"><p>{fix(body)}</p></div>
      </details>'''
        )
    values["steps"] = "\n".join(steps)
    values["lang"] = lang
    values["home"] = home
    values["langs"] = " ".join(
        f'<a href="{h}" hreflang="{l}"{" aria-current=\"page\"" if l == lang else ""}>{label}</a>'
        for l, label, h, _ in LANGS
    )

    def sub(m):
        key = m.group(1)
        if key not in values:
            raise KeyError(f"missing text '{key}' for {lang}")
        return values[key]

    return re.sub(r"\{\{(\w+)\}\}", sub, tpl)


for lang, _label, home, data in LANGS:
    out_dir = ROOT if home == "/" else os.path.join(ROOT, home.strip("/"))
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(render(lang, home, data))
    print("built", os.path.relpath(os.path.join(out_dir, "index.html"), ROOT))

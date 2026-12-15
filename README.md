# Green Parts – web

Jednostránkový statický web ve třech jazycích (CZ `/`, DE `/de/`, EN `/en/`). Bez frameworku.

## Úpravy textů
1. Texty jsou v `src/content.py` (CS, DE, EN), kostra stránky v `src/template.html`.
2. Po úpravě spusť z kořene repa: `python3 tools/build.py`
3. Skript přegeneruje `index.html`, `de/index.html` a `en/index.html`. Ty se commitují, Vercel je jen vystaví.

## Soubory
- `styles.css`: vzhled (barvy z prezentací Green Repair)
- `main.js`: mobilní menu a vyjíždějící poptávka; odesílání formuláře zatím není zapojené
- `naraznik.svg`: grafika nárazníku z bodů (generuje `tools/bumper.py`, lze nahradit vlastní)
- `fonts/`: Host Grotesk (SIL Open Font License)

Web má `noindex` a `robots.txt` zakazuje indexaci.
Vercel: Application Preset „Other“, bez build příkazu. `src/` a `tools/` se nenasazují (`.vercelignore`).

## Katalog dílů
- Stránka `/katalog/` (a `/de/katalog/`, `/en/katalog/`) se generuje ze stejné šablony (bloky `<!--CATALOG-->`).
- Díly jsou v `data/dily.json`. Pole `ukazka: true` zobrazí štítek „Ukázková data“; u ostrých dat ho přepni na `false`.
- Kategorie (nárazníky, blatníky…) se odvozují z typu dílu (`bumper_front` → `bumper`). Odkaz `/katalog/?kat=bumper` otevře katalog s filtrem.
- Ikony dílů v úvodu generuje `tools/parts.py` (složka `dily/`).

## Digitální pas dílu

Každý díl z `data/dily.json` má stránku `/pas/<číslo>` (např. `/pas/GP-0012`, také `/de/pas/…`, `/en/pas/…`).
Adresy obsluhuje `vercel.json` (rewrite na `/pas/index.html`), obsah doplní `main.js` z `data/dily.json`.
QR kódy se generují při buildu do `pas/qr/<číslo>.svg` a vedou na `https://www.greenparts.cz/pas/<číslo>`.

Pole dílu: `grp` (naše číslo), `typ`, `znacka`, `model`, `roky`, `oe`, `stav` (`renovated` | `excellent`),
`renovace` (datum ISO nebo `null`), `povrch` (`primer` | `original`), `kontrola` (datum ISO), `skladem` (true/false),
`foto` (`{"pred": [url], "po": [url]}`, prázdné = zástupná ilustrace „Fotografie doplníme“).

Světla, masky a lišty (`light_*`, `grille_*`, `trim_*`) se nelakují: vždy `stav: "excellent"` (Original), `renovace: null`, `povrch: null` (řádek Povrch se v pasu nezobrazí).

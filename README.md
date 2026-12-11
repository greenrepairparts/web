# Green Repair Parts – web

Jednostránkový statický web (HTML + CSS, bez frameworku a bez buildu).

- `index.html` – obsah stránky
- `styles.css` – vzhled
- `main.js` – přepínač ve formuláři; odesílání zatím není zapojené
- `naraznik.svg` – grafika nárazníku z bodů (generuje `tools/bumper.py` mimo repo, lze nahradit vlastní)
- `fonts/` – Host Grotesk (SIL Open Font License)

Web má `noindex` a `robots.txt` zakazuje indexaci.
Nasazení: Vercel, Framework Preset „Other“, bez build příkazu.

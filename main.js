(function () {
  // Díly: nejdřív z databáze (/api/dily), když ještě není připojená, tak ukázková data.
  function loadParts(id) {
    var demo = function () { return fetch('/data/dily.json').then(function (r) { return r.json(); }); };
    return fetch('/api/dily' + (id ? '?id=' + encodeURIComponent(id) : '')).then(function (r) {
      if (r.status === 503 || !(r.headers.get('content-type') || '').includes('json')) return demo();
      if (r.status === 404) return { ukazka: false, dily: [] };
      if (!r.ok) throw new Error('api');
      return r.json();
    }, demo);
  }

  /* ---------- Pásy z trojúhelníčků: „renovace“ zleva doprava ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var THEMES = {
    light: { from: [159, 179, 171], to: [66, 121, 91] },
    dark: { from: [82, 102, 94], to: [183, 226, 194] }
  };
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function setupBand(el, index) {
    var canvas = el.querySelector('canvas');
    var theme = THEMES[el.dataset.theme] || THEMES.light;
    var tris = [], start = null, drawn = false, visible = false;

    function build() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = el.clientWidth, h = el.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var step = w < 600 ? 8 : 10, size = step * 0.54, rand = rng(1234 + index * 97);
      tris = [];
      var row = 0;
      for (var y = step / 2; y < h; y += step * 0.866, row++) {
        for (var x = step / 2 + (row % 2 ? step / 2 : 0); x < w + step; x += step) {
          var u = x / w;
          var r = rand();
          if (r < Math.max(0, 0.75 - u * 1.3)) continue;
          var t = Math.min(1, Math.max(0, (u - 0.25) / 0.45));
          var c = theme.from.map(function (a, i) { return Math.round(a + (theme.to[i] - a) * t); });
          var j = Math.max(0, 0.45 - u) * 4;
          tris.push({ x: x + (rand() - .5) * j, y: y + (rand() - .5) * j, s: size,
                      col: 'rgb(' + c.join(',') + ')', a: 0.35 + 0.65 * t, at: u * 900 + rand() * 300 });
        }
      }
      return ctx;
    }
    var ctx = build();

    function paint(now) {
      var w = el.clientWidth, h = el.clientHeight;
      ctx.clearRect(0, 0, w, h);
      var elapsed = reduce ? 1e9 : now - start, done = true;
      for (var i = 0; i < tris.length; i++) {
        var tr = tris[i], k = Math.min(1, Math.max(0, (elapsed - tr.at) / 220));
        if (k < 1) done = false;
        if (k <= 0) continue;
        ctx.globalAlpha = tr.a * k;
        ctx.fillStyle = tr.col;
        var s = tr.s * (0.6 + 0.4 * k);
        ctx.beginPath();
        ctx.moveTo(tr.x - s / 2, tr.y - s / 2);
        ctx.lineTo(tr.x + s / 2, tr.y);
        ctx.lineTo(tr.x - s / 2, tr.y + s / 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!done) requestAnimationFrame(paint); else drawn = true;
    }
    function run() { start = performance.now(); requestAnimationFrame(paint); }

    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !visible) { visible = true; run(); io.disconnect(); }
        });
      }, { threshold: 0.4 });
      io.observe(el);
    } else { visible = true; run(); }

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { ctx = build(); if (visible) { start = performance.now() - 1e9; requestAnimationFrame(paint); } }, 150);
    });
    el._replay = function () { ctx = build(); visible = true; run(); };
  }
  document.querySelectorAll('.tri-band').forEach(setupBand);

  /* ---------- Mobilní menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Vyjíždějící poptávka ---------- */
  var drawer = document.getElementById('drawer');
  var form = document.getElementById('form');
  var status = document.getElementById('form-status');
  var msgLabel = document.getElementById('msg-label');
  var lastFocus = null;

  function setType(type) {
    var radio = form.querySelector('input[name="typ"][value="' + type + '"]');
    if (radio) radio.checked = true;
    msgLabel.textContent = form.dataset['msg' + type.charAt(0).toUpperCase() + type.slice(1)];
    var vin = document.getElementById('vin-field');
    if (vin) { vin.hidden = type === 'partner'; if (vin.hidden) vin.querySelector('input').value = ''; }
  }

  function openDrawer(type) {
    lastFocus = document.activeElement;
    if (type) setType(type);
    status.textContent = '';
    drawer.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      var b = drawer.querySelector('.tri-band');
      if (b && b._replay) setTimeout(b._replay, 250);
      setTimeout(function () { form.querySelector('input[name="jmeno"]').focus({ preventScroll: true }); }, 350);
    });
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    setTimeout(function () { drawer.hidden = true; }, 450);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-open-form]');
    if (opener) { e.preventDefault(); openDrawer(opener.getAttribute('data-open-form')); return; }
    if (e.target.closest('[data-close-form]')) closeDrawer();
  });

  document.addEventListener('keydown', function (e) {
    if (drawer.hidden) return;
    if (e.key === 'Escape') { closeDrawer(); return; }
    if (e.key === 'Tab') {
      var items = drawer.querySelectorAll('button, input, textarea, a[href]');
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  form.addEventListener('change', function (e) {
    if (e.target.name === 'typ') setType(e.target.value);
  });

  // Odesílání přes Web3Forms (https://web3forms.com). Klíč je v src/content.py (W3F_KEY), smí být veřejný.
  var sending = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (el) {
      var valid = el.checkValidity() && el.value.trim() !== '';
      el.closest('.field').classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) { status.textContent = form.dataset.stInvalid; return; }
    var key = form.dataset.key;
    if (!key) { status.textContent = form.dataset.stNotyet; return; }
    if (form.botcheck.checked) return;

    var typeEl = form.querySelector('input[name="typ"]:checked');
    var typeLabel = typeEl ? typeEl.nextElementSibling.textContent.trim() : '';
    var val = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
    var data = {
      access_key: key,
      subject: 'Green Parts – poptávka z webu: ' + typeLabel + ' – ' + val('jmeno'),
      from_name: 'Web Green Parts',
      name: val('jmeno'),
      email: val('email'),
      'Typ poptávky': typeLabel,
      'Firma': val('firma'),
      'Telefon': val('telefon'),
      'Zpráva': val('zprava'),
      'Jazyk webu': (form.dataset.lang || '').toUpperCase(),
      'Stránka': location.href
    };
    if (typeEl && typeEl.value !== 'partner') data['VIN / OE číslo'] = val('vin_oe');

    sending = true;
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = form.dataset.stSending;
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.success; }); })
      .catch(function () { return false; })
      .then(function (done) {
        sending = false;
        btn.disabled = false;
        status.textContent = done ? form.dataset.stOk : form.dataset.stErr;
        if (done) {
          var t = typeEl ? typeEl.value : 'offer';
          form.reset();
          setType(t);
        }
      });
  });


  /* ---------- Katalog dílů a vyhledávání ---------- */
  var catEl = document.getElementById('katalog');
  if (catEl) {
    var I = JSON.parse(document.getElementById('cat-i18n').textContent);
    var qIn = document.getElementById('cat-q');
    var selBrand = document.getElementById('cat-brand');
    var selModel = document.getElementById('cat-model');
    var selType = document.getElementById('cat-type');
    var rowsEl = document.getElementById('cat-rows');
    var countEl = document.getElementById('cat-count');
    var emptyEl = document.getElementById('cat-empty');
    var parts = [];

    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
    function logo(brand, cls) { return '<img class="' + cls + '" src="/znacky/' + slug(brand) + '.svg" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'; }
    function compact(s) { return norm(s).replace(/[\s\-.]/g, ''); }
    function opts(sel, values, label) {
      var keep = sel.value;
      sel.innerHTML = '<option value="">' + esc(I.cat_all) + '</option>' + values.map(function (v) {
        return '<option value="' + esc(v[0]) + '">' + esc(v[1]) + '</option>';
      }).join('');
      sel.value = values.some(function (v) { return v[0] === keep; }) ? keep : '';
    }
    function uniq(arr) { return arr.filter(function (v, i) { return arr.indexOf(v) === i; }).sort(function (a, b) { return a.localeCompare(b, I.lang); }); }
    function plural(n) {
      if (n === 1) return I.cat_count1;
      if (n >= 2 && n <= 4) return I.cat_count24.replace('{n}', n);
      return I.cat_count.replace('{n}', n);
    }
    function refreshModels() {
      var b = selBrand.value;
      opts(selModel, uniq(parts.filter(function (p) { return !b || p.znacka === b; }).map(function (p) { return p.model; })).map(function (m) { return [m, m]; }));
    }
    function render() {
      var q = norm(qIn.value.trim()), qc = compact(qIn.value);
      var words = q.split(/\s+/).filter(Boolean);
      var list = parts.filter(function (p) {
        if (selBrand.value && p.znacka !== selBrand.value) return false;
        if (selModel.value && p.model !== selModel.value) return false;
        if (selType.value && p.cat !== selType.value) return false;
        if (!words.length) return true;
        var hay = norm([p.grp, p.oe, p.znacka, p.model, p.roky, p.name, p.state, I.cats[p.cat] || ''].join(' '));
        if (qc.length >= 4 && (compact(p.oe).indexOf(qc) !== -1 || compact(p.grp).indexOf(qc) !== -1)) return true;
        return words.every(function (w) { return hay.indexOf(w) !== -1; });
      });
      countEl.textContent = plural(list.length);
      emptyEl.hidden = list.length > 0;
      rowsEl.innerHTML = list.map(function (p) {
        return '<div class="catalog__row" data-href="' + esc(I.pass_url + p.grp) + '">' +
          '<div class="c-part">' + logo(p.znacka, 'c-logo') + '<div><a class="c-name" href="' + esc(I.pass_url + p.grp) + '" title="' + esc(I.cat_open) + '">' + esc(p.name) + '</a><span class="c-car">' + esc(p.znacka + ' ' + p.model + ' · ' + p.roky) + '</span></div></div>' +
          '<div class="c-oe"><span class="c-k">OE</span>' + esc(p.oe) + '</div>' +
          '<div class="c-grp">' + esc(p.grp) + '</div>' +
          '<div class="c-state"><span class="pill pill--' + esc(p.stav) + '">' + esc(p.state) + '</span></div>' +
          '<div class="c-act"><button class="button button--small" type="button" data-ask="' + esc(p.grp) + '">' + esc(I.cat_ask) + '</button></div>' +
          '</div>';
      }).join('');
    }

    loadParts('').then(function (d) {
      parts = d.dily.map(function (p) {
        p.name = I.types[p.typ] || p.typ;
        p.state = I.states[p.stav] || p.stav;
        p.cat = p.typ.split('_')[0];
        return p;
      });
      document.getElementById('cat-sample').hidden = !d.ukazka;
      opts(selBrand, uniq(parts.map(function (p) { return p.znacka; })).map(function (b) { return [b, b]; }));
      var cats = uniq(parts.map(function (p) { return p.cat; }));
      opts(selType, cats.map(function (c) { return [c, I.cats[c] || c]; }).sort(function (a, b) { return a[1].localeCompare(b[1], I.lang); }));
      var params = new URLSearchParams(location.search);
      if (params.get('kat')) selType.value = params.get('kat');
      if (params.get('q')) qIn.value = params.get('q');
      refreshModels();
      render();
    });

    qIn.addEventListener('input', render);
    selBrand.addEventListener('change', function () { refreshModels(); render(); });
    selModel.addEventListener('change', render);
    selType.addEventListener('change', render);
    document.getElementById('cat-reset').addEventListener('click', function () {
      qIn.value = ''; selBrand.value = ''; refreshModels(); selModel.value = ''; selType.value = ''; render();
    });

    rowsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ask]');
      if (!btn) {
        var row = e.target.closest('[data-href]');
        if (row && !e.target.closest('a')) location.href = row.getAttribute('data-href');
        return;
      }
      var p = parts.filter(function (x) { return x.grp === btn.getAttribute('data-ask'); })[0];
      openDrawer('seek');
      form.querySelector('textarea[name="zprava"]').value = I.cat_prefill
        .replace('{grp}', p.grp).replace('{part}', p.name)
        .replace('{car}', p.znacka + ' ' + p.model).replace('{oe}', p.oe);
    });

    var heroForm = document.getElementById('hero-search');
    if (heroForm) heroForm.addEventListener('submit', function (e) {
      e.preventDefault();
      qIn.value = document.getElementById('hero-q').value;
      selBrand.value = ''; refreshModels(); selModel.value = ''; selType.value = '';
      render();
      catEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Digitální pas dílu (/pas/<číslo>) ---------- */
  var ppEl = document.getElementById('ppass');
  if (ppEl) {
    var P = JSON.parse(document.getElementById('pp-i18n').textContent);
    var ART = { bumper: 'narazniky', wing: 'blatniky', bonnet: 'kapoty', door: 'dvere', light: 'svetla' };
    var pe = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var pslug = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
    var fmt = function (iso) { if (!iso) return ''; var d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString(P.lang === 'cs' ? 'cs-CZ' : P.lang, { day: 'numeric', month: 'numeric', year: 'numeric' }); };
    var seg = location.pathname.replace(/\/+$/, '').split('/').pop();
    var id = (new URLSearchParams(location.search).get('id') || (/^gp-\d+$/i.test(seg) ? seg : '')).toUpperCase();

    // jazykové odkazy ať vedou na stejný díl
    if (id) document.querySelectorAll('.langs a[hreflang]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').replace(/pas\/?$/, 'pas/' + id)); });

    loadParts(id).then(function (d) {
      var p = d.dily.filter(function (x) { return x.grp.toUpperCase() === id; })[0];
      if (!p) { document.getElementById('pp-missing').hidden = false; return; }
      document.getElementById('pp-sample').hidden = !d.ukazka;
      var cat = p.typ.split('_')[0], name = P.types[p.typ] || p.typ, reno = !!p.renovace;
      document.title = p.grp + ' · ' + name + ' – ' + P.pp_page_title;
      document.getElementById('pp-title').textContent = p.grp;
      document.getElementById('pp-name').textContent = name + ' · ' + p.znacka + ' ' + p.model;
      document.getElementById('pp-qr').innerHTML = window.qrcode ? (function () {
        var q = qrcode(0, 'M'); q.addData('https://www.greenparts.cz/pas/' + p.grp); q.make();
        var n = q.getModuleCount(), d = '';
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
        return '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" width="86" height="86" role="img" aria-label="QR ' + pe(p.grp) + '"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + d + '" fill="#243B33"/></svg>';
      })() : '<img src="/pas/qr/' + pe(p.grp) + '.svg" alt="QR ' + pe(p.grp) + '" width="86" height="86">';

      var foto = p.foto || {}, art = '/dily/' + (ART[cat] || 'narazniky') + '.svg';
      var fig = function (list, label, side) {
        var inner = list && list.length
          ? '<img class="ppass__img" src="' + pe(list[0]) + '" alt="' + pe(label) + '" loading="lazy">'
          : '<div class="ppass__ph ppass__ph--' + side + '"><img src="' + art + '" alt=""><span>' + pe(P.pp_soon) + '</span></div>';
        return '<figure>' + inner + '<figcaption>' + pe(label) + '</figcaption></figure>';
      };
      document.getElementById('pp-photos').innerHTML =
        fig(foto.pred, reno ? P.pp_before : P.pp_in_photo, 'before') + fig(foto.po, reno ? P.pp_after : P.pp_out_photo, 'after');

      var row = function (k, v) { return '<div><dt>' + pe(k) + '</dt><dd>' + v + '</dd></div>'; };
      document.getElementById('pp-rows').innerHTML = [
        row(P.pp_part, pe(name)),
        row(P.pp_car, '<img class="ppass__brand" src="/znacky/' + pslug(p.znacka) + '.svg" alt="" onerror="this.remove()">' + pe(p.znacka + ' ' + p.model)),
        row(P.pp_years, pe(p.roky)),
        row(P.pp_oe, '<span class="ppass__mono">' + pe(p.oe) + '</span>'),
        row(P.pp_state, '<span class="pill pill--' + pe(p.stav) + '">' + pe(P.states[p.stav] || p.stav) + '</span>'),
        row(P.pp_reno, reno ? '<span class="ppass__stack">' + pe(fmt(p.renovace)) + '<small>' + pe(P.pp_reno_steps) + '</small></span>' : pe(P.pp_reno_none)),
        p.povrch ? row(P.pp_surface, pe(p.povrch === 'primer' ? P.pp_surf_primer : P.pp_surf_original)) : '',
        (p.kontrola || d.ukazka) ? row(P.pp_qc, '<span class="card__ok" aria-hidden="true"></span>' + pe(P.pp_qc_ok) + (p.kontrola ? ' · ' + pe(fmt(p.kontrola)) : '')) : '',
        row(P.pp_stock, p.skladem ? '<span class="ppass__in">' + pe(P.pp_in) + '</span>' : pe({ rezervovano: P.pp_reserved, prodano: P.pp_sold, renovace: P.pp_reno_now }[p.dostupnost] || P.pp_out))
      ].join('');
      document.getElementById('pp-body').hidden = false;

      document.getElementById('pp-ask').addEventListener('click', function () {
        openDrawer('seek');
        form.querySelector('textarea[name="zprava"]').value = P.cat_prefill
          .replace('{grp}', p.grp).replace('{part}', name).replace('{car}', p.znacka + ' ' + p.model).replace('{oe}', p.oe);
        var v = form.elements.vin_oe; if (v && !v.value) v.value = p.oe;
      });
    }).catch(function () { document.getElementById('pp-missing').hidden = false; });
  }

  if (location.hash === '#poptavka') openDrawer('offer');
})();

// Vyhledání podle OE čísla (číslo GP-… ze štítku otevře rovnou pas)
(function () {
  var f = document.querySelector('.lookup');
  if (!f) return;
  var inp = f.querySelector('input');
  inp.addEventListener('input', function () { f.classList.remove('is-bad'); });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = inp.value.trim();
    if (!v) { f.classList.add('is-bad'); inp.focus(); return; }
    var gp = v.match(/^gp[-\s]*(\d{1,6})$/i);
    if (gp) { location.href = f.getAttribute('data-pass') + 'GP-' + ('000000' + gp[1]).slice(-6); return; }
    location.href = f.getAttribute('data-cat') + '?q=' + encodeURIComponent(v);
  });
})();

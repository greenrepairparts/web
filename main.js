(function () {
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

  /* ---------- Procesní kruh: zvýrazní aktivní krok ---------- */
  var stepsSection = document.querySelector('.steps');
  var ringNo = document.getElementById('ring-no');
  var ringName = document.getElementById('ring-name');
  if (stepsSection && ringNo) {
    var defNo = ringNo.textContent, defName = ringName.textContent;
    var steps = stepsSection.querySelectorAll('.step');
    function show(step) {
      if (!step) {
        var open = stepsSection.querySelector('.step[open]');
        if (open) return show(open);
        stepsSection.removeAttribute('data-active');
        ringNo.textContent = defNo; ringName.textContent = defName;
        return;
      }
      var i = +step.dataset.step;
      stepsSection.setAttribute('data-active', i);
      ringNo.textContent = '0' + (i + 1);
      ringName.textContent = step.dataset.name;
    }
    steps.forEach(function (step) {
      step.addEventListener('mouseenter', function () { show(step); });
      step.addEventListener('mouseleave', function () { show(null); });
      step.addEventListener('toggle', function () {
        if (step.open) {
          steps.forEach(function (o) { if (o !== step) o.open = false; });
          show(step);
        } else { show(null); }
      });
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
  }

  function openDrawer(type) {
    lastFocus = document.activeElement;
    if (type) setType(type);
    status.textContent = '';
    drawer.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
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

  // Odesílání zatím není zapojené. Až bude klíč (např. Web3Forms), doplní se sem.
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (el) {
      var valid = el.checkValidity() && el.value.trim() !== '';
      el.closest('.field').classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    status.textContent = ok ? form.dataset.stNotyet : form.dataset.stInvalid;
  });

  if (location.hash === '#poptavka') openDrawer('offer');
})();

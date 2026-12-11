// Formulář zatím není napojený na odesílání.
// Až bude k dispozici přístupový klíč (např. Web3Forms), doplní se odeslání v submit handleru.
(function () {
  var form = document.getElementById('form');
  if (!form) return;

  var status = document.getElementById('form-status');
  var messageLabel = form.querySelector('[data-label-offer]');

  form.addEventListener('change', function (e) {
    if (e.target.name !== 'typ') return;
    var seek = e.target.value === 'Hledám díly';
    messageLabel.textContent = seek ? messageLabel.dataset.labelSeek : messageLabel.dataset.labelOffer;
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (el) {
      var field = el.closest('.field');
      var valid = el.checkValidity() && el.value.trim() !== '';
      field.classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    status.textContent = ok
      ? 'Formulář zatím není zapojený. Zpráva nebyla odeslána.'
      : 'Vyplňte prosím pole označená hvězdičkou.';
  });
})();

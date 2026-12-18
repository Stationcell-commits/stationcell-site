// Popup fidélité — accueil seulement. Une fois fermé ou cliqué, silence 7 jours.
(function () {
  'use strict';
  var KEY = 'stationcell-fidelite-popup';
  var WEEK = 7 * 24 * 60 * 60 * 1000;
  if (/fidelite/.test(location.pathname)) return;
  try {
    var last = Number(localStorage.getItem(KEY) || 0);
    if (last && Date.now() - last < WEEK) return;
  } catch (e) { /* localStorage bloqué : on affiche quand même, une fois */ }

  function remember() {
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
  }

  function show() {
    var previousFocus = document.activeElement;
    var overlay = document.createElement('div');
    overlay.className = 'loyalty-popup-overlay';
    overlay.innerHTML =
      '<div class="loyalty-popup" role="dialog" aria-modal="true" aria-labelledby="loyalty-popup-title">' +
        '<button class="loyalty-popup-close" type="button" aria-label="Fermer">✕</button>' +
        '<p class="loyalty-popup-eyebrow">Station<span>Cell</span> · Verdun</p>' +
        '<h2 id="loyalty-popup-title">Programme de fidélité</h2>' +
        '<p class="loyalty-popup-points"><strong>10 % de rabais sur ton premier achat, jusqu’à 20 $</strong><br>' +
        '<strong>1 $ avant taxes = 1 point</strong><br>' +
        '<strong>100 points = 10 $ de rabais</strong></p>' +
        '<p class="loyalty-popup-text">Réparations et accessoires compris. Ta carte gratuite, directement sur ton téléphone.</p>' +
        '<a class="loyalty-popup-cta" href="/fidelite">Créer ma carte gratuite</a>' +
        '<button class="loyalty-popup-later" type="button">Plus tard</button>' +
      '</div>';
    document.body.appendChild(overlay);
    document.body.classList.add('loyalty-popup-open');

    var cta = overlay.querySelector('.loyalty-popup-cta');
    var closeBtn = overlay.querySelector('.loyalty-popup-close');
    var laterBtn = overlay.querySelector('.loyalty-popup-later');

    function dismiss() {
      remember();
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      document.body.classList.remove('loyalty-popup-open');
      if (previousFocus && previousFocus.focus) previousFocus.focus();
    }
    function onKey(ev) {
      if (ev.key === 'Escape') { dismiss(); return; }
      if (ev.key !== 'Tab') return;
      var focusables = [closeBtn, cta, laterBtn];
      var i = focusables.indexOf(document.activeElement);
      ev.preventDefault();
      var next = ev.shiftKey
        ? focusables[(i <= 0 ? focusables.length : i) - 1]
        : focusables[(i + 1) % focusables.length];
      next.focus();
    }
    closeBtn.addEventListener('click', dismiss);
    laterBtn.addEventListener('click', dismiss);
    cta.addEventListener('click', remember);
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) dismiss();
    });
    document.addEventListener('keydown', onKey);
    // Petit délai pour laisser l'animation d'entrée jouer.
    requestAnimationFrame(function () {
      overlay.classList.add('is-visible');
      cta.focus();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(show, 1000); });
  } else {
    setTimeout(show, 1000);
  }
})();

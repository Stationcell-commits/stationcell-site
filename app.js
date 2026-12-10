// StationCell — recherche de prix par appareil.
// Données : prices.js (PRICES, searchPrices, findPrice, listBrands, listModels, listRepairs).
// Aucun appel réseau : tout est local.
(function () {
  'use strict';

  var brandEl = document.getElementById('brand');
  var modelEl = document.getElementById('model');
  var modelListEl = document.getElementById('model-list');
  var modelCountEl = document.getElementById('model-count');
  var chipsEl = document.getElementById('model-chips');
  var repairEl = document.getElementById('repair');
  var resultEl = document.getElementById('price-result');
  var priceLabelEl = document.getElementById('price-label');
  var priceAmountEl = document.getElementById('price-amount');
  var repairListEl = document.getElementById('repair-list');
  var repairListTitleEl = document.getElementById('repair-list-title');
  var repairListItemsEl = document.getElementById('repair-list-items');

  var money = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });

  var currentBrand = '';
  var currentModel = '';

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function resetRepair() {
    repairEl.innerHTML = '';
    repairEl.appendChild(el('option', 'Choisir une réparation', ''));
    repairEl.value = '';
    repairEl.disabled = true;
    resultEl.hidden = true;
    repairListEl.hidden = true;
    repairListItemsEl.innerHTML = '';
  }

  // Toutes les réparations du modèle, avec leur prix — comme chez Micro-Techno :
  // on choisit le téléphone et la liste des types de réparation s'affiche.
  function renderRepairList() {
    repairListItemsEl.innerHTML = '';
    if (!currentModel) { repairListEl.hidden = true; return; }
    var brand = currentBrand;
    if (!brand) {
      var row = PRICES.find(function (r) { return normStr(r[1]) === normStr(currentModel); });
      brand = row ? row[0] : '';
    }
    var repairs = listRepairs(brand, currentModel);
    if (!repairs.length) { repairListEl.hidden = true; return; }
    repairListTitleEl.textContent = 'Réparations pour ' + currentModel + ' (' + repairs.length + ')';
    repairs.forEach(function (pair) {
      var li = document.createElement('li');
      var b = el('button', null, 'repair-row');
      b.type = 'button';
      b.appendChild(el('span', pair[0], 'repair-name'));
      b.appendChild(el('span', money.format(pair[1]), 'repair-price'));
      b.addEventListener('click', function () {
        repairEl.value = pair[0];
        onRepairChange();
        if (resultEl.scrollIntoView) resultEl.scrollIntoView({ block: 'nearest' });
      });
      li.appendChild(b);
      repairListItemsEl.appendChild(li);
    });
    repairListEl.hidden = false;
  }

  function fillBrands() {
    brandEl.appendChild(el('option', 'Toutes les marques', ''));
    listBrands().forEach(function (b) {
      var o = el('option', b);
      o.value = b;
      brandEl.appendChild(o);
    });
  }

  // Modèles possibles selon la marque choisie (toutes si aucune).
  function availableModels() {
    if (currentBrand) return listModels(currentBrand);
    var seen = {};
    var out = [];
    PRICES.forEach(function (r) {
      if (!seen[r[1]]) { seen[r[1]] = true; out.push(r[1]); }
    });
    return out.sort();
  }

  function fillModelList() {
    modelListEl.innerHTML = '';
    availableModels().forEach(function (m) {
      var o = document.createElement('option');
      o.value = m;
      modelListEl.appendChild(o);
    });
  }

  // Le modèle tapé correspond-il exactement à un modèle connu ?
  function resolveModel(q) {
    var want = normStr(q.trim());
    if (!want) return null;
    var found = null;
    availableModels().forEach(function (m) {
      if (normStr(m) === want) found = m;
    });
    return found;
  }

  function fillRepairs(model) {
    resetRepair();
    var brand = currentBrand;
    if (!brand) {
      // Retrouver la marque du modèle (les noms de modèles sont uniques).
      var row = PRICES.find(function (r) { return normStr(r[1]) === normStr(model); });
      brand = row ? row[0] : '';
    }
    listRepairs(brand, model).forEach(function (pair) {
      var o = el('option', pair[0] + ' — ' + money.format(pair[1]));
      o.value = pair[0];
      repairEl.appendChild(o);
    });
    repairEl.disabled = false;
    renderRepairList();
  }

  function updateCount() {
    var q = modelEl.value.trim();
    if (!q) {
      modelCountEl.textContent = PRICES.length + ' prix de réparation au total — tape ton modèle pour filtrer.';
      chipsEl.hidden = true;
      chipsEl.innerHTML = '';
      return;
    }
    var query = currentBrand ? currentBrand + ' ' + q : q;
    var matches = searchPrices(query);
    var models = [];
    matches.forEach(function (r) {
      if (models.indexOf(r[1]) === -1) models.push(r[1]);
    });
    if (matches.length === 0) {
      modelCountEl.textContent = 'Aucune réparation trouvée pour « ' + q + ' ». Essaie un autre modèle, ou passe en magasin — le diagnostic est gratuit.';
      chipsEl.hidden = true;
      chipsEl.innerHTML = '';
      return;
    }
    modelCountEl.textContent = matches.length + ' réparation' + (matches.length > 1 ? 's' : '') +
      ' pour « ' + q + ' »' + (models.length > 1 ? ' — ' + models.length + ' modèles' : '') + '.';
    // Si la requête touche plusieurs modèles, proposer des raccourcis.
    if (models.length > 1 && models.length <= 8) {
      chipsEl.innerHTML = '';
      models.forEach(function (m) {
        var b = el('button', m, 'chip');
        b.type = 'button';
        b.addEventListener('click', function () {
          modelEl.value = m;
          onModelChange();
          modelEl.focus();
        });
        chipsEl.appendChild(b);
      });
      chipsEl.hidden = false;
    } else {
      chipsEl.hidden = true;
      chipsEl.innerHTML = '';
    }
  }

  function onModelChange() {
    var m = resolveModel(modelEl.value);
    if (m) {
      currentModel = m;
      fillRepairs(m);
    } else {
      currentModel = '';
      resetRepair();
    }
    updateCount();
  }

  function onRepairChange() {
    var repair = repairEl.value;
    if (!repair || !currentModel) { resultEl.hidden = true; return; }
    var brand = currentBrand;
    if (!brand) {
      var row = PRICES.find(function (r) { return normStr(r[1]) === normStr(currentModel); });
      brand = row ? row[0] : '';
    }
    var price = findPrice(brand, currentModel, repair);
    if (price == null) { resultEl.hidden = true; return; }
    priceLabelEl.textContent = brand + ' ' + currentModel + ' — ' + repair;
    priceAmountEl.textContent = money.format(price);
    resultEl.hidden = false;
  }

  brandEl.addEventListener('change', function () {
    currentBrand = brandEl.value;
    modelEl.value = '';
    currentModel = '';
    modelEl.disabled = false;
    fillModelList();
    resetRepair();
    updateCount();
    modelEl.focus();
  });

  modelEl.addEventListener('input', onModelChange);
  modelEl.addEventListener('change', onModelChange);
  repairEl.addEventListener('change', onRepairChange);

  fillBrands();
  fillModelList();
  modelEl.disabled = false;
  resetRepair();
  updateCount();
})();

// StationCell — demande de rendez-vous envoyée directement à la caisse.
// La caisse a une route publique POST /api/book : la demande y arrive comme
// rendez-vous (source « web ») et apparaît dans la page Rendez-vous.
(function () {
  'use strict';

  var BOOKING_EMAIL = 'mehdi.guenouche90@gmail.com';
  var BOOKING_URL = 'https://openrepairpos.stationcell.workers.dev/api/book';

  var form = document.getElementById('booking-form');
  if (!form) return;

  var deviceEl = document.getElementById('bk-device');
  var repairEl = document.getElementById('bk-repair');
  var dateEl = document.getElementById('bk-date');
  var timeEl = document.getElementById('bk-time');
  var nameEl = document.getElementById('bk-name');
  var phoneEl = document.getElementById('bk-phone');
  var emailEl = document.getElementById('bk-email');
  var notesEl = document.getElementById('bk-notes');
  var errorEl = document.getElementById('booking-error');
  var sentEl = document.getElementById('booking-sent');

  // Créneaux de 30 minutes, 10 h 00 à 18 h 30.
  var placeholder = document.createElement('option');
  placeholder.textContent = 'Choisir une heure';
  placeholder.value = '';
  timeEl.appendChild(placeholder);
  for (var h = 10; h <= 18; h++) {
    ['00', '30'].forEach(function (m) {
      var t = (h < 10 ? '0' : '') + h + ':' + m;
      var o = document.createElement('option');
      o.value = t;
      o.textContent = t;
      timeEl.appendChild(o);
    });
  }

  // Pas de date dans le passé.
  var today = new Date();
  dateEl.min = today.getFullYear() + '-' +
    String(today.getMonth() + 1).padStart(2, '0') + '-' +
    String(today.getDate()).padStart(2, '0');

  // Pré-remplir depuis la recherche de prix : « Apple iPhone 13 — Écran ».
  var bookBtn = document.getElementById('book-this');
  if (bookBtn) {
    bookBtn.addEventListener('click', function () {
      var label = document.getElementById('price-label').textContent || '';
      var parts = label.split(' — ');
      if (parts.length >= 2) {
        deviceEl.value = parts.slice(0, -1).join(' — ');
        repairEl.value = parts[parts.length - 1];
      }
    });
  }

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
    if (errorEl.scrollIntoView) errorEl.scrollIntoView({ block: 'center' });
  }

  // Le courriel de secours : même destinataire et même contenu qu'avant,
  // si la caisse ne répond pas.
  function buildMailto() {
    var dateText = new Date(dateEl.value + 'T12:00:00')
      .toLocaleDateString('fr-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    var lines = [
      'Demande de rendez-vous — StationCell',
      '',
      'Appareil : ' + deviceEl.value.trim(),
      'Réparation : ' + repairEl.value.trim(),
      'Date souhaitée : ' + dateText,
      'Heure souhaitée : ' + timeEl.value,
      'Nom : ' + nameEl.value.trim(),
      'Téléphone : ' + phoneEl.value.trim()
    ];
    if (emailEl.value.trim()) lines.push('Courriel : ' + emailEl.value.trim());
    if (notesEl.value.trim()) lines.push('', 'Détails : ' + notesEl.value.trim());
    var subject = 'Rendez-vous StationCell — ' + deviceEl.value.trim() + ' — ' + repairEl.value.trim();
    return 'mailto:' + BOOKING_EMAIL +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\n'));
  }

  function showFallback() {
    var mailto = buildMailto();
    form.setAttribute('data-mailto', mailto);
    // Le lien est construit avec encodeURIComponent : aucun texte du client
    // ne peut en sortir pour casser le HTML.
    errorEl.innerHTML = 'La demande n’a pas pu être envoyée. ' +
      '<a href="' + mailto + '">Clique ici pour l’envoyer par courriel</a>' +
      ' ou appelle-nous au <a href="tel:+15143471878">514-347-1878</a>.';
    errorEl.hidden = false;
    if (errorEl.scrollIntoView) errorEl.scrollIntoView({ block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorEl.hidden = true;
    sentEl.hidden = true;
    var missing = [];
    if (!deviceEl.value.trim()) missing.push('l’appareil');
    if (!repairEl.value.trim()) missing.push('la réparation');
    if (!dateEl.value) missing.push('la date');
    if (!timeEl.value) missing.push('l’heure');
    if (!nameEl.value.trim()) missing.push('ton nom');
    if (!phoneEl.value.trim()) missing.push('ton téléphone');
    if (missing.length) {
      showError('Il manque : ' + missing.join(', ') + '.');
      return;
    }
    var notes = [];
    if (emailEl.value.trim()) notes.push('Courriel : ' + emailEl.value.trim());
    if (notesEl.value.trim()) notes.push(notesEl.value.trim());
    var payload = {
      name: nameEl.value.trim(),
      phone: phoneEl.value.trim(),
      starts_at: dateEl.value + 'T' + timeEl.value,
      title: deviceEl.value.trim() + ' — ' + repairEl.value.trim(),
      notes: notes.join('\n')
    };
    // Sans fetch (très vieux navigateur), on retombe sur le courriel.
    if (typeof fetch !== 'function') { showFallback(); return; }
    fetch(BOOKING_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error('booking failed: ' + res.status);
      form.hidden = true;
      sentEl.hidden = false;
    }).catch(function () { showFallback(); });
  });
})();

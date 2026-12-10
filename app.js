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

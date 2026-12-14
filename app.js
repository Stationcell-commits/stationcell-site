// StationCell — recherche de prix par appareil.
// Données : prices.js (PRICES, searchPrices, findPrice, listBrands, listModels, listRepairs).
// Aucun appel réseau : tout est local.

// Prix de réparation : visibles sur le site (section prix, boutons « Voir les prix »
// et prix dans le chat d'aide). Mettre à false pour les masquer temporairement,
// comme le 13 déc. 2026 pendant une correction de prix.
var PRICES_VISIBLE = true;

// Anciens liens de la page unique : #prix, #rendez-vous et #contact
// vivent maintenant sur leurs propres pages.
(function () {
  'use strict';
  var path = window.location.pathname;
  if (path !== '/' && path !== '/index.html') return;
  var targets = { '#prix': '/prix', '#rendez-vous': '/rendez-vous', '#contact': '/contact' };
  if (targets[window.location.hash]) window.location.replace(targets[window.location.hash]);
})();

// Menu mobile : le bouton Menu ouvre/ferme la navigation principale.
(function () {
  'use strict';
  var toggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
})();

(function () {
  'use strict';

  if (!PRICES_VISIBLE) {
    var sec = document.getElementById('prix');
    if (sec) sec.style.display = 'none';
    document.querySelectorAll('[data-prices]').forEach(function (n) { n.style.display = 'none'; });
    document.querySelectorAll('a[href="#prix"], a[href="/prix"]').forEach(function (a) { a.style.display = 'none'; });
    return;
  }

  // La recherche de prix ne vit que sur /prix : sur les autres pages,
  // cet IIFE ne fait rien (le chat, lui, est partout).
  if (!document.getElementById('brand')) return;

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
  var modelPhotoEl = document.getElementById('model-photo');
  var modelPhotoImgEl = document.getElementById('model-photo-img');
  var modelPhotoNameEl = document.getElementById('model-photo-name');

  var money = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });

  var currentBrand = '';
  var currentModel = '';

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  // Image du modèle sélectionné : une photo officielle par modèle exact
  // pour les variantes courantes (Pro, Pro Max, mini, Plus, Ultra…),
  // repli sur l'image de la génération, puis générique de la marque.
  // Consoles et portables génériques : pas d'image (non pertinent).
  var MODEL_IMAGES = {
    'iphone 11 pro': 'iphone-11-pro', 'iphone 11 pro max': 'iphone-11-pro-max',
    'iphone 12 mini': 'iphone-12-mini', 'iphone 12 pro': 'iphone-12-pro',
    'iphone 12 pro max': 'iphone-12-pro-max',
    'iphone 13 mini': 'iphone-13-mini', 'iphone 13 pro': 'iphone-13-pro',
    'iphone 13 pro max': 'iphone-13-pro-max',
    'iphone 14 plus': 'iphone-14-plus', 'iphone 14 pro': 'iphone-14-pro',
    'iphone 14 pro max': 'iphone-14-pro-max',
    'iphone 15 plus': 'iphone-15-plus', 'iphone 15 pro': 'iphone-15-pro',
    'iphone 15 pro max': 'iphone-15-pro-max',
    'iphone 16 plus': 'iphone-16-plus', 'iphone 16 pro': 'iphone-16-pro',
    'iphone 16 pro max': 'iphone-16-pro-max', 'iphone 16e': 'iphone-16e',
    'galaxy s22 plus': 'galaxy-s22-plus', 'galaxy s22+': 'galaxy-s22-plus',
    'galaxy s22 ultra': 'galaxy-s22-ultra',
    'galaxy s23 plus': 'galaxy-s23-plus', 'galaxy s23+': 'galaxy-s23-plus',
    'galaxy s23 ultra': 'galaxy-s23-ultra',
    'galaxy s24 plus': 'galaxy-s24-plus', 'galaxy s24+': 'galaxy-s24-plus',
    'galaxy s24 ultra': 'galaxy-s24-ultra',
    'pixel 7 pro': 'pixel-7-pro', 'pixel 7a': 'pixel-7a',
    'pixel 8 pro': 'pixel-8-pro', 'pixel 8a': 'pixel-8a',
    'pixel 9 pro': 'pixel-9-pro', 'pixel 9 pro xl': 'pixel-9-pro-xl',
    'pixel 9a': 'pixel-9a'
  };

  function modelImageFor(brand, model) {
    var m = normStr(model || '').trim();
    var match;
    if (MODEL_IMAGES[m]) return 'images/modeles/' + MODEL_IMAGES[m] + '.jpg';
    if (/^iphone (11|12|13|14|15|16)/.test(m)) return 'images/modeles/iphone-' + m.match(/^iphone (\d+)/)[1] + '.jpg';
    if (/^iphone 17/.test(m)) return 'images/modeles/iphone-16.jpg';
    if (m.indexOf('ipad') === 0 || m.indexOf('galaxy tab') === 0) return 'images/modeles/ipad.jpg';
    if (m.indexOf('apple watch') === 0) return 'images/modeles/apple-watch.jpg';
    if (m.indexOf('macbook') === 0) return 'images/modeles/macbook.jpg';
    match = m.match(/^galaxy s(22|23|24)\b/);
    if (match) return 'images/modeles/galaxy-s' + match[1] + '.jpg';
    if (/^galaxy s(25|26)\b/.test(m)) return 'images/modeles/galaxy-s24.jpg';
    match = m.match(/^pixel (7|8|9)\b/);
    if (match) return 'images/modeles/pixel-' + match[1] + '.jpg';
    if (/^pixel (10|11)\b/.test(m)) return 'images/modeles/pixel-9.jpg';
    var generics = {
      'apple': 'generique-apple', 'samsung': 'generique-samsung',
      'google': 'generique-google', 'huawei': 'generique-huawei', 'lg': 'generique-lg'
    };
    if (generics[normStr(brand || '')]) return 'images/modeles/' + generics[normStr(brand)] + '.jpg';
    if (['sony', 'nintendo', 'microsoft', 'ordinateur portable', 'tous'].indexOf(normStr(brand || '')) !== -1) return null;
    return 'images/modeles/generique-telephone.jpg';
  }

  function updateModelPhoto() {
    if (!modelPhotoEl) return;
    if (!currentModel) { modelPhotoEl.hidden = true; return; }
    var brand = currentBrand;
    if (!brand) {
      var row = PRICES.find(function (r) { return normStr(r[1]) === normStr(currentModel); });
      brand = row ? row[0] : '';
    }
    var src = modelImageFor(brand, currentModel);
    if (!src) { modelPhotoEl.hidden = true; return; }
    modelPhotoImgEl.onerror = function () { modelPhotoEl.hidden = true; };
    modelPhotoImgEl.src = src;
    modelPhotoImgEl.alt = (brand ? brand + ' ' : '') + currentModel;
    modelPhotoNameEl.textContent = (brand ? brand + ' ' : '') + currentModel;
    modelPhotoEl.hidden = false;
  }

  function resetRepair() {
    repairEl.innerHTML = '';
    repairEl.appendChild(el('option', 'Choisir une réparation', ''));
    repairEl.value = '';
    repairEl.disabled = true;
    resultEl.hidden = true;
    repairListEl.hidden = true;
    repairListItemsEl.innerHTML = '';
    if (modelPhotoEl) modelPhotoEl.hidden = true;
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
    updateModelPhoto();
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
    var metaEl = document.getElementById('price-meta');
    if (metaEl) {
      metaEl.textContent = /premium|genuine/i.test(repair)
        ? 'Durée estimée : 60 min · Garantie à vie (défauts pièce et main-d’œuvre, avec facture ; exclut casse et liquide)'
        : 'Durée estimée : 60 min · Garantie 90 jours pièces et main-d’œuvre';
    }
    var bookBtn = document.getElementById('book-this');
    if (bookBtn) {
      bookBtn.href = '/rendez-vous?appareil=' + encodeURIComponent(brand + ' ' + currentModel) +
        '&reparation=' + encodeURIComponent(repair);
    }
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

// StationCell — chat d'aide.
// RÈGLE D'OR : le chat ne répond qu'à partir du catalogue PRICES et des
// infos fixes de la boutique ci-dessous. Il n'invente JAMAIS un prix : si
// le modèle ou la réparation n'est pas dans PRICES, il le dit et propose
// le diagnostic gratuit ou le 514-347-1878. Aucun appel réseau, aucune
// clé API : tout est local, comme la recherche de prix.
(function () {
  'use strict';

  var chatEl = document.getElementById('chat');
  if (!chatEl) return;
  var fabEl = document.getElementById('chat-fab');
  var panelEl = document.getElementById('chat-panel');
  var logEl = document.getElementById('chat-log');
  var formEl = document.getElementById('chat-form');
  var inputEl = document.getElementById('chat-input');
  var closeEl = document.getElementById('chat-close');

  var money = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });
  var TAX_RATE = 1.14975; // TPS 5 % + TVQ 9,975 % — prix affichés avant taxes.
  var PHONE = '514-347-1878';
  var ADDRESS = '4535 rue Wellington, Verdun, QC H4G 1W8';
  var HOURS = 'Lundi — mercredi : 10 h – 18 h. Jeudi — vendredi : 10 h – 19 h. Samedi — dimanche : 10 h – 17 h.';
  var MAP_URL = 'https://share.google/E9RodpcUHLJgaOcJP';
  var REVIEW_URL = 'https://g.page/r/CduAfbGO0hauEBM/review';

  function withTax(p) {
    return Math.round(p * TAX_RATE * 100) / 100;
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Normalisation du message du client : comme normStr, plus les
  // apostrophes deviennent des espaces (« c'est où » -> « c est ou »).
  function chatNorm(s) {
    return normStr(s).replace(/['’]/g, ' ');
  }

  // Un mot-clé est présent quand il apparaît comme mot entier
  // (le « s » final du pluriel est toléré : « horaires », « ouverts »).
  function hasWord(q, word) {
    return new RegExp('(^|[^a-z0-9])' + escapeRegExp(word) + 's?([^a-z0-9]|$)').test(q);
  }

  var MODELS = [];
  PRICES.forEach(function (r) {
    if (r[1] !== 'Tous modèles' && MODELS.indexOf(r[1]) === -1) MODELS.push(r[1]);
  });

  function brandOf(model) {
    var row = PRICES.find(function (r) { return r[1] === model; });
    return row ? row[0] : '';
  }

  function deviceLabel(m) {
    return m.brand === 'Tous' ? m.model : m.brand + ' ' + m.model;
  }

  // Le modèle nommé dans le message (le plus long gagne : « Galaxy S23
  // Ultra » avant « Galaxy S23 », « iPhone 13 Pro » avant « iPhone 13 »).
  function findModel(q) {
    var best = null;
    MODELS.forEach(function (m) {
      var re = new RegExp('(^|[^a-z0-9])' + escapeRegExp(normStr(m)) + '([^a-z0-9]|$)');
      if (re.test(q) && (!best || m.length > best.model.length)) {
        best = { brand: brandOf(m), model: m };
      }
    });
    return best;
  }

  var BRAND_WORDS = [
    { word: 'iphone', brand: 'Apple', key: 'iphone' },
    { word: 'ipad', brand: 'Apple', key: 'ipad' },
    { word: 'macbook', brand: 'Apple', key: 'macbook' },
    { word: 'apple watch', brand: 'Apple', key: 'apple watch' },
    { word: 'samsung', brand: 'Samsung', key: 'galaxy' },
    { word: 'galaxy', brand: 'Samsung', key: 'galaxy' },
    { word: 'pixel', brand: 'Google', key: 'pixel' },
    { word: 'huawei', brand: 'Huawei', key: 'huawei' },
    { word: 'honor', brand: 'Huawei', key: 'honor' },
    { word: 'nintendo', brand: 'Nintendo', key: 'switch' },
    { word: 'switch', brand: 'Nintendo', key: 'switch' },
    { word: 'playstation', brand: 'Sony', key: 'ps' },
    { word: 'ps5', brand: 'Sony', key: 'ps' },
    { word: 'ps4', brand: 'Sony', key: 'ps' },
    { word: 'xbox', brand: 'Microsoft', key: 'xbox' },
    { word: 'lg', brand: 'LG', key: '' }
  ];

  function findBrand(q) {
    for (var i = 0; i < BRAND_WORDS.length; i++) {
      if (hasWord(q, BRAND_WORDS[i].word)) return BRAND_WORDS[i];
    }
    return null;
  }

  // Groupes de réparations : mots-clés du client -> réparations du catalogue.
  // pick(repairs, q) ne choisit que parmi les réparations du modèle.
  function containsName(name) {
    var n = normStr(name);
    return function (pair) { return normStr(pair[0]).indexOf(n) !== -1; };
  }
  var REPAIR_GROUPS = [
    { id: 'vitre', label: 'Vitre', keys: ['vitre'], pick: function (rs) { return rs.filter(containsName('vitre')); } },
    { id: 'ecran', label: 'Écran', keys: ['ecran', 'screen', 'craque', 'casse', 'brise', 'fissure'], pick: function (rs) { return rs.filter(containsName('ecran')); } },
    { id: 'batterie', label: 'Batterie', keys: ['batterie', 'battery'], pick: function (rs) { return rs.filter(containsName('batterie')); } },
    { id: 'charge', label: 'Port de charge', keys: ['charge', 'chargeur', 'recharge', 'usb'], pick: function (rs) {
      var tiers = ['port de charge', 'connecteur de charge', 'connecteur'];
      for (var i = 0; i < tiers.length; i++) {
        var hit = rs.filter(containsName(tiers[i]));
        if (hit.length) return hit;
      }
      return [];
    } },
    { id: 'camera', label: 'Caméra', keys: ['camera', 'photo', 'selfie'], pick: function (rs, q) {
      if (hasWord(q, 'arriere') || hasWord(q, 'derriere')) return rs.filter(containsName('camera arriere'));
      if (hasWord(q, 'avant') || hasWord(q, 'selfie')) return rs.filter(containsName('camera avant'));
      return rs.filter(containsName('camera'));
    } },
    { id: 'haut-parleur', label: 'Haut-parleur', keys: ['haut-parleur', 'haut parleur', 'entend'], pick: function (rs) { return rs.filter(containsName('haut-parleur')); } },
    { id: 'ecouteur', label: 'Écouteur interne', keys: ['ecouteur'], pick: function (rs) { return rs.filter(containsName('ecouteur interne')); } },
    { id: 'micro', label: 'Micro', keys: ['micro'], pick: function (rs) { return rs.filter(function (p) { return normStr(p[0]) === 'micro'; }); } },
    { id: 'bouton', label: 'Bouton', keys: ['bouton'], pick: function (rs, q) {
      if (hasWord(q, 'volume')) return rs.filter(function (p) { return normStr(p[0]).indexOf('bouton') !== -1 && normStr(p[0]).indexOf('volume') !== -1; });
      if (hasWord(q, 'power') || hasWord(q, 'marche')) return rs.filter(function (p) { return normStr(p[0]).indexOf('bouton') !== -1 && normStr(p[0]).indexOf('power') !== -1; });
      if (hasWord(q, 'home')) return rs.filter(function (p) { return normStr(p[0]).indexOf('bouton') !== -1 && normStr(p[0]).indexOf('home') !== -1; });
      return rs.filter(function (p) { return normStr(p[0]).indexOf('bouton') !== -1; });
    } },
    { id: 'clavier', label: 'Clavier', keys: ['clavier'], pick: function (rs) { return rs.filter(containsName('clavier')); } },
    { id: 'hdmi', label: 'Port HDMI', keys: ['hdmi'], pick: function (rs) { return rs.filter(containsName('hdmi')); } },
    { id: 'sauvegarde', label: 'Sauvegarde / Transfert de données', keys: ['sauvegarde', 'transfert', 'donnees'], pick: function (rs) { return rs.filter(containsName('sauvegarde')); } },
    { id: 'ventilateur', label: 'Ventilateur', keys: ['ventilateur'], pick: function (rs) { return rs.filter(containsName('ventilateur')); } },
    { id: 'jack', label: 'Prise Jack', keys: ['jack'], pick: function (rs) { return rs.filter(containsName('jack')); } },
    { id: 'wifi', label: 'Wi-Fi', keys: ['wi-fi'], pick: function (rs) { return rs.filter(containsName('wi-fi')); } }
  ];

  function findRepairGroup(q) {
    for (var i = 0; i < REPAIR_GROUPS.length; i++) {
      var g = REPAIR_GROUPS[i];
      for (var j = 0; j < g.keys.length; j++) {
        if (hasWord(q, g.keys[j])) return g;
      }
    }
    return null;
  }

  // Problèmes sans réparation au catalogue : diagnostic gratuit, jamais de prix.
  function symptomKind(q) {
    if (hasWord(q, 'eau') || hasWord(q, 'mouille') || hasWord(q, 'trempe')) return 'eau';
    if (hasWord(q, 'allume') || hasWord(q, 'demarre')) return 'allume';
    return null;
  }

  function p(text) { return { t: 'p', text: text }; }

  function unknownModelReply() {
    return [p('Je ne trouve pas ce modèle dans nos prix. Le diagnostic est gratuit en magasin : passe nous voir, on évalue ton appareil sans frais. Tu peux aussi nous appeler au ' + PHONE + '.')];
  }

  function quoteBlocks(model, groupLabel, picked) {
    var blocks = [p(model.brand === 'Tous'
      ? groupLabel + ' :'
      : 'Pour ' + deviceLabel(model) + ' — ' + groupLabel + ' :')];
    picked.forEach(function (pair) {
      blocks.push({ t: 'quote', brand: model.brand, model: model.model, repair: pair[0], price: pair[1] });
    });
    var hasPremium = picked.some(function (pair) { return /premium|genuine/i.test(pair[0]); });
    blocks.push(p(hasPremium
      ? 'Prix avant taxes. Durée estimée : 60 minutes. Écran premium : garantie à vie (défauts pièce et main-d’œuvre, avec facture ; exclut casse et liquide). Diagnostic gratuit.'
      : 'Prix avant taxes. Durée estimée : 60 minutes. Garantie : 90 jours, pièces et main-d’œuvre. Diagnostic gratuit.'));
    return blocks;
  }

  function listBlocks(model, repairs) {
    var blocks = [p('Réparations pour ' + deviceLabel(model) + ' — prix avant taxes :')];
    repairs.slice(0, 12).forEach(function (pair) {
      blocks.push({ t: 'quote', brand: model.brand, model: model.model, repair: pair[0], price: pair[1] });
    });
    if (repairs.length > 12) blocks.push(p('Et plus — demande-moi une réparation précise, par exemple « écran » ou « batterie ».'));
    blocks.push(p('Durée estimée : 60 minutes. Garantie à vie sur les écrans premium, 90 jours sur les autres réparations.'));
    return blocks;
  }

  function modelsWithRepair(brand, word, group, q) {
    var out = [];
    MODELS.forEach(function (m) {
      if (brandOf(m) !== brand) return;
      if (word && normStr(m).indexOf(word) === -1) return;
      if (group.pick(listRepairs(brand, m), q).length) out.push(m);
    });
    return out;
  }

  function modelsOfBrand(brand, word) {
    var out = [];
    MODELS.forEach(function (m) {
      if (brandOf(m) !== brand) return;
      if (word && normStr(m).indexOf(word) === -1) return;
      out.push(m);
    });
    return out;
  }

  function buildReply(text) {
    var q = chatNorm(text);
    var model = findModel(q);
    var group = findRepairGroup(q);
    var brand = model ? { brand: model.brand, key: '' } : findBrand(q);
    var hasDigit = /\d/.test(q);

    // Prix masqués temporairement : aucune citation de prix, on redirige
    // vers l'appel ou le magasin (diagnostic gratuit).
    if (!PRICES_VISIBLE && (model || group)) {
      var what = model && group ? ' pour « ' + group.label + ' » (' + deviceLabel(model) + ')' : '';
      var blocks = [p('Pour le prix' + what + ', appelle-nous au ' + PHONE + ' ou passe en magasin : le diagnostic est gratuit et on te donne le prix exact sur place.')];
      if (model && group) blocks.push({ t: 'book', label: 'Prendre rendez-vous', target: 'rendez-vous' });
      return blocks;
    }

    // 1. Modèle + réparation : on cite le prix du catalogue, rien d'autre.
    if (model && group) {
      var picked = group.pick(listRepairs(model.brand, model.model), q);
      if (picked.length) return quoteBlocks(model, group.label, picked);
      return [p('Pour ' + deviceLabel(model) + ', on ne liste pas de réparation « ' + group.label + ' ». Le diagnostic est gratuit en magasin : passe nous voir, on évalue ton appareil sans frais. Tu peux aussi nous appeler au ' + PHONE + '.')];
    }
    // 1b. Sauvegarde / transfert : prix générique, valable pour tous les modèles.
    if (!model && group && group.id === 'sauvegarde') {
      return quoteBlocks({ brand: 'Tous', model: 'Tous modèles' }, group.label, [['Sauvegarde / Transfert de données', 49]]);
    }
    // 2. Problème sans réparation au catalogue : diagnostic gratuit.
    // (Avant les listes de modèles : « mon iPhone est tombé dans l'eau »
    // parle d'un dégât d'eau, pas d'un modèle à choisir.)
    var symptom = symptomKind(q);
    if (symptom === 'eau') {
      return [p('Pour les dégâts d\u2019eau, on fait un diagnostic gratuit en magasin : apporte ton appareil rapidement, on l\u2019évalue sans frais. Appelle-nous au ' + PHONE + ' si tu veux.')];
    }
    if (symptom === 'allume') {
      return [p('Pour un appareil qui ne s\u2019allume plus, on fait un diagnostic gratuit en magasin : on évalue ton appareil sans frais avant toute réparation. Tu peux aussi nous appeler au ' + PHONE + '.')];
    }
    // 3. Modèle seul : toute sa liste de réparations avec prix.
    if (model) return listBlocks(model, listRepairs(model.brand, model.model));
    // 4. Réparation + marque, sans modèle précis.
    if (group && brand) {
      if (hasDigit) return unknownModelReply();
      var withRepair = modelsWithRepair(brand.brand, brand.key, group, q);
      if (withRepair.length === 1) {
        var one = { brand: brand.brand, model: withRepair[0] };
        return quoteBlocks(one, group.label, group.pick(listRepairs(one.brand, one.model), q));
      }
      if (withRepair.length > 1) {
        return [p('Pour quel modèle ? Voici ceux qu\u2019on a pour « ' + group.label + ' » :'),
          { t: 'models', label: group.label, models: withRepair.slice(0, 8) },
          p('Ton modèle n\u2019est pas dans la liste ? Tape-le directement, par exemple « ' + group.label + ' iPhone 13 ».')];
      }
      return unknownModelReply();
    }
    // 4b. Marque seule, sans chiffre : on propose ses modèles.
    if (brand) {
      if (hasDigit) return unknownModelReply();
      var bm = modelsOfBrand(brand.brand, brand.key);
      if (bm.length) {
        return [p('Pour quel modèle ?'), { t: 'models', label: '', models: bm.slice(0, 8) },
          p('Ton modèle n\u2019est pas dans la liste ? Tape-le directement, par exemple « iPhone 13 ».')];
      }
    }
    // 5. Réparation seule : on demande l'appareil.
    if (group) return [p('Pour quel appareil ? Par exemple : iPhone 13, Galaxy S23 Ultra, Pixel 8…')];
    // 6. Infos boutique.
    if (hasWord(q, 'horaire') || hasWord(q, 'ouvert') || hasWord(q, 'ferme') || hasWord(q, 'fermez') || hasWord(q, 'fermeture') || hasWord(q, 'heure')) {
      return [p('Nos heures d\u2019ouverture : ' + HOURS)];
    }
    if (hasWord(q, 'adresse') || hasWord(q, 'situe') || hasWord(q, 'itineraire') || hasWord(q, 'ou etes') || hasWord(q, 'ou se trouve') || hasWord(q, 'c est ou')) {
      return [p('On est au ' + ADDRESS + '.'), { t: 'link', label: 'Itinéraire', href: MAP_URL }];
    }
    if (hasWord(q, 'garantie')) {
      return [p('Garantie à vie sur les écrans premium : défauts de la pièce et de la main-d’œuvre, pour le propriétaire d’origine, avec la facture. Exclut la casse, les fissures, les dégâts de liquide, la mauvaise utilisation et toute réparation faite par un tiers. Les autres réparations : garantie 90 jours, pièces et main-d’œuvre.')];
    }
    if (hasWord(q, 'diagnostic')) {
      return [p('Le diagnostic est gratuit : on évalue ton appareil en magasin, sans frais, avant toute réparation.')];
    }
    if (hasWord(q, 'appeler') || hasWord(q, 'joindre') || hasWord(q, 'numero') || hasWord(q, 'contact')) {
      return [p('Tu peux nous appeler ou nous texter au ' + PHONE + '.'), { t: 'link', label: 'Appeler', href: 'tel:+15143471878' }];
    }
    if (hasWord(q, 'rendez-vous') || hasWord(q, 'rendez vous') || hasWord(q, 'reserver') || hasWord(q, 'reservation') || hasWord(q, 'prendre rendez')) {
      return [p('Tu peux prendre rendez-vous avec le formulaire en ligne, ou nous appeler au ' + PHONE + '.'), { t: 'book', label: 'Prendre rendez-vous', target: 'rendez-vous' }];
    }
    if (hasWord(q, 'avis')) {
      return [p('On a 124 avis sur Google, note de 4,5 / 5.'), { t: 'link', label: 'Laisser un avis', href: REVIEW_URL }];
    }
    if (/^(bonjour|salut|hello|bonsoir|coucou|hey)\b/.test(q)) {
      return [p(PRICES_VISIBLE
        ? 'Bonjour ! Je peux te donner le prix d’une réparation, les horaires, l’adresse ou la garantie. Par exemple, demande-moi « écran iPhone 13 ».'
        : 'Bonjour ! Je peux t’aider pour les horaires, l’adresse, la garantie ou un rendez-vous. Pour un prix, appelle-nous au ' + PHONE + ' : le diagnostic est gratuit.')];
    }
    // 7. Hors sujet : on redirige poliment, sans inventer.
    return [p(PRICES_VISIBLE
      ? 'Je peux t’aider pour les prix de réparation, les horaires, l’adresse, la garantie et le diagnostic gratuit. Par exemple, demande-moi « écran iPhone 13 » ou « batterie Galaxy S23 Ultra ».'
      : 'Je peux t’aider pour les horaires, l’adresse, la garantie, le diagnostic gratuit et les rendez-vous. Pour un prix, appelle-nous au ' + PHONE + '.')];
  }

  function addUser(text) {
    var d = document.createElement('div');
    d.className = 'chat-msg chat-user';
    d.textContent = text;
    logEl.appendChild(d);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function prefillAndScroll(device, repair) {
    // Pas de formulaire sur cette page : on va à /rendez-vous pré-rempli.
    if (!document.getElementById('booking-form')) {
      window.location.href = '/rendez-vous?appareil=' + encodeURIComponent(device) +
        '&reparation=' + encodeURIComponent(repair);
      return;
    }
    if (typeof window.stationcellPrefillBooking === 'function') {
      window.stationcellPrefillBooking(device, repair);
    } else {
      var d = document.getElementById('bk-device');
      var r = document.getElementById('bk-repair');
      if (d) d.value = device;
      if (r) r.value = repair;
    }
    var sec = document.getElementById('rendez-vous');
    if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'start' });
    closePanel();
  }

  function quoteNode(b) {
    var row = document.createElement('div');
    row.className = 'chat-quote';
    var s = document.createElement('span');
    var strong = document.createElement('strong');
    strong.textContent = b.repair;
    s.appendChild(strong);
    s.appendChild(document.createTextNode(' — ' + money.format(b.price) + ' avant taxes (' + money.format(withTax(b.price)) + ' taxes incluses)'));
    row.appendChild(s);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-book';
    btn.textContent = 'Réserver';
    btn.addEventListener('click', function () { prefillAndScroll(deviceLabel(b), b.repair); });
    row.appendChild(btn);
    return row;
  }

  function addBot(blocks) {
    var d = document.createElement('div');
    d.className = 'chat-msg chat-bot';
    blocks.forEach(function (b) {
      if (b.t === 'p') {
        var para = document.createElement('p');
        para.textContent = b.text;
        d.appendChild(para);
      } else if (b.t === 'quote') {
        d.appendChild(quoteNode(b));
      } else if (b.t === 'models') {
        var wrap = document.createElement('div');
        wrap.className = 'chat-models';
        b.models.forEach(function (m) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip';
          btn.textContent = m;
          btn.addEventListener('click', function () {
            handleUserMessage((b.label ? b.label + ' ' : '') + m);
          });
          wrap.appendChild(btn);
        });
        d.appendChild(wrap);
      } else if (b.t === 'link') {
        var a = document.createElement('a');
        a.className = 'chat-action';
        a.href = b.href;
        a.textContent = b.label;
        if (b.href.indexOf('http') === 0) { a.target = '_blank'; a.rel = 'noopener'; }
        d.appendChild(a);
      } else if (b.t === 'book') {
        var bb = document.createElement('button');
        bb.type = 'button';
        bb.className = 'chat-action';
        bb.textContent = b.label;
        bb.addEventListener('click', function () {
          var sec = document.getElementById(b.target);
          if (sec && sec.scrollIntoView) {
            sec.scrollIntoView({ block: 'start' });
            closePanel();
          } else {
            window.location.href = '/' + b.target;
          }
        });
        d.appendChild(bb);
      }
    });
    logEl.appendChild(d);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function handleUserMessage(raw) {
    var text = String(raw).trim();
    if (!text) return;
    addUser(text);
    addBot(buildReply(text));
  }

  var welcomed = false;
  function openPanel() {
    panelEl.hidden = false;
    panelEl.style.display = '';
    fabEl.setAttribute('aria-expanded', 'true');
    if (!welcomed) {
      welcomed = true;
      addBot([p(PRICES_VISIBLE
        ? 'Bonjour ! Je peux te donner le prix d’une réparation, les horaires, l’adresse ou la garantie. Par exemple, demande-moi « écran iPhone 13 ».'
        : 'Bonjour ! Je peux t’aider pour les horaires, l’adresse, la garantie ou un rendez-vous. Pour un prix, appelle-nous au ' + PHONE + ' : le diagnostic est gratuit.')]);
    }
    inputEl.focus();
  }

  function closePanel() {
    panelEl.hidden = true;
    panelEl.style.display = 'none';
    fabEl.setAttribute('aria-expanded', 'false');
  }

  fabEl.addEventListener('click', function () {
    if (panelEl.hidden) openPanel(); else closePanel();
  });
  closeEl.addEventListener('click', closePanel);

  var chips = document.querySelectorAll('#chat-chips .chat-chip');
  // Prix masqués : le raccourci prix devient un raccourci rendez-vous.
  if (!PRICES_VISIBLE && chips.length) chips[0].textContent = 'Prendre rendez-vous';
  chips.forEach(function (c) {
    c.addEventListener('click', function () { handleUserMessage(c.textContent); });
  });

  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = inputEl.value.trim();
    if (!v) return;
    inputEl.value = '';
    handleUserMessage(v);
  });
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

  // Pré-remplir le formulaire de rendez-vous (utilisé par la recherche de
  // prix et par le chat d'aide).
  function prefillBooking(device, repair) {
    deviceEl.value = device;
    repairEl.value = repair;
  }
  window.stationcellPrefillBooking = prefillBooking;

  // Pré-remplissage depuis l'URL : /rendez-vous?appareil=...&reparation=...
  // (boutons Réserver du chat, de la page prix et des pages services).
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('appareil')) deviceEl.value = params.get('appareil');
    if (params.get('reparation')) repairEl.value = params.get('reparation');
  } catch (e) { /* URL sans paramètres : rien à pré-remplir. */ }

  // Pré-remplir depuis la recherche de prix : « Apple iPhone 13 — Écran ».
  var bookBtn = document.getElementById('book-this');
  if (bookBtn) {
    bookBtn.addEventListener('click', function () {
      var label = document.getElementById('price-label').textContent || '';
      var parts = label.split(' — ');
      if (parts.length >= 2) {
        prefillBooking(parts.slice(0, -1).join(' — '), parts[parts.length - 1]);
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

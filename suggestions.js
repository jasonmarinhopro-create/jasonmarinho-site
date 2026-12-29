/* Liste de suggestions du site (18/10/2026, Jason : « ce petit panneau noir,
   je ne peux plus le voir », propositions B + D choisies). Remplace la liste
   du navigateur (<datalist>, dessinée par Chrome en noir, impossible à styler)
   sur tout champ <input list="…"> de la page :
   - ordinateur : liste sous le champ (repère de lieu, région, « Page dédiée »,
     lettres tapées soulignées, flèches / Entrée / Échap, « Utiliser « … » ») ;
   - téléphone (≤ 640 px) : feuille plein écran avec sa propre recherche.
   Un seul fichier pour tout le site : le faire évoluer ici seulement.
   Options du champ :
     data-suggest="ville"         repères (région, « Page dédiée ») pour les villes
     data-suggest-anchor="<sel>"  boîte visuelle du champ (ex. .vs-in) pour placer la liste
     data-suggest-submit          envoie le formulaire au choix d'une ligne
     data-suggest-strict          pas de ligne « Utiliser « … » »
     data-suggest-fresh           sur téléphone, la recherche s'ouvre vide (valeur actuelle en exemple)
     data-suggest-found="…" / data-suggest-none="…"   titres de la liste (trouvé / rien trouvé)
     <option data-sub="…">        deuxième ligne propre à l'option (remplace la région et « Page dédiée »)
   Liste venue d'un serveur (page Bon achat ou pas, 30/12/2026) :
     input._jmsRemote = function (texte) { return Promise<[{ value, sub, … }]> }
     input._jmsCache = { '': [les lignes proposées avant de taper] }
     la ligne choisie est posée dans input._jmsItem avant les événements.
   La valeur choisie déclenche les événements input et change du champ.
   Même composant dans l'app : jason-app/components/ui/SuggestInput.tsx. */
(function () {
  if (window.__jmSuggest) return;
  window.__jmSuggest = true;

  /* Régions des villes qui ont leurs pages : réécrit par scripts/inject-villes-voisines.mjs */
  var REGIONS = /*REGIONS:START*/{"agde":"Occitanie","agen":"Nouvelle-Aquitaine","aix-en-provence":"Provence-Alpes-Côte d'Azur","aix-les-bains":"Auvergne-Rhône-Alpes","ajaccio":"Corse","albi":"Occitanie","alpe-d-huez":"Auvergne-Rhône-Alpes","amboise":"Centre-Val de Loire","amiens":"Hauts-de-France","angers":"Pays de la Loire","anglet":"Nouvelle-Aquitaine","angouleme":"Nouvelle-Aquitaine","annecy":"Auvergne-Rhône-Alpes","antibes":"Provence-Alpes-Côte d'Azur","apt":"Provence-Alpes-Côte d'Azur","arcachon":"Nouvelle-Aquitaine","ares":"Nouvelle-Aquitaine","arles":"Provence-Alpes-Côte d'Azur","arras":"Hauts-de-France","auxerre":"Bourgogne-Franche-Comté","avignon":"Provence-Alpes-Côte d'Azur","ax-les-thermes":"Occitanie","bagneres-de-luchon":"Occitanie","bandol":"Provence-Alpes-Côte d'Azur","bastia":"Corse","bayeux":"Normandie","bayonne":"Nouvelle-Aquitaine","beaune":"Bourgogne-Franche-Comté","beausoleil":"Provence-Alpes-Côte d'Azur","beauvais":"Hauts-de-France","belfort":"Bourgogne-Franche-Comté","bergerac":"Nouvelle-Aquitaine","besancon":"Bourgogne-Franche-Comté","biarritz":"Nouvelle-Aquitaine","biscarrosse":"Nouvelle-Aquitaine","blois":"Centre-Val de Loire","bonifacio":"Corse","bordeaux":"Nouvelle-Aquitaine","bormes-les-mimosas":"Provence-Alpes-Côte d'Azur","boulogne-billancourt":"Île-de-France","boulogne-sur-mer":"Hauts-de-France","bourg-saint-maurice":"Auvergne-Rhône-Alpes","bourges":"Centre-Val de Loire","brest":"Bretagne","briancon":"Provence-Alpes-Côte d'Azur","brive-la-gaillarde":"Nouvelle-Aquitaine","caen":"Normandie","cagnes-sur-mer":"Provence-Alpes-Côte d'Azur","cahors":"Occitanie","calais":"Hauts-de-France","calvi":"Corse","cancale":"Bretagne","canet-en-roussillon":"Occitanie","cannes":"Provence-Alpes-Côte d'Azur","capbreton":"Nouvelle-Aquitaine","carcassonne":"Occitanie","cassis":"Provence-Alpes-Côte d'Azur","castres":"Occitanie","cauterets":"Occitanie","cavalaire-sur-mer":"Provence-Alpes-Côte d'Azur","chalon-sur-saone":"Bourgogne-Franche-Comté","chalons-en-champagne":"Grand Est","chambery":"Auvergne-Rhône-Alpes","chamonix":"Auvergne-Rhône-Alpes","charleville-mezieres":"Grand Est","chatel":"Auvergne-Rhône-Alpes","chatellerault":"Nouvelle-Aquitaine","cherbourg":"Normandie","chessy":"Île-de-France","cholet":"Pays de la Loire","clermont-ferrand":"Auvergne-Rhône-Alpes","colmar":"Grand Est","colomiers":"Occitanie","compiegne":"Hauts-de-France","concarneau":"Bretagne","corte":"Corse","courbevoie":"Île-de-France","courchevel":"Auvergne-Rhône-Alpes","dax":"Nouvelle-Aquitaine","deauville":"Normandie","dieppe":"Normandie","dijon":"Bourgogne-Franche-Comté","dinan":"Bretagne","dinard":"Bretagne","dole":"Bourgogne-Franche-Comté","dunkerque":"Hauts-de-France","epernay":"Grand Est","epinal":"Grand Est","etretat":"Normandie","evian-les-bains":"Auvergne-Rhône-Alpes","fecamp":"Normandie","font-romeu":"Occitanie","fontainebleau":"Île-de-France","frejus":"Provence-Alpes-Côte d'Azur","gerardmer":"Grand Est","gordes":"Provence-Alpes-Côte d'Azur","grenoble":"Auvergne-Rhône-Alpes","grimaud":"Provence-Alpes-Côte d'Azur","honfleur":"Normandie","hyeres":"Provence-Alpes-Côte d'Azur","ile-rousse":"Corse","l-ile-d-yeu":"Pays de la Loire","la-baule":"Pays de la Loire","la-ciotat":"Provence-Alpes-Côte d'Azur","la-clusaz":"Auvergne-Rhône-Alpes","la-croix-valmer":"Provence-Alpes-Côte d'Azur","la-grande-motte":"Occitanie","la-plagne":"Auvergne-Rhône-Alpes","la-rochelle":"Nouvelle-Aquitaine","la-seyne-sur-mer":"Provence-Alpes-Côte d'Azur","la-teste-de-buch":"Nouvelle-Aquitaine","la-tranche-sur-mer":"Pays de la Loire","lacanau":"Nouvelle-Aquitaine","laruns":"Nouvelle-Aquitaine","le-barcares":"Occitanie","le-grau-du-roi":"Occitanie","le-havre":"Normandie","le-lavandou":"Provence-Alpes-Côte d'Azur","le-mans":"Pays de la Loire","le-touquet":"Hauts-de-France","lege-cap-ferret":"Nouvelle-Aquitaine","lens":"Hauts-de-France","les-contamines-montjoie":"Auvergne-Rhône-Alpes","les-deux-alpes":"Auvergne-Rhône-Alpes","les-gets":"Auvergne-Rhône-Alpes","les-sables-d-olonne":"Pays de la Loire","levallois-perret":"Île-de-France","lille":"Hauts-de-France","lorgues":"Provence-Alpes-Côte d'Azur","lyon":"Auvergne-Rhône-Alpes","macon":"Bourgogne-Franche-Comté","mandelieu-la-napoule":"Provence-Alpes-Côte d'Azur","marseille":"Provence-Alpes-Côte d'Azur","martigues":"Provence-Alpes-Côte d'Azur","meaux":"Île-de-France","megeve":"Auvergne-Rhône-Alpes","menton":"Provence-Alpes-Côte d'Azur","metz":"Grand Est","mimizan":"Nouvelle-Aquitaine","modane":"Auvergne-Rhône-Alpes","montelimar":"Auvergne-Rhône-Alpes","montpellier":"Occitanie","montreuil":"Île-de-France","morzine":"Auvergne-Rhône-Alpes","mougins":"Provence-Alpes-Côte d'Azur","mulhouse":"Grand Est","nancy":"Grand Est","nantes":"Pays de la Loire","narbonne":"Occitanie","nevers":"Bourgogne-Franche-Comté","nice":"Provence-Alpes-Côte d'Azur","nimes":"Occitanie","niort":"Nouvelle-Aquitaine","orange":"Provence-Alpes-Côte d'Azur","orleans":"Centre-Val de Loire","paris":"Île-de-France","pau":"Nouvelle-Aquitaine","perigueux":"Nouvelle-Aquitaine","perpignan":"Occitanie","poitiers":"Nouvelle-Aquitaine","porto-vecchio":"Corse","propriano":"Corse","quebec":"Canada","quimper":"Bretagne","reims":"Grand Est","rennes":"Bretagne","roanne":"Auvergne-Rhône-Alpes","roquebrune-cap-martin":"Provence-Alpes-Côte d'Azur","roquebrune-sur-argens":"Provence-Alpes-Côte d'Azur","rouen":"Normandie","royan":"Nouvelle-Aquitaine","rueil-malmaison":"Île-de-France","saint-brieuc":"Bretagne","saint-cyr-sur-mer":"Provence-Alpes-Côte d'Azur","saint-denis":"Île-de-France","saint-etienne":"Auvergne-Rhône-Alpes","saint-florent":"Corse","saint-germain-en-laye":"Île-de-France","saint-gervais-les-bains":"Auvergne-Rhône-Alpes","saint-gilles-croix-de-vie":"Pays de la Loire","saint-laurent-du-var":"Provence-Alpes-Côte d'Azur","saint-malo":"Bretagne","saint-nazaire":"Pays de la Loire","saint-paul-de-vence":"Provence-Alpes-Côte d'Azur","saint-quay-portrieux":"Bretagne","saint-quentin":"Hauts-de-France","saint-raphael":"Provence-Alpes-Côte d'Azur","saint-remy-de-provence":"Provence-Alpes-Côte d'Azur","saint-tropez":"Provence-Alpes-Côte d'Azur","sainte-maxime":"Provence-Alpes-Côte d'Azur","saintes":"Nouvelle-Aquitaine","sallanches":"Auvergne-Rhône-Alpes","sanary-sur-mer":"Provence-Alpes-Côte d'Azur","sarlat":"Nouvelle-Aquitaine","serris":"Île-de-France","sete":"Occitanie","six-fours-les-plages":"Provence-Alpes-Côte d'Azur","strasbourg":"Grand Est","tarbes":"Occitanie","thonon-les-bains":"Auvergne-Rhône-Alpes","tignes":"Auvergne-Rhône-Alpes","toulon":"Provence-Alpes-Côte d'Azur","toulouse":"Occitanie","tours":"Centre-Val de Loire","trouville-sur-mer":"Normandie","troyes":"Grand Est","uzes":"Occitanie","val-d-isere":"Auvergne-Rhône-Alpes","valence-drome":"Auvergne-Rhône-Alpes","valenciennes":"Hauts-de-France","vannes":"Bretagne","vars":"Provence-Alpes-Côte d'Azur","versailles":"Île-de-France","vichy":"Auvergne-Rhône-Alpes","villefranche-sur-mer":"Provence-Alpes-Côte d'Azur","villeneuve-loubet":"Provence-Alpes-Côte d'Azur","villeurbanne":"Auvergne-Rhône-Alpes","vincennes":"Île-de-France","zonza":"Corse"}/*REGIONS:END*/;
  var POPULAR = ['paris', 'lyon', 'bordeaux', 'nice', 'annecy', 'biarritz', 'marseille', 'saint-malo'];
  var MAX = 8;

  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var slug = function (s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var isPhone = function () { return window.matchMedia('(max-width: 640px)').matches; };
  var uid = 0;

  var PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  var PLUS = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var LOUPE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

  var css = '' +
    '.jms-pop{position:fixed;z-index:9990;padding:8px;background:#fff;border:1px solid #E7E2D6;border-radius:16px;box-shadow:0 18px 44px rgba(0,40,30,.15),0 2px 6px rgba(0,40,30,.06);font-family:Outfit,Outfit Fallback,system-ui,sans-serif;color:#0F1A0D;max-height:340px;overflow:auto;overscroll-behavior:contain;box-sizing:border-box}' +
    '.jms-h{padding:6px 10px 8px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#6B7568}' +
    '.jms-o{display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 10px;border-radius:11px;cursor:pointer;text-align:left}' +
    '.jms-o.on{background:#F4F1E9}' +
    '.jms-pin{width:34px;height:34px;border-radius:10px;background:#EEF4F1;color:#004C3F;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '.jms-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}' +
    '.jms-n{font-size:15px;font-weight:600;color:#22311F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.jms-n u{color:#004C3F;text-decoration:underline;text-decoration-color:#FFD56B;text-decoration-thickness:3px;text-underline-offset:3px}' +
    '.jms-r{font-size:12.5px;color:#6B7568}' +
    '.jms-b{font-size:11.5px;font-weight:600;color:#004C3F;background:#EEF4F1;border-radius:999px;padding:3px 9px;white-space:nowrap}' +
    '.jms-free{display:flex;align-items:center;gap:12px;min-height:48px;margin-top:4px;padding:6px 10px;border-top:1px dashed #E1DCD0;border-radius:0 0 11px 11px;cursor:pointer;font-size:14.5px;color:#22311F}' +
    '.jms-free.on{background:#F4F1E9}' +
    '.jms-free .jms-pin{background:transparent;border:1.5px dashed #C9C2B2;color:#5E6B5B}' +
    '.jms-empty{padding:10px 12px;font-size:14px;color:#5E6B5B}' +
    '.jms-plain .jms-o{min-height:40px}' +
    '.jms-veil{position:fixed;inset:0;z-index:9990;background:rgba(15,26,13,.35);animation:jms-f .18s ease}' +
    '.jms-sheet{position:fixed;left:0;right:0;bottom:0;top:28px;z-index:9991;background:#fff;border-radius:22px 22px 0 0;box-shadow:0 -10px 40px rgba(0,40,30,.18);display:flex;flex-direction:column;font-family:Outfit,Outfit Fallback,system-ui,sans-serif;color:#0F1A0D;animation:jms-u .24s cubic-bezier(.2,.8,.2,1)}' +
    '.jms-grab{display:flex;justify-content:center;padding-top:10px}.jms-grab span{width:40px;height:5px;border-radius:3px;background:#DDD7CA}' +
    '.jms-top{display:flex;align-items:center;gap:10px;padding:14px 16px 12px;border-bottom:1px solid #EFEBE2}' +
    '.jms-box{flex:1;display:flex;align-items:center;gap:10px;height:48px;padding:0 14px;border-radius:12px;background:#F4F1E9;color:#5E6B5B}' +
    '.jms-box input{flex:1;min-width:0;border:none;background:transparent;font:400 16px Outfit,Outfit Fallback,system-ui,sans-serif;color:#0F1A0D;padding:0;outline:none}' +
    '.jms-cancel{height:44px;padding:0 6px;border:none;background:transparent;font:600 15px Outfit,Outfit Fallback,system-ui,sans-serif;color:#004C3F;cursor:pointer}' +
    '.jms-list{flex:1;overflow:auto;padding:8px 8px 32px;overscroll-behavior:contain}' +
    '.jms-sheet .jms-o{min-height:58px;border-radius:0;border-bottom:1px solid #F2EFE8}' +
    '.jms-sheet .jms-pin{border-radius:50%;width:36px;height:36px}' +
    '.jms-sheet .jms-n{font-size:16px}.jms-sheet .jms-n u{text-decoration:none}' +
    '.jms-sheet .jms-free{min-height:54px;margin-top:10px;border:1.5px dashed #C9C2B2;border-radius:12px;justify-content:center}' +
    '.jms-sheet .jms-free .jms-pin{display:none}' +
    'html.jms-lock,html.jms-lock body{overflow:hidden}' +
    '@keyframes jms-u{from{transform:translateY(100%)}to{transform:none}}@keyframes jms-f{from{opacity:0}to{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.jms-sheet,.jms-veil{animation:none}}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  function readOptions(input) {
    var dl = input._jmsList ? document.getElementById(input._jmsList) : null;
    if (!dl) return [];
    return Array.prototype.map.call(dl.querySelectorAll('option'), function (o) {
      return { value: o.value, label: o.value, sub: o.getAttribute('data-sub') || '' };
    }).filter(function (o) { return o.value; });
  }

  // Liste demandée au serveur : ce qui est déjà lu s'affiche tout de suite, le reste arrive ensuite
  function searchRemote(input, q) {
    var nq = norm(q.trim()), cache = input._jmsCache || (input._jmsCache = {});
    if (nq.length < 2 || (input._jmsItem && q === input.value && q === input._jmsItem.value)) nq = '';
    clearTimeout(input._jmsT);
    var list = cache[nq], wait = !Array.isArray(list);
    if (wait && list !== 'ko') input._jmsT = setTimeout(function () {
      input._jmsRemote(q.trim()).then(function (l) { cache[nq] = l; }, function () { cache[nq] = 'ko'; setTimeout(function () { delete cache[nq]; }, 1500); })
        .then(function () { if (input._jmsRender) input._jmsRender(); });
    }, 140);
    if (wait) list = list === 'ko' ? [] : (input._jmsLast || []).filter(function (o) { return norm(o.value).indexOf(nq) >= 0; });
    else input._jmsLast = list;
    return {
      items: list, free: null, nq: nq, city: true,
      heading: !nq ? 'Les plus demandées' : cache[nq] === 'ko' ? 'Pas de réponse, réessaie' : wait ? 'Recherche…' : list.length ? (input.dataset.suggestFound || 'Communes trouvées') : (input.dataset.suggestNone || 'Aucune commune trouvée')
    };
  }

  function search(input, q) {
    if (input._jmsRemote) return searchRemote(input, q);
    var all = readOptions(input), nq = norm(q.trim()), city = input.dataset.suggest === 'ville';
    // Champ « fresh » qui affiche déjà un choix : on propose la liste entière, pas ce seul choix
    if (input.hasAttribute('data-suggest-fresh') && nq && q === input.value && all.some(function (o) { return norm(o.value) === nq; })) nq = '';
    var list;
    if (!nq) {
      list = city ? POPULAR.map(function (s) { return all.filter(function (o) { return slug(o.value) === s; })[0]; }).filter(Boolean) : all.slice();
      if (!list.length) list = all.slice();
    } else {
      list = all.filter(function (o) { return norm(o.value).indexOf(nq) >= 0; });
      list.sort(function (a, b) { return (norm(a.value).indexOf(nq) === 0 ? 0 : 1) - (norm(b.value).indexOf(nq) === 0 ? 0 : 1) || a.value.localeCompare(b.value, 'fr'); });
    }
    var exact = all.some(function (o) { return norm(o.value) === nq; });
    return {
      items: list.slice(0, isPhone() ? 30 : MAX),
      heading: !nq ? (city ? 'Les plus demandées' : 'Suggestions') : (list.length ? (input.dataset.suggestFound || (city ? 'Villes avec une page sur le site' : 'Suggestions')) : (input.dataset.suggestNone || (city ? 'Pas encore de page pour cette ville' : ''))),
      free: nq && !exact && !input.hasAttribute('data-suggest-strict') ? q.trim() : null,
      nq: nq, city: city
    };
  }

  function rowHtml(o, i, r, active, id) {
    var k = r.nq ? norm(o.value).indexOf(r.nq) : -1;
    var name = k >= 0 ? esc(o.value.slice(0, k)) + '<u>' + esc(o.value.slice(k, k + r.nq.length)) + '</u>' + esc(o.value.slice(k + r.nq.length)) : esc(o.value);
    var reg = o.sub || (r.city ? REGIONS[slug(o.value)] : null);
    return '<div class="jms-o' + (i === active ? ' on' : '') + '" role="option" id="' + id + '-' + i + '" aria-selected="' + (i === active) + '" data-i="' + i + '">' +
      (r.city ? '<span class="jms-pin">' + PIN + '</span>' : '') +
      '<span class="jms-t"><span class="jms-n">' + name + '</span>' + (reg ? '<span class="jms-r">' + esc(reg) + '</span>' : '') + '</span>' +
      (reg && !o.sub ? '<span class="jms-b">Page dédiée</span>' : '') + '</div>';
  }

  function listHtml(r, active, id) {
    var h = r.heading ? '<div class="jms-h">' + r.heading + '</div>' : '';
    var rows = r.items.map(function (o, i) { return rowHtml(o, i, r, active, id); }).join('');
    if (r.free !== null) {
      var i = r.items.length;
      rows += '<div class="jms-free' + (i === active ? ' on' : '') + '" role="option" id="' + id + '-' + i + '" aria-selected="' + (i === active) + '" data-i="' + i + '"><span class="jms-pin">' + PLUS + '</span><span>Utiliser « <strong>' + esc(r.free) + '</strong> »</span></div>';
    }
    if (!rows) rows = '<div class="jms-empty">Aucune suggestion</div>';
    return h + rows;
  }

  function choose(input, value, item) {
    input._jmsItem = item || null;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    if (input.hasAttribute('data-suggest-submit') && input.form) {
      if (input.form.requestSubmit) input.form.requestSubmit(); else input.form.submit();
    }
  }

  /* ── Ordinateur : liste sous le champ ── */
  function attachDesktop(input) {
    var id = 'jms' + (++uid), pop = null, r = null, active = -1;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id);
    var anchor = function () { return (input.dataset.suggestAnchor && input.closest(input.dataset.suggestAnchor)) || input; };
    function place() {
      if (!pop) return;
      var b = anchor().getBoundingClientRect(), below = window.innerHeight - b.bottom;
      var w = Math.min(Math.max(b.width, input.dataset.suggest === 'ville' ? 360 : 240), window.innerWidth - 16);
      pop.style.width = w + 'px';
      pop.style.left = Math.max(8, Math.min(b.left, window.innerWidth - w - 8)) + 'px';
      if (below < 240 && b.top > below) { pop.style.top = ''; pop.style.bottom = (window.innerHeight - b.top + 8) + 'px'; pop.style.maxHeight = Math.min(340, b.top - 16) + 'px'; }
      else { pop.style.bottom = ''; pop.style.top = (b.bottom + 8) + 'px'; pop.style.maxHeight = Math.min(340, below - 16) + 'px'; }
    }
    function render() {
      r = search(input, input.value);
      var count = r.items.length + (r.free !== null ? 1 : 0);
      if (!count && !r.heading) { close(); return; }
      if (active >= count) active = count - 1;
      if (!pop) {
        pop = document.createElement('div');
        pop.className = 'jms-pop' + (input.dataset.suggest === 'ville' ? '' : ' jms-plain');
        pop.id = id;
        pop.setAttribute('role', 'listbox');
        pop.addEventListener('mousedown', function (e) {
          e.preventDefault();
          var row = e.target.closest('[data-i]'); if (row) pick(Number(row.getAttribute('data-i')));
        });
        pop.addEventListener('mousemove', function (e) {
          var row = e.target.closest('[data-i]'); if (!row) return;
          var i = Number(row.getAttribute('data-i')); if (i !== active) { active = i; paintActive(); }
        });
        document.body.appendChild(pop);
        window.addEventListener('scroll', place, true);
        window.addEventListener('resize', place);
      }
      pop.innerHTML = listHtml(r, active, id);
      input.setAttribute('aria-expanded', 'true');
      place();
      paintActive();
    }
    function paintActive() {
      if (!pop) return;
      pop.querySelectorAll('[data-i]').forEach(function (el) {
        var on = Number(el.getAttribute('data-i')) === active;
        el.classList.toggle('on', on); el.setAttribute('aria-selected', String(on));
        if (on) el.scrollIntoView({ block: 'nearest' });
      });
      if (active >= 0) input.setAttribute('aria-activedescendant', id + '-' + active); else input.removeAttribute('aria-activedescendant');
    }
    function close() {
      if (pop) { pop.remove(); pop = null; window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); }
      active = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function pick(i) {
      if (!r) return;
      var v = i < r.items.length ? r.items[i].value : r.free;
      var item = r.items[i];
      close();
      if (v != null) choose(input, v, item);
    }
    input.addEventListener('focus', function () {
      input._jmsRender = function () { if (document.activeElement === input && !isPhone()) render(); };
      if (!isPhone()) { active = -1; render(); }
    });
    input.addEventListener('input', function (e) { if (isPhone() || !e.isTrusted) return; active = input.value.trim() ? 0 : -1; render(); });
    input.addEventListener('blur', function () { setTimeout(close, 120); });
    input.addEventListener('keydown', function (e) {
      if (isPhone()) return;
      var count = r ? r.items.length + (r.free !== null ? 1 : 0) : 0;
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!pop) { render(); } active = Math.min(active + 1, count - 1); paintActive(); }
      else if (e.key === 'ArrowUp') { if (!pop) return; e.preventDefault(); active = Math.max(active - 1, 0); paintActive(); }
      else if (e.key === 'Enter' && pop && active >= 0) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape' && pop) { e.preventDefault(); close(); }
      else if (e.key === 'Tab') close();
    });
    return close;
  }

  /* ── Téléphone : feuille plein écran ── */
  function openSheet(input) {
    var id = 'jms' + (++uid), veil = document.createElement('div'), sheet = document.createElement('div');
    veil.className = 'jms-veil';
    sheet.className = 'jms-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    var label = (input.labels && input.labels[0] && input.labels[0].textContent.trim()) || input.getAttribute('aria-label') || 'Choisir';
    sheet.setAttribute('aria-label', label);
    sheet.innerHTML = '<div class="jms-grab"><span></span></div><div class="jms-top"><label class="jms-box">' + LOUPE +
      '<input type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="' + esc(label) + '" placeholder="' + esc((input.hasAttribute('data-suggest-fresh') && input.value) || input.getAttribute('placeholder') || 'Rechercher') + '"></label>' +
      '<button type="button" class="jms-cancel">Annuler</button></div><div class="jms-list" role="listbox" id="' + id + '"></div>';
    document.body.appendChild(veil);
    document.body.appendChild(sheet);
    // iPhone : le clavier ne réduit pas l'écran « fixe », il fait glisser la partie visible.
    // La feuille suit donc la partie réellement visible (visualViewport), et la page derrière
    // est figée à sa place (sinon Safari la fait défiler et on voit le formulaire sous la feuille).
    var y = window.scrollY, bs = document.body.style, prevBody = bs.cssText, vv = window.visualViewport;
    bs.position = 'fixed'; bs.top = -y + 'px'; bs.left = '0'; bs.right = '0'; bs.width = '100%';
    document.documentElement.classList.add('jms-lock');
    function fit() {
      if (!vv) return;
      var top = vv.offsetTop, h = vv.height;
      veil.style.cssText = 'top:' + top + 'px;height:' + h + 'px;bottom:auto';
      sheet.style.cssText = 'top:' + (top + 28) + 'px;height:' + (h - 28) + 'px;bottom:auto';
    }
    fit();
    if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    var field = sheet.querySelector('input'), list = sheet.querySelector('.jms-list'), r = null;
    field.value = input.hasAttribute('data-suggest-fresh') ? '' : input.value;
    function render() { r = search(input, field.value); list.innerHTML = listHtml(r, -1, id); }
    input._jmsRender = function () { if (sheet.isConnected) render(); };
    function shut() {
      if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); }
      veil.remove(); sheet.remove(); document.documentElement.classList.remove('jms-lock');
      bs.cssText = prevBody; window.scrollTo(0, y);
    }
    function pick(v, item) { shut(); if (v != null) choose(input, v, item); }
    field.addEventListener('input', render);
    field.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && input._jmsRemote) { e.preventDefault(); if (r && r.nq && r.items[0]) pick(r.items[0].value, r.items[0]); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(r && r.items[0] && norm(r.items[0].value) === norm(field.value.trim()) ? r.items[0].value : (field.value.trim() || null)); }
      else if (e.key === 'Escape') shut();
    });
    list.addEventListener('click', function (e) {
      var row = e.target.closest('[data-i]'); if (!row || !r) return;
      var i = Number(row.getAttribute('data-i'));
      pick(i < r.items.length ? r.items[i].value : r.free, r.items[i]);
    });
    sheet.querySelector('.jms-cancel').addEventListener('click', shut);
    // Le « clic » du toucher qui a ouvert la feuille arrive après : pas de fermeture tout de suite
    var openedAt = Date.now();
    veil.addEventListener('click', function () { if (Date.now() - openedAt > 450) shut(); });
    render();
    setTimeout(function () { field.focus(); }, 30);
  }

  function enhance(input) {
    if (input._jms) return;
    var listId = input.getAttribute('list');
    if (!listId) return;
    input._jms = true;
    input._jmsList = listId;
    input.removeAttribute('list');
    input.setAttribute('autocomplete', 'off');
    attachDesktop(input);
    // Téléphone : le champ ouvre la feuille (sans clavier sur la page derrière)
    input.addEventListener('focus', function () {
      if (!isPhone() || document.querySelector('.jms-sheet')) return;
      input.blur();
      openSheet(input);
    });
  }

  function scan(root) { (root || document).querySelectorAll('input[list]').forEach(enhance); }
  window.jmSuggest = { enhance: enhance, scan: scan };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(); });
  else scan();
})();

(function () {
  'use strict';
  // Certaines pages incluent nav.js deux fois : sans ce garde, deux menus
  // sont injectés et chaque visite est comptée deux fois.
  if (window.__jmNavLoaded) return;
  window.__jmNavLoaded = true;

  /* ── Phosphor Icons : assure que les deux subsets (regular + bold) sont chargés ─
   * Si une page n'inclut qu'un seul subset, on ajoute le ou les manquants
   * pour éviter les icônes cassées (cas du footer qui mélange ph et ph-bold). */
  // URL écrites en entier : scripts/build-phosphor-subset.mjs y réécrit le
  // ?v= (hash du contenu) à chaque build.
  [['phosphor-bold-subset','/fonts/phosphor-bold-subset.css?v=2320dd690e'],
   ['phosphor-regular-subset','/fonts/phosphor-regular-subset.css?v=2246c1000e']].forEach(function(s){
    if (!document.querySelector('link[href*="'+s[0]+'"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.type = 'text/css';
      l.href = s[1];
      document.head.appendChild(l);
    }
  });

  /* ── Speculation Rules (Chrome 121+ / Edge 121+, ignoré ailleurs) ──
   * Prefetch automatique des pages internes au hover (eagerness moderate)
   * → quand l'utilisateur survole un lien, la page suivante est déjà chargée
   * → clic = navigation perçue comme instantanée
   * Coût zéro sur Firefox/Safari (script simplement ignoré). */
  if (!document.querySelector('script[type="speculationrules"]') && 'HTMLScriptElement' in window) {
    try {
      var sr = document.createElement('script');
      sr.type = 'speculationrules';
      sr.textContent = JSON.stringify({
        prefetch: [{
          source: 'document',
          where: {
            and: [
              { href_matches: '/*' },
              { not: { href_matches: '/api/*' } },
              { not: { href_matches: '/sign/*' } },
              { not: { selector_matches: 'a[rel~="external"]' } },
              { not: { selector_matches: 'a[target="_blank"]' } }
            ]
          },
          eagerness: 'moderate'
        }]
      });
      document.head.appendChild(sr);
    } catch (e) { /* navigateur ne supporte pas, fail silently */ }
  }

  /* ── CSS ── */
  if (!document.getElementById('nav-styles')) {
    var style = document.createElement('style');
    style.id = 'nav-styles';
    style.textContent = [
      ':root{--g:#004C3F;--gd:#003329;--gm:#005A4A;--ol:#556B2F;--y:#FFD56B;--yw:#FFF8E1;--cr:#F7F5F0;--w:#FDFCF9;--td:#0F1A0D;--tm:#3D5038;--tl:#5A6B57;--bd:rgba(0,76,63,.09)}',
      '*,*::before,*::after{box-sizing:border-box}',

      /* Nav */
      '@keyframes navIn{from{opacity:0}to{opacity:1}}',
      /* Barre flottante qui s'adapte au fond (07/11/2026, Jason, maquette « Nouveau menu ») :
         verte sur un fond clair, blanche sur un fond vert ou une photo (classe nv-light posée par
         le script plus bas). Finit à 64 px du haut comme l'ancienne barre : rien ne bouge dans les pages. */
      'nav#nav{height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 clamp(14px,2vw,22px);position:fixed;top:8px;left:0;right:0;margin:0 auto;width:calc(100% - 2 * clamp(8px,2.5vw,32px));max-width:1440px;z-index:200;animation:navIn .25s ease both;background:var(--gd);border:1px solid rgba(255,213,107,.1);border-radius:18px;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:0 10px 30px rgba(0,0,0,.18);transition:background .3s,border-color .3s,box-shadow .3s}',
      'nav#nav.sc{box-shadow:0 12px 34px rgba(0,0,0,.28)}',
      /* Liens du menu jamais soulignés par le style d'une page (22/12/2026, Jason : sur les pages
         partenaires et comparatifs, la règle « li a:not([class]) » soulignait tout le menu Ressources).
         L'id l'emporte sur les règles des pages ; le soulignement voulu au survol des articles suit. */
      'nav#nav a,#mob a{text-decoration:none}',
      /* Ouverture de page (10/11/2026, Jason : « un zoom pas très beau sur le menu à l'ouverture ») :
         la barre reste invisible et sans transition tant que sa couleur (verte ou blanche) n'est pas
         choisie ; elle apparaît ensuite une seule fois, déjà dans la bonne couleur. */
      'nav#nav.n-boot{opacity:0!important;animation:none!important}',
      'nav#nav.n-boot,nav#nav.n-boot *{transition:none!important}',
      /* Bande verte de secours des pages (body::before fixe, 64 px, pleine largeur, posée avant le
         chargement du menu) : cachée sous l'ancienne barre, elle dépassait autour de la barre
         flottante (07/11/2026, Jason : « un fond bizarre qui suit partout le menu »). */
      'html body::before{display:none!important}',
      'nav#nav.nv-light{background:#fff;border-color:#E3EAE6;box-shadow:0 12px 34px rgba(0,0,0,.2)}',
      'nav#nav.nv-light .n-sig-w{display:none}',
      'nav#nav.nv-light .n-sig-g{display:block}',
      'nav#nav.nv-light .n-link,nav#nav.nv-light .n-btn{color:#2A3A27}',
      'nav#nav.nv-light .n-link:hover,nav#nav.nv-light .n-link.active,nav#nav.nv-light .n-btn:hover,nav#nav.nv-light .n-drop:hover .n-btn,nav#nav.nv-light .n-drop.open .n-btn{color:var(--g);background:#EEF4F1}',
      'nav#nav.nv-light .nb-o{color:#0F1A0D;border-color:#DCE5E0}',
      'nav#nav.nv-light .nb-o:hover{border-color:#9DB8AC;color:var(--g)}',
      'nav#nav.nv-light .nb-c{background:var(--g);color:#fff}',
      'nav#nav.nv-light .nb-c i{color:var(--y)}',
      'nav#nav.nv-light .nb-c:hover{background:var(--gd)}',
      'nav#nav.nv-light .hbg span{background:#0F1A0D}',

      /* Logo */
      /* Logo JM seul (07/12/2026, Jason : « enlève JASON MARINHO, garde l'icône ») :
         blanche sur le vert ou une photo, verte sur fond clair (nv-light). */
      '.n-logo{display:flex;align-items:center;text-decoration:none;flex-shrink:0}',
      '.n-sig{display:block;width:auto;height:32px}',
      '.n-sig-g{display:none}',

      /* Desktop links */
      '.n-links{display:flex;flex-direction:row;align-items:center;gap:4px;list-style:none;margin:0;padding:0}',
      '.n-link{color:rgba(255,255,255,.55);text-decoration:none;font-size:14px;font-family:\'Outfit\',\'Outfit Fallback\',sans-serif;font-weight:500;padding:6px 12px;border-radius:7px;transition:color .2s,background .2s;white-space:nowrap}',
      '.n-link:hover,.n-link.active{color:#fff}',
      '.n-btn{background:none;border:none;color:rgba(255,255,255,.55);font:500 14px/1 \'Outfit\',\'Outfit Fallback\',sans-serif;cursor:pointer;display:flex;align-items:center;gap:5px;padding:6px 12px;border-radius:7px;transition:color .2s;white-space:nowrap}',
      '.n-btn:hover,.n-drop:hover .n-btn{color:#fff}',
      '.n-caret{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s;flex-shrink:0}',
      '.n-drop:hover .n-caret,.n-drop.open .n-caret{transform:rotate(180deg)}',

      /* Mega menu */
      '.n-drop{position:relative}',
      '.n-drop::after{content:"";position:absolute;bottom:-16px;left:0;right:0;height:18px}',
      '.n-mega{position:absolute;top:calc(100% + 2px);left:50%;transform:translateX(-50%) translateY(6px);opacity:0;visibility:hidden;transition:opacity .18s,transform .18s,visibility .18s;background:#001f16;border:1px solid rgba(255,213,107,.1);border-radius:14px;padding:20px;z-index:300;box-shadow:0 24px 64px rgba(0,0,0,.55);display:flex;gap:24px;pointer-events:none;min-width:200px}',
      '.n-mega::before{content:"";position:absolute;top:-5px;left:50%;transform:translateX(-50%) rotate(45deg);width:10px;height:10px;background:#001f16;border-top:1px solid rgba(255,213,107,.1);border-left:1px solid rgba(255,213,107,.1)}',
      /* Petit écart sous la barre flottante, sans flèche, coins comme la barre (07/11/2026, Jason, d'après Hospia) */
      '.n-drop>.n-mega{top:calc(100% + 11px);border-radius:18px}',
      '.n-mega::before{display:none}',
      '@media(hover:hover){.n-drop:hover>.n-mega{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0);pointer-events:auto}}',
      '.n-drop.open>.n-mega{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0);pointer-events:auto}',
      '.n-col{display:flex;flex-direction:column;gap:1px;min-width:180px}',
      '.n-col-title{font-size:10px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,213,107,.75);margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.05);white-space:nowrap}',
      '.n-mega a{display:flex;align-items:center;gap:9px;color:rgba(255,255,255,.65);font-size:13.5px;font-family:\'Outfit\',\'Outfit Fallback\',sans-serif;text-decoration:none;padding:8px 9px;border-radius:7px;transition:color .15s,background .15s;white-space:nowrap}',
      '.n-mega a:hover{color:#fff;background:rgba(255,255,255,.05)}',
      '.n-mega a.active{color:var(--y)}',
      '.n-mega a i{font-size:15px;color:rgba(255,213,107,.55);flex-shrink:0;width:16px;text-align:center}',
      '.n-mega-3{min-width:680px}',
      '.n-mega-3 .n-col{min-width:200px;flex:1}',

      /* Mega services : 3 colonnes par intention + carte vedette */
      '.n-mega-svc{min-width:980px;padding:28px 28px 24px;gap:32px}',
      '.n-mega-svc .n-col-svc{flex:1;min-width:200px;display:flex;flex-direction:column;gap:2px}',
      '.n-mega-svc .n-col-svc-h{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:15px;font-weight:500;color:#fff;letter-spacing:-.01em;margin:0 0 4px}',
      '.n-mega-svc .n-col-svc-cap{font-size:12px;color:rgba(255,255,255,.4);line-height:1.5;margin:0 0 14px}',
      '.n-mega-svc .n-col-svc a{justify-content:space-between;padding:7px 0;color:rgba(255,255,255,.78);font-size:14px;border-radius:0;border-bottom:1px solid transparent;transition:color .15s}',
      '.n-mega-svc .n-col-svc a:hover{background:transparent;color:var(--y)}',
      '.n-mega-svc .n-col-svc a:hover .n-arr{opacity:1;transform:translateX(2px)}',
      '.n-mega-svc .n-arr{font-size:11px;color:rgba(255,213,107,.6);opacity:0;transition:all .18s}',
      '.n-mega-svc .n-sub-cat{font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,213,107,.55);margin:14px 0 4px;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.06)}',
      '.n-mega-svc .n-sub-cat:first-of-type{margin-top:0}',
      '.n-mega-svc .n-feat{display:flex;flex-direction:column;gap:12px;min-width:235px;max-width:260px;background:linear-gradient(160deg,#001a11 0%,var(--gd) 60%,#00463a 100%);color:#fff;border:1px solid rgba(255,213,107,.22);border-radius:12px;padding:20px;text-decoration:none!important;position:relative;overflow:hidden;transition:border-color .2s,transform .2s;white-space:normal!important;align-items:flex-start}',
      '.n-mega-svc .n-feat::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 70% 80% at 80% 30%,rgba(255,213,107,.10),transparent 70%);pointer-events:none}',
      '.n-mega-svc .n-feat>*{position:relative;z-index:1}',
      '.n-mega-svc .n-feat:hover{border-color:rgba(255,213,107,.42);transform:translateY(-2px)}',
      '.n-mega-svc .n-feat:hover .n-feat-cta{background:var(--y);color:var(--gd)}',
      '.n-mega-svc .n-feat-tag{font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--y);padding:3px 10px;border-radius:999px;background:rgba(255,213,107,.10);align-self:flex-start;display:inline-flex;align-items:center;gap:5px}',
      '.n-mega-svc .n-feat-dot{width:5px;height:5px;border-radius:50%;background:var(--y);box-shadow:0 0 7px rgba(255,213,107,.7)}',
      '.n-mega-svc .n-feat-h{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:19px;line-height:1.25;font-weight:400;letter-spacing:-.01em;margin:0;color:#fff;white-space:normal}',
      '.n-mega-svc .n-feat-h em{color:var(--y);font-style:italic;font-weight:300}',
      '.n-mega-svc .n-feat-p{font-size:13px;color:rgba(255,255,255,.65);line-height:1.55;margin:0;white-space:normal}',
      '.n-mega-svc .n-feat-cta{margin-top:auto;display:inline-flex;align-items:center;gap:6px;padding:9px 14px;background:rgba(255,213,107,.15);color:var(--y);font-weight:600;font-size:12.5px;border-radius:8px;text-decoration:none;align-self:flex-start;transition:background .2s,color .2s}',
      '@media(max-width:1180px){.n-mega-svc{min-width:auto;width:min(96vw,900px);flex-wrap:wrap}.n-mega-svc .n-feat{flex:1 1 100%;max-width:none;flex-direction:row;align-items:center;gap:14px}}',

      /* Annuaire (proposition C validée par Jason le 13/10/2026) : 2 cartes visuelles
         comme Tarifs / Ressources + colonne « Pour les hôtes / Pour les pros » */
      '.n-mega-ann{gap:14px;padding:20px;align-items:stretch}',
      '.n-mega a.n-ann-vc{flex:0 0 196px;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:4px;min-height:190px;padding:15px;border-radius:12px;white-space:normal;position:relative;overflow:hidden;color:#fff;transition:transform .2s,border-color .2s}',
      '.n-mega a.n-ann-vc:hover{transform:translateY(-2px);color:#fff}',
      '.n-mega a.n-ann-photo,.n-mega a.n-ann-photo:hover{background:linear-gradient(160deg,#002a1f 0%,#00463a 100%);border:1px solid rgba(255,213,107,.18)}',
      '.n-mega a.n-ann-menage,.n-mega a.n-ann-menage:hover{background:linear-gradient(160deg,#3d4a22 0%,#56622c 100%);border:1px solid rgba(255,213,107,.18)}',
      /* Dépannage et maintenance (31/10/2026) : 3e carte, même gabarit */
      '.n-mega a.n-ann-dep,.n-mega a.n-ann-dep:hover{background:linear-gradient(160deg,#4a3520 0%,#6b4e2a 100%);border:1px solid rgba(255,213,107,.18)}',
      '.n-mega a.n-ann-vc:hover{border-color:rgba(255,213,107,.45)}',
      // Annuaire de la page en cours : texte blanc gardé (la règle « active » du menu clair le passait en vert, illisible sur la carte), repère jaune
      '.n-mega a.n-ann-vc.active,.n-mega a.n-ann-vc.active:hover{color:#fff;border-color:rgba(255,213,107,.75);box-shadow:0 0 0 2px rgba(255,213,107,.3)}',
      '.n-ann-mos{position:absolute;top:14px;left:14px;right:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:5px}',
      '.n-mega a.n-ann-vc .n-ann-mos i{display:block;width:auto;height:36px;border-radius:5px;background:linear-gradient(135deg,#4d7a5a,#2d6466)}',
      '.n-mega a.n-ann-vc .n-ann-mos i:nth-child(2n){background:linear-gradient(135deg,#2d6466,#55785a)}',
      '.n-ann-chk{position:absolute;top:14px;left:14px;right:14px;display:flex;flex-direction:column;gap:5px}',
      '.n-ann-chk>span{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:500;padding:6px 8px;border-radius:7px;background:rgba(255,255,255,.09)}',
      '.n-mega a.n-ann-vc .n-ann-chk i{font-size:13px;width:auto;color:inherit;opacity:.85}',
      '.n-ann-chk b{margin-left:auto;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;background:rgba(255,213,107,.8);color:#3d3a10}',
      '.n-ann-vt{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:18px;font-weight:500;line-height:1.2;display:block}',
      '.n-ann-vs{display:flex;align-items:center;gap:6px;font-size:12px;color:rgba(255,255,255,.68)}',
      '.n-mega a.n-ann-vc .n-ann-vs i{font-size:11px;width:auto;color:inherit;transition:transform .18s}',
      '.n-mega a.n-ann-vc:hover .n-ann-vs{color:var(--y)}',
      '.n-mega a.n-ann-vc:hover .n-ann-vs i{transform:translateX(2px)}',
      '.n-ann-side{display:flex;flex-direction:column;gap:1px;min-width:220px;padding-left:6px}',
      '.n-ann-side .n-ann-t2{margin-top:10px}',
      '.n-ann-side .n-col-title{margin-bottom:4px;padding-bottom:6px}',
      '.n-mega .n-ann-side a{padding:6px 9px}',
      '.n-mega a.n-ann-need{align-items:flex-start;color:var(--y);white-space:normal;background:rgba(255,213,107,.07);border:1px solid rgba(255,213,107,.18);padding:8px 10px!important;margin:2px 0}',
      '.n-mega a.n-ann-need:hover{background:rgba(255,213,107,.12);color:var(--y)}',
      '.n-mega a.n-ann-need i{color:var(--y);margin-top:2px}',
      '.n-ann-need b{display:block;font-weight:600;font-size:13.5px}',
      '.n-ann-need small{display:block;font-size:11.5px;color:rgba(255,255,255,.55);margin-top:1px}',

      /* Ressources (13/10/2026, proposition D + colonne de la A, choisies par Jason) :
         3 derniers articles (derniers-articles.json, écrit au build), carte Partenaires,
         colonne « Pour apprendre » / « Me connaître », ligne Le Check-in */
      '.n-mega-res{flex-direction:column;gap:14px;width:min(860px,94vw);padding:20px}',
      '.n-res-top{display:flex;gap:14px;align-items:stretch}',
      '.n-res-news-list{flex:1.5;min-width:0;display:flex;flex-direction:column;padding:15px 18px 10px;border-radius:12px;background:linear-gradient(160deg,#FFD56B 0%,#ffe39a 100%);border:1px solid rgba(255,213,107,.6);color:var(--gd)}',
      '.n-res-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px}',
      '.n-mega .n-res-hd a{padding:0;color:var(--gd);background:transparent;white-space:nowrap}',
      '.n-mega .n-res-hd a:hover,.n-mega .n-res-hd a.active{background:transparent;color:var(--gd)}',
      '.n-mega .n-res-hd a.n-res-h{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:19px;font-weight:500;gap:8px}',
      '.n-mega .n-res-hd a.n-res-all{font-size:12.5px;font-weight:600;gap:5px}',
      '.n-mega .n-res-hd a i{color:var(--gd);width:auto;font-size:16px}',
      '.n-mega .n-res-hd a.n-res-all i{font-size:11px}',
      '.n-res-arts{display:flex;flex-direction:column;min-height:150px}',
      '.n-mega .n-res-arts a{align-items:flex-start;gap:10px;padding:8px 0;border-radius:0;border-top:1px solid rgba(0,51,41,.14);color:var(--gd);font-size:13px;line-height:1.35;white-space:normal}',
      'nav#nav .n-mega .n-res-arts a:hover{background:transparent;color:var(--gd);text-decoration:underline;text-underline-offset:3px}',
      '.n-res-arts small{flex-shrink:0;width:46px;font-size:11px;font-weight:600;opacity:.62;padding-top:1px}',
      '.n-res-arts span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.n-res-skel{height:34px;border-top:1px solid rgba(0,51,41,.14);display:flex;align-items:center}',
      '.n-res-skel::after{content:"";height:9px;width:80%;border-radius:9px;background:rgba(0,51,41,.1)}',
      '.n-res-arts p{margin:6px 0 0;font-size:13px;line-height:1.5;color:rgba(0,51,41,.75)}',
      '.n-mega-res a.n-res-card{flex:0 0 180px;min-height:0}',
      '.n-mega-res .n-res-more{display:flex;flex-direction:column;gap:1px;min-width:190px;padding:2px 2px 0 8px}',
      '.n-mega-res .n-res-more .n-col-title{margin-bottom:4px}',
      '.n-mega-res .n-res-more .n-res-t2{margin-top:10px}',
      '.n-mega-res .n-res-more a{padding:6px 9px}',
      '.n-mega a.n-res-checkin{align-items:center;gap:12px;padding:12px 14px;border-radius:11px;background:rgba(255,213,107,.07);border:1px solid rgba(255,213,107,.2);white-space:normal}',
      '.n-mega a.n-res-checkin:hover{background:rgba(255,213,107,.12)}',
      '.n-mega a.n-res-checkin i{color:var(--y);font-size:18px;width:auto}',
      '.n-res-checkin b{display:block;color:var(--y);font-weight:600;font-size:14px}',
      '.n-res-checkin small{display:block;font-size:12px;color:rgba(255,255,255,.55)}',
      '.n-res-go{margin-left:auto;display:flex;align-items:center;gap:5px;color:var(--y);font-size:13px;white-space:nowrap}',
      '.n-mega a.n-res-checkin .n-res-go i{font-size:12px}',
      '@media(max-width:1080px){.n-mega-res a.n-res-card{flex-basis:150px}.n-mega-res .n-res-more{min-width:170px}}',
      '.n-mega-res a.n-res-card{flex:0 0 200px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:6px;min-height:210px;border-radius:12px;padding:18px;position:relative;overflow:hidden;white-space:normal;text-decoration:none;transition:transform .2s,border-color .2s}',
      '.n-mega-res a.n-res-card:hover{transform:translateY(-2px)}',
      '.n-mega-res a.n-res-part,.n-mega-res a.n-res-part:hover{background:linear-gradient(160deg,#001a11 0%,var(--gd) 60%,#00463a 100%);border:1px solid rgba(255,213,107,.22)}',
      '.n-mega-res .n-res-part:hover{border-color:rgba(255,213,107,.45)}',
      '.n-mega-res .n-res-ico{position:absolute;top:16px;left:18px;width:44px;height:44px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:22px}',
      '.n-mega-res a.n-res-card .n-res-ico i{font-size:22px;width:auto;color:inherit}',
      '.n-mega-res .n-res-part .n-res-ico{background:rgba(255,213,107,.10);color:var(--y)}',
      '.n-mega-res .n-res-card i.n-res-deco{position:absolute;right:-14px;top:40px;font-size:120px;opacity:.10;width:auto}',
      '.n-mega-res .n-res-part i.n-res-deco{color:var(--y)}',
      '.n-mega-res .n-res-t{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:19px;font-weight:500;letter-spacing:-.01em;position:relative}',
      '.n-mega-res .n-res-part .n-res-t{color:#fff}',
      '.n-mega-res .n-res-d{font-size:12.5px;line-height:1.45;position:relative}',
      '.n-mega-res .n-res-part .n-res-d{color:rgba(255,255,255,.6)}',

      /* Menus larges (Services, Tarifs) : centrés sur la page et collés sous la
         barre, sinon ils débordent de l'écran. Le <li> occupe toute la hauteur
         de la barre pour que le survol ne se perde pas entre bouton et menu. */
      '.n-links{align-self:stretch}',
      '.n-links>li{display:flex;align-items:center;align-self:stretch}',
      '.n-drop-wide{position:static}',
      '.n-drop-wide::after{display:none}',
      '.n-drop-wide>.n-mega{top:calc(100% + 11px)}',
      '.n-drop-wide>.n-mega::after{content:"";position:absolute;left:0;right:0;top:-22px;height:22px}',
      '.n-drop-wide>.n-mega::before{display:none}',
      /* Services (proposition A validée par Jason le 13/10/2026, « trop chargé ») :
         3 colonnes de 4 ou 5 liens essentiels, barre d'inscription en bas */
      '.n-mega-svc3{display:flex;flex-direction:column;gap:0;width:min(1080px,94vw);padding:22px 24px 0}',
      '.n-svc3-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:26px}',
      '.n-svc3-col{display:flex;flex-direction:column;gap:1px;min-width:0}',
      '.n-svc3-h{display:flex;align-items:center;gap:9px;font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:16px;font-weight:500;color:#fff;margin:0 0 3px}',
      '.n-svc3-h i{color:var(--y);font-size:17px}',
      '.n-svc3-cap{font-size:12px;color:rgba(255,255,255,.6);margin:0 0 8px}',
      '.n-mega .n-svc3-col a{padding:7px 8px;margin:0 -8px;white-space:normal;line-height:1.3}',
      '.n-mega .n-svc3-col a.n-svc3-all{color:rgba(255,213,107,.8);font-size:12.5px;margin-top:4px}',
      '.n-mega .n-svc3-col a.n-svc3-all:hover{color:var(--y)}',
      '.n-mega .n-svc3-col a.n-svc3-all i{font-size:11px;color:inherit;width:auto}',
      '.n-svc3-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:18px -24px 0;padding:14px 24px;border-top:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.02);border-radius:0 0 14px 14px}',
      '.n-svc3-bar p{margin:0;font-size:12.5px;color:rgba(255,255,255,.55)}',
      '.n-svc3-bar p b{color:rgba(255,255,255,.9);font-weight:600}',
      /* Même barre en bas de Pour qui, Ressources et Tarifs (16/11/2026, Jason : cohérence avec Services) */
      '.n-mega.n-mega-pq,.n-mega.n-mega-res,.n-mega.n-mega-tar{padding-bottom:0}',
      '.n-mega-pq .n-svc3-bar{margin:18px -22px 0;padding:14px 22px}',
      '.n-mega-res .n-svc3-bar{margin:18px -20px 0;padding:14px 20px}',
      '.n-mega-tar .n-svc3-bar{margin:18px -22px 0;padding:14px 22px}',
      '.n-svc3-act{display:flex;align-items:center;gap:14px}',
      '.n-mega .n-svc3-act a.n-svc3-tar{color:rgba(255,255,255,.72);padding:6px 8px}',
      '.n-mega a.n-svc3-cta,.n-mega a.n-svc3-cta:hover{background:var(--y);color:var(--gd);font-weight:600;font-size:13px;padding:10px 15px;border-radius:9px}',
      '.n-mega a.n-svc3-cta:hover{background:#ffe08f}',
      '.n-mega a.n-svc3-cta i{color:var(--gd);font-size:12px;width:auto}',

      /* Tarifs (façon Shine) : une carte visuelle par offre + offres spéciales */
      '.n-mega-tar{flex-direction:column;gap:14px;padding:22px}',
      '.n-tar-top{display:flex;gap:16px;align-items:stretch}',
      '.n-mega a.n-tar-card{flex:0 0 172px;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:14px;min-height:236px;padding:16px;border-radius:12px;white-space:normal;position:relative;overflow:hidden;transition:transform .2s}',
      '.n-mega a.n-tar-card:hover{transform:translateY(-2px)}',
      '.n-mega a.n-tar-hote,.n-mega a.n-tar-hote:hover{background:linear-gradient(160deg,#FFE9A8 0%,var(--y) 100%);color:var(--gd)}',
      '.n-mega a.n-tar-photo,.n-mega a.n-tar-photo:hover{background:linear-gradient(160deg,#00463a 0%,#003329 100%);border:1px solid rgba(255,213,107,.2);color:#fff}',
      '.n-mega a.n-tar-menage,.n-mega a.n-tar-menage:hover{background:linear-gradient(160deg,#556B2F 0%,#3d5022 100%);color:#fff}',
      '.n-mega a.n-tar-dep,.n-mega a.n-tar-dep:hover{background:linear-gradient(160deg,#7A4B2A 0%,#55321a 100%);color:#fff}',
      '.n-tar-vis{display:flex;flex-direction:column;gap:6px}',
      '.n-tar-row{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:500;padding:7px 9px;border-radius:8px;background:rgba(255,255,255,.75);color:var(--gd)}',
      '.n-tar-row-dk{background:rgba(255,255,255,.1);color:#fff}',
      '.n-mega a.n-tar-card .n-tar-row i{font-size:13px;width:auto;color:inherit;opacity:.8}',
      '.n-tar-row b{margin-left:auto;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(0,51,41,.1);white-space:nowrap}',
      '.n-tar-row{white-space:nowrap}',
      '.n-tar-row-dk b{background:rgba(255,213,107,.18);color:var(--y)}',
      '.n-tar-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}',
      '.n-mega a.n-tar-card .n-tar-grid i{display:block;width:auto;aspect-ratio:1;border-radius:5px;background:linear-gradient(135deg,rgba(255,213,107,.35),rgba(255,255,255,.08))}',
      '.n-mega a.n-tar-card .n-tar-grid i{background:linear-gradient(135deg,#4d7a5a,#2d6466)}',
      '.n-mega a.n-tar-card .n-tar-grid i:nth-child(2n){background:linear-gradient(135deg,#2d6466,#55785a)}',
      '.n-tar-foot{display:block}',
      '.n-tar-t{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:18px;font-weight:500;line-height:1.2;display:block}',
      '.n-tar-s{font-size:12px;line-height:1.4;opacity:.72;display:block;margin-top:3px}',
      '.n-tar-side{display:flex;flex-direction:column;gap:1px;min-width:220px;padding-left:6px}',
      '.n-tar-side .n-col-title{margin-bottom:4px;padding-bottom:6px}',
      '.n-tar-side .n-tar-t2{margin-top:10px}',
      '.n-mega .n-tar-side a{padding:6px 9px}',
      '.n-mega a.n-tar-band{align-items:center;gap:12px;padding:12px 14px;border-radius:11px;background:rgba(255,213,107,.07);border:1px solid rgba(255,213,107,.2);white-space:normal}',
      '.n-mega a.n-tar-band:hover{background:rgba(255,213,107,.12)}',
      '.n-mega a.n-tar-band i{color:var(--y);font-size:18px;width:auto}',
      '.n-tar-band b{display:block;color:var(--y);font-weight:600;font-size:14px}',
      '.n-tar-band small{display:block;font-size:12px;color:rgba(255,255,255,.55)}',
      '.n-tar-go{margin-left:auto;display:flex;align-items:center;gap:5px;color:var(--y);font-size:13px;white-space:nowrap}',
      '.n-mega a.n-tar-band .n-tar-go i{font-size:12px}',
      '@media(max-width:1180px){.n-mega a.n-tar-card{flex-basis:150px}.n-tar-t{font-size:16px}.n-tar-side{min-width:186px}.n-tar-row{font-size:11px;padding:6px 7px;gap:5px}.n-tar-row b{padding:2px 5px}}',

      '.n-tag-free{display:inline-flex;align-items:center;font-size:9px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;padding:2px 6px;border-radius:999px;background:rgba(99,214,131,.18);color:#7AE89A;border:1px solid rgba(99,214,131,.30);margin-left:auto;flex-shrink:0}',
      '.n-mega a.n-sub-link{color:rgba(255,213,107,.7);font-size:12.5px;margin-top:4px;border-top:1px dashed rgba(255,255,255,.06);padding-top:10px}',
      '.n-mega a.n-sub-link:hover{color:var(--y)}',
      '@media(max-width:1080px){.n-mega-3{min-width:0;flex-direction:column;gap:14px}}',

      /* Pour qui (proposition A, 13/10/2026) : « Tu loues » / « Tu travailles pour les hôtes » + bandeau Driing */
      '.n-mega-pq{flex-direction:column;gap:14px;width:min(660px,94vw);padding:20px 22px}',
      '.n-pq-cols{display:grid;grid-template-columns:1fr 1fr;gap:26px}',
      '.n-pq-col{display:flex;flex-direction:column;gap:1px;min-width:0}',
      '.n-mega .n-pq-col a{align-items:flex-start;gap:11px;padding:8px;margin:0 -8px;white-space:normal}',
      '.n-mega .n-pq-col a i{font-size:17px;margin-top:2px;color:rgba(255,213,107,.7)}',
      '.n-pq-col b{display:block;font-weight:500;font-size:14px;color:#fff;line-height:1.3}',
      '.n-pq-col small{display:block;font-size:12px;color:rgba(255,255,255,.5);line-height:1.35;margin-top:1px}',
      '.n-mega a.n-pq-driing{align-items:center;gap:12px;padding:12px 14px;border-radius:11px;background:rgba(255,213,107,.07);border:1px solid rgba(255,213,107,.2);white-space:normal}',
      '.n-mega a.n-pq-driing:hover{background:rgba(255,213,107,.12)}',
      '.n-mega a.n-pq-driing i{color:var(--y);font-size:18px;width:auto}',
      '.n-pq-driing b{display:block;color:var(--y);font-weight:600;font-size:14px}',
      '.n-pq-driing small{display:block;font-size:12px;color:rgba(255,255,255,.55)}',
      '.n-pq-go{margin-left:auto;display:flex;align-items:center;gap:5px;color:var(--y);font-size:13px;white-space:nowrap}',
      '.n-mega a.n-pq-driing .n-pq-go i{font-size:12px}',

      /* Right CTAs */
      '.n-right{display:flex;align-items:center;gap:8px;flex-shrink:0}',
      '.nb-o{font-family:\'Outfit\',\'Outfit Fallback\',sans-serif;font-size:13px;font-weight:500;color:rgba(255,255,255,.65);border:1px solid rgba(255,255,255,.18);background:transparent;padding:10px 15px;border-radius:8px;text-decoration:none;display:flex;align-items:center;gap:5px;transition:all .2s;white-space:nowrap;min-height:40px}',
      '.nb-o:hover{border-color:rgba(255,255,255,.4);color:#fff}',
      '.nb-c{font-family:\'Outfit\',\'Outfit Fallback\',sans-serif;font-size:13px;font-weight:600;color:var(--gd);background:var(--y);padding:10px 16px;border-radius:8px;text-decoration:none;display:flex;align-items:center;gap:5px;transition:all .2s;white-space:nowrap;min-height:40px}',
      '.nb-c:hover{background:#ffe08f}',

      /* Le site en chiffres (07/11/2026, idée reprise de Hospia) : bouton graphique + panneau
         lu sur app.guidhote.fr/api/public/chiffres à la première ouverture (cache CDN 1 h) */
      '.nb-st{position:relative;width:40px;height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:transparent;color:rgba(255,255,255,.85);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:all .2s;flex-shrink:0;padding:0}',
      '.nb-st:hover{color:#fff;border-color:rgba(255,255,255,.4)}',
      '.nb-st[aria-expanded="true"]{background:var(--y);border-color:var(--y);color:var(--gd)}',
      '.nb-st-dot{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:99px;background:#2BB673;box-shadow:0 0 0 2px var(--gd)}',
      'nav#nav.nv-light .nb-st{color:var(--g);border-color:#DCE5E0}',
      'nav#nav.nv-light .nb-st:hover{border-color:#9DB8AC}',
      'nav#nav.nv-light .nb-st[aria-expanded="true"]{background:var(--g);border-color:var(--g);color:#fff}',
      'nav#nav.nv-light .nb-st-dot{box-shadow:0 0 0 2px #fff}',
      '.nst{position:absolute;top:calc(100% + 10px);right:0;width:min(420px,calc(100vw - 16px));background:#fff;border:1px solid #E3EAE6;border-radius:20px;box-shadow:0 30px 70px rgba(0,0,0,.32);padding:20px;display:none;flex-direction:column;gap:14px;z-index:310;color:#0F1A0D;font-family:\'Outfit\',\'Outfit Fallback\',sans-serif;text-align:left;cursor:default}',
      '.nst.open{display:flex}',
      /* Jamais plus haut que l'écran (iPhone SE : le bas du panneau sortait) : défilement interne */
      '.nst{max-height:calc(100vh - 96px);max-height:calc(100dvh - 96px);overflow-y:auto;overscroll-behavior:contain}',
      '.nst-h{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
      '.nst-t{font:500 20px/1.2 \'Fraunces\',\'Fraunces Fallback\',serif;color:#0F1A0D}',
      '.nst-s{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:12.5px;color:#4A5C47}',
      '.nst-s:before{content:"";width:7px;height:7px;border-radius:99px;background:#2BB673}',
      '.nst-b{flex-shrink:0;font-size:11.5px;font-weight:600;color:var(--g);background:#E8F0EC;border-radius:99px;padding:4px 10px;white-space:nowrap}',
      '.nst-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '.nst-c{border-radius:14px;background:#F5F8F6;padding:12px 14px;display:flex;flex-direction:column;gap:3px;min-width:0}',
      '.nst-c span{font-size:11px;font-weight:600;letter-spacing:.4px;text-transform:uppercase;color:#4A5C47}',
      '.nst-c b{font:500 26px/1.1 \'Fraunces\',\'Fraunces Fallback\',serif;color:#0F1A0D;font-variant-numeric:tabular-nums}',
      '.nst-c em{font-style:normal;font-size:12px;font-weight:600;color:#0B6B4F}',
      '.nst-c em.nst-n{color:#4A5C47;font-weight:500}',
      '.nst-ch{border:1px solid #E5ECE8;border-radius:14px;padding:12px 14px 10px}',
      '.nst-ch-h{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:12px;font-weight:600;color:#4A5C47;margin-bottom:8px;min-height:18px}',
      '.nst-ch-h.sel span{color:#0F1A0D}',
      '.nst-ch-h b{color:var(--g)}',
      '.nst-bars{height:64px;display:flex;align-items:flex-end;gap:8px}',
      '.nst-bars i{flex:1;border-radius:5px 5px 2px 2px;background:#B9D3C8;min-height:3px;cursor:pointer;outline:none;transition:background .15s;-webkit-tap-highlight-color:transparent}',
      '.nst-bars i:last-child{background:var(--g)}',
      '.nst-bars.sel i{background:#D5E5DE}',
      '.nst-bars.sel i.on{background:var(--g)}',
      '.nst-bars i:focus-visible{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--g)}',
      '.nst-m span.on{color:#0F1A0D;font-weight:700}',
      '.nst-hint{margin-top:6px;font-size:11px;color:#6B7C68}',
      '.nst-hint .t{display:none}',
      '@media(hover:none){.nst-hint .t{display:inline}.nst-hint .s{display:none}}',
      '.nst-m{display:flex;gap:8px;margin-top:5px;font-size:11px;color:#4A5C47}',
      '.nst-m span{flex:1;text-align:center}',
      '.nst-f{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.nst-f small{font-size:11.5px;color:#4A5C47}',
      'nav#nav .nst a.nst-go{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:700;color:var(--g);text-decoration:none;padding:0;background:none}',
      '.nst-msg{font-size:14px;color:#4A5C47;padding:6px 0}',
      '@media(max-width:560px){.nst{right:-1px;left:-1px;width:auto;padding:16px}.nst-c b{font-size:22px}}',

      /* Hamburger */
      '.hbg{display:none;background:none;border:none;cursor:pointer;padding:10px;flex-direction:column;gap:5px;z-index:201;min-width:40px;min-height:40px;justify-content:center;align-items:center}',
      '.hbg span{display:block;width:22px;height:2px;background:rgba(255,255,255,.7);border-radius:2px;transition:all .25s}',
      '.hbg.open span:nth-child(1){transform:translateY(7px) rotate(45deg)}',
      '.hbg.open span:nth-child(2){opacity:0;transform:scaleX(0)}',
      '.hbg.open span:nth-child(3){transform:translateY(-7px) rotate(-45deg)}',

      /* Mobile menu (refonte 13/10/2026, Jason : en-têtes en petites capitales
         peu lisibles, Annuaire trop gros) : rubriques avec icône + sous-titre,
         un seul accordéon ouvert, Annuaire et Ressources en cartes compactes,
         boutons du bas toujours visibles, page derrière bloquée. */
      /* Le menu couvre tout l'écran, haut compris (07/11/2026, Jason : « en haut on voit le site derrière ») : il part de top:0 et une bande fixe de sa couleur cache ce qui défile autour de la barre. */
      '.mob-menu{display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:var(--gd);padding:70px clamp(16px,5vw,32px) 0;z-index:199;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;opacity:0;transition:opacity .2s}',
      '.mob-menu::before{content:"";position:fixed;top:0;left:0;right:0;height:70px;background:inherit;z-index:3;pointer-events:none}',
      '.mob-menu.open{opacity:1}',
      '.mob-stitle{font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,213,107,.6);padding:18px 0 6px;display:block}',
      '.mob-menu a{font-size:15px;color:rgba(255,255,255,.78);text-decoration:none;padding:11px 0;display:flex;align-items:center;gap:12px;transition:color .15s;border-bottom:1px solid rgba(255,255,255,.04)}',
      '.mob-menu a:hover,.mob-menu a:active{color:#fff}',
      '.mob-menu a i{font-size:17px;color:rgba(255,213,107,.6);flex-shrink:0;width:20px;text-align:center}',
      '.mob-acc{border-bottom:1px solid rgba(255,255,255,.06)}',
      '.mob-acc-btn{width:100%;background:none;border:none;cursor:pointer;display:flex;align-items:center;gap:13px;padding:13px 0;color:#fff;font-family:\'Outfit\',\'Outfit Fallback\',sans-serif;text-align:left;-webkit-tap-highlight-color:transparent}',
      '.mob-acc-ico{width:38px;height:38px;border-radius:10px;background:rgba(255,213,107,.09);color:var(--y);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;transition:background .2s,color .2s}',
      '.mob-acc-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
      '.mob-acc-txt b{font-size:16px;font-weight:500;line-height:1.2;transition:color .2s}',
      '.mob-acc-txt small{font-size:12.5px;color:rgba(255,255,255,.5);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.mob-acc.open .mob-acc-ico{background:var(--y);color:var(--gd)}',
      '.mob-acc.open .mob-acc-txt b{color:var(--y)}',
      '.mob-acc-arrow{width:12px;height:12px;fill:none;stroke:rgba(255,255,255,.45);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s;flex-shrink:0}',
      '.mob-acc.open .mob-acc-arrow{transform:rotate(180deg);stroke:var(--y)}',
      '.mob-acc-body{max-height:0;overflow:hidden;transition:max-height .35s ease;padding-left:51px}',
      '.mob-acc.open .mob-acc-body{max-height:1600px;padding-bottom:14px}',
      '.mob-acc-body.mob-wide{padding-left:0}',
      '.mob-acc-body>a:last-child{border-bottom:none}',

      /* Tablette : grille 2 colonnes dans les accordéons pour densifier */
      '@media(min-width:560px) and (max-width:960px){',
        '.mob-acc-body{display:grid;grid-template-columns:1fr 1fr;column-gap:28px;row-gap:0;align-content:start}',
        '.mob-acc-body .mob-stitle,.mob-acc-body .mob-vgrid,.mob-acc-body .mob-driing,.mob-acc-body .mob-sublink{grid-column:1 / -1}',
      '}',

      /* Lien "Voir tout" discret */
      '.mob-sublink{font-size:13px!important;color:rgba(255,213,107,.75)!important;padding:10px 0 6px!important;border-bottom:none!important;display:inline-flex!important;align-items:center;gap:6px}',
      '.mob-sublink:hover{color:var(--y)!important}',
      '.mob-sublink i{color:rgba(255,213,107,.6)!important;font-size:12px!important;width:auto!important}',

      /* Ligne mise en avant (Driing, Décrire mon besoin) */
      /* Encadrés du menu téléphone en vert, comme la barre du bas des menus ordinateur (16/11/2026, Jason : plus de jaune) */
      '.mob-driing{background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.09)!important;border-radius:11px!important;padding:12px 14px!important;margin-top:8px}',
      '.mob-driing i{color:#8FD3B4!important}',
      '.mob-driing-body{display:flex;flex-direction:column;gap:1px;flex:1}',
      '.mob-driing-name{font-size:15px;font-weight:600;color:rgba(255,255,255,.92);line-height:1.3}',
      '.mob-driing-sub{font-size:12px;color:rgba(255,255,255,.55)}',

      /* Cartes visuelles compactes (Annuaire, Ressources) */
      '.mob-vgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-top:4px}',
      '.mob-menu a.mob-vc{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:2px;min-height:142px;padding:12px;border-radius:12px;border:1px solid rgba(255,213,107,.18);color:#fff}',
      '.mob-menu a.mob-vc-photo{background:linear-gradient(160deg,#002a1f 0%,#00463a 100%)}',
      '.mob-menu a.mob-vc-menage{background:linear-gradient(160deg,#3d4a22 0%,#56622c 100%)}',
      '.mob-menu a.mob-vc-dep{background:linear-gradient(160deg,#4a3520 0%,#6b4e2a 100%);grid-column:1 / -1;min-height:124px}',
      // Petit visuel de la carte Dépannage (31/10/2026) : pastilles qui passent à la ligne sur les petits écrans
      '.mob-dep-tags{position:absolute;top:12px;left:12px;right:12px;display:flex;flex-wrap:wrap;gap:6px}',
      '.mob-dep-tags>span{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;line-height:1;padding:6px 9px;border-radius:999px;background:rgba(255,255,255,.1);color:rgba(255,255,255,.9);white-space:nowrap}',
      '.mob-menu a.mob-vc .mob-dep-tags i{font-size:12px;width:auto;color:#FFD56B;opacity:1}',
      '.mob-dep-tags>span.mob-dep-ok{background:rgba(255,213,107,.85);color:#3d3a10}',
      '.mob-menu a.mob-vc .mob-dep-tags .mob-dep-ok i{color:#3d3a10}',
      '@media(max-width:360px){.mob-dep-tags>span.mob-dep-ok{display:none}}',
      '.mob-menu a.mob-vc-blog{background:linear-gradient(160deg,#FFD56B 0%,#ffe39a 100%);color:var(--gd);border-color:rgba(255,213,107,.6)}',
      '.mob-menu a.mob-vc-part{background:linear-gradient(160deg,#001a11 0%,#00463a 100%)}',
      '.mob-vc .n-ann-mos{top:12px;left:12px;right:12px;gap:4px}',
      '.mob-menu a.mob-vc .n-ann-mos i{display:block;width:auto;height:26px;border-radius:5px;background:linear-gradient(135deg,#4d7a5a,#2d6466)}',
      '.mob-menu a.mob-vc .n-ann-mos i:nth-child(2n){background:linear-gradient(135deg,#2d6466,#55785a)}',
      /* Une seule rangée de vignettes : le titre « Photographes & vidéastes » tient sur 2 lignes au téléphone */
      '.mob-menu a.mob-vc .n-ann-mos i:nth-child(n+4){display:none}',
      '.mob-vc .n-ann-chk{top:12px;left:12px;right:12px;gap:4px}',
      '.mob-vc .n-ann-chk>span{font-size:11px;padding:4px 7px;gap:5px}',
      '.mob-menu a.mob-vc .n-ann-chk i{font-size:12px;width:auto;color:inherit}',
      '.mob-vc .n-ann-chk b{font-size:9.5px;padding:1px 6px}',
      '.mob-vc-ico{position:absolute;top:12px;left:12px;width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center}',
      '.mob-menu a.mob-vc .mob-vc-ico i{font-size:19px;width:auto;color:inherit}',
      '.mob-vc-blog .mob-vc-ico{background:rgba(0,51,41,.1);color:var(--gd)}',
      '.mob-vc-part .mob-vc-ico{background:rgba(255,213,107,.1);color:var(--y)}',
      '.mob-vt{font-family:\'Fraunces\',\'Fraunces Fallback\',serif;font-size:16.5px;font-weight:500;line-height:1.2}',
      '.mob-vs{display:flex;align-items:center;gap:5px;font-size:12px;opacity:.72}',
      '.mob-menu a.mob-vc .mob-vs i{font-size:11px;width:auto;color:inherit}',

      /* Offres du menu Tarifs (mobile) */
      '.mob-menu a.mob-offer{gap:12px;padding:12px;border-radius:12px;margin-top:8px;border-bottom:none}',
      '.mob-menu a.mob-offer-hote{background:linear-gradient(160deg,#FFE9A8,#FFD56B);color:var(--gd)}',
      '.mob-menu a.mob-offer-photo{background:linear-gradient(160deg,#002a1f,#00463a);border:1px solid rgba(255,213,107,.18);color:#fff}',
      '.mob-menu a.mob-offer-menage{background:linear-gradient(160deg,#3d4a22,#56622c);color:#fff}',
      '.mob-menu a.mob-offer-dep{background:linear-gradient(160deg,#55321a,#7A4B2A);color:#fff}',
      '.mob-offer-ic{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(255,213,107,.12);color:var(--y)}',
      '.mob-offer-hote .mob-offer-ic{background:rgba(0,51,41,.1);color:var(--gd)}',
      '.mob-menu a.mob-offer .mob-offer-ic i{font-size:17px;width:auto;color:inherit}',
      '.mob-offer-t{flex:1;min-width:0}',
      '.mob-offer-t b{display:block;font-size:15px;font-weight:600}',
      '.mob-offer-t small{display:block;font-size:12px;opacity:.78}',
      '.mob-menu a.mob-offer i.mob-offer-go{margin-left:auto;font-size:15px;width:auto;color:inherit;opacity:.8}',
      '@media(min-width:560px) and (max-width:960px){.mob-acc-body .mob-offer{grid-column:1 / -1}}',

      /* Boutons du bas, toujours visibles */
      '.mob-ctas{display:flex;gap:8px;margin-top:auto;position:sticky;bottom:0;background:var(--gd);padding:14px 0 calc(14px + env(safe-area-inset-bottom));border-top:1px solid rgba(255,255,255,.07);z-index:2}',
      '.mob-ctas a{flex:1;justify-content:center;font-size:14px;font-weight:500;text-decoration:none;padding:13px 0;border-radius:9px;display:flex;align-items:center;gap:6px;transition:all .2s;border-bottom:none}',
      '.mc-o{color:rgba(255,255,255,.75)!important;border:1px solid rgba(255,255,255,.2)!important}',
      '.mc-o:hover{border-color:rgba(255,255,255,.35);color:#fff}',
      '.mc-c{color:var(--gd)!important;background:var(--y);font-weight:600!important}',
      '.mc-c:hover{background:#ffe08f}',
      '.mob-ctas a i{width:auto!important}',
      '.mc-c i{color:var(--gd)!important}',
      '.mc-o i{color:inherit!important}',
      'html.mob-lock,html.mob-lock body{overflow:hidden}',

      /* Panneaux blancs quand la barre est blanche (07/11/2026, Jason : « tout en blanc, icônes en vert, pour la cohérence »). :where() garde la priorité des règles d'origine : les cartes de couleur gardent leurs propres styles. */
      ':where(nav#nav.nv-light) .n-mega{background:#fff;border-color:#E3EAE6;box-shadow:0 24px 60px rgba(0,0,0,.28)}',
      ':where(nav#nav.nv-light) .n-col-title{color:#556B2F;border-bottom-color:#EDF2EF}',
      ':where(nav#nav.nv-light) .n-mega a{color:#2A3A27}',
      ':where(nav#nav.nv-light) .n-mega a:hover{color:var(--g);background:#F1F5F2}',
      ':where(nav#nav.nv-light) .n-mega a.active{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-mega a i{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-svc3-h{color:#0F1A0D}',
      ':where(nav#nav.nv-light) .n-svc3-h i{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-svc3-cap{color:#4A5C47}',
      ':where(nav#nav.nv-light) .n-mega .n-svc3-col a.n-svc3-all{color:var(--g);font-weight:600}',
      ':where(nav#nav.nv-light) .n-mega .n-svc3-col a.n-svc3-all:hover{color:var(--gd)}',
      ':where(nav#nav.nv-light) .n-svc3-bar{border-top-color:#EDF2EF;background:#F7FAF8}',
      ':where(nav#nav.nv-light) .n-svc3-bar p{color:#4A5C47}',
      ':where(nav#nav.nv-light) .n-svc3-bar p b{color:#0F1A0D}',
      ':where(nav#nav.nv-light) .n-mega .n-svc3-act a.n-svc3-tar{color:#2A3A27}',
      ':where(nav#nav.nv-light) .n-mega a.n-svc3-cta,:where(nav#nav.nv-light) .n-mega a.n-svc3-cta:hover{background:var(--g);color:#fff}',
      ':where(nav#nav.nv-light) .n-mega a.n-svc3-cta:hover{background:var(--gd)}',
      ':where(nav#nav.nv-light) .n-mega a.n-svc3-cta i{color:var(--y)}',
      ':where(nav#nav.nv-light) .n-mega a.n-ann-need{color:var(--g);background:#EEF5F1;border-color:#CFE0D7}',
      ':where(nav#nav.nv-light) .n-mega a.n-ann-need:hover{color:var(--g);background:#E3EEE8}',
      ':where(nav#nav.nv-light) .n-mega a.n-ann-need i{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-ann-need small{color:#3D5038}',
      ':where(nav#nav.nv-light) .n-mega .n-pq-col a i{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-pq-col b{color:#0F1A0D}',
      ':where(nav#nav.nv-light) .n-pq-col small{color:#4A5C47}',
      ':where(nav#nav.nv-light) .n-mega a.n-pq-driing,:where(nav#nav.nv-light) .n-mega a.n-res-checkin,:where(nav#nav.nv-light) .n-mega a.n-tar-band{background:#FFF8E1;border-color:#F1DE9C}',
      ':where(nav#nav.nv-light) .n-mega a.n-pq-driing:hover,:where(nav#nav.nv-light) .n-mega a.n-res-checkin:hover,:where(nav#nav.nv-light) .n-mega a.n-tar-band:hover{background:#FFF1C9}',
      ':where(nav#nav.nv-light) .n-mega a.n-pq-driing i,:where(nav#nav.nv-light) .n-mega a.n-res-checkin i,:where(nav#nav.nv-light) .n-mega a.n-tar-band i{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-pq-driing b,:where(nav#nav.nv-light) .n-res-checkin b,:where(nav#nav.nv-light) .n-tar-band b{color:var(--gd)}',
      ':where(nav#nav.nv-light) .n-pq-driing small,:where(nav#nav.nv-light) .n-res-checkin small,:where(nav#nav.nv-light) .n-tar-band small{color:#5C5338}',
      ':where(nav#nav.nv-light) .n-pq-go,:where(nav#nav.nv-light) .n-res-go,:where(nav#nav.nv-light) .n-tar-go{color:var(--g)}',
      ':where(nav#nav.nv-light) .n-mega a.n-sub-link{color:var(--g);border-top-color:#EDF2EF}',
      ':where(nav#nav.nv-light) .n-mega a.n-sub-link:hover{color:var(--gd)}',

      /* Menu téléphone blanc quand la barre est blanche (07/11/2026, Jason : « sur téléphone le reste est toujours en vert »). Le menu #mob suit #nav dans la page. */
      ':where(nav#nav.nv-light)~.mob-menu{background:#fff}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-stitle{color:#556B2F}',
      ':where(nav#nav.nv-light)~.mob-menu a{color:#2A3A27;border-bottom-color:#EDF2EF}',
      ':where(nav#nav.nv-light)~.mob-menu a:hover,:where(nav#nav.nv-light)~.mob-menu a:active{color:var(--g)}',
      ':where(nav#nav.nv-light)~.mob-menu a i{color:var(--g)}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc{border-bottom-color:#EDF2EF}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc-btn{color:#0F1A0D}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc-ico{background:#EEF5F1;color:var(--g)}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc-txt small{color:#4A5C47}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc-arrow{stroke:#4A5C47}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc.open .mob-acc-ico{background:var(--g);color:#fff}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc.open .mob-acc-txt b{color:var(--g)}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-acc.open .mob-acc-arrow{stroke:var(--g)}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-sublink{color:var(--g)!important}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-sublink i{color:var(--g)!important}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-driing{background:#F7FAF8!important;border:1px solid #E3ECE7!important}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-driing i{color:var(--g)!important}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-driing-name{color:var(--gd)}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-driing-sub{color:#4A5C47}',
      ':where(nav#nav.nv-light)~.mob-menu .mob-ctas{background:#fff;border-top-color:#EDF2EF}',
      ':where(nav#nav.nv-light)~.mob-menu .mc-o{color:#0F1A0D!important;border:1px solid #DCE5E0!important}',
      ':where(nav#nav.nv-light)~.mob-menu .mc-c{background:var(--g);color:#fff!important}',
      ':where(nav#nav.nv-light)~.mob-menu .mc-c:hover{background:var(--gd)}',
      ':where(nav#nav.nv-light)~.mob-menu .mc-c i{color:var(--y)!important}',

      /* Responsive */
      /* Proposition A (10/11/2026, Jason : « grossir un peu la barre, moins de vide entre les extrémités ») :
         ordinateur seulement, la barre mobile ne change pas */
      /* Menu aligné sur le cadre des pages (22/12/2026) : le logo part du bord des titres, le dernier
         bouton finit au bord droit du contenu (cadre 1 240 px, marges 40 px, voir mise-en-page.css). */
      '@media(min-width:961px){nav#nav{height:64px;width:calc(100% - 58px);max-width:1182px;border-radius:20px;padding:0 10px}.n-sig{width:auto;height:36px}.n-sig{margin-left:0}.n-links{margin:0 auto}}',
      '@media(min-width:1180px){.n-link,.n-btn{font-size:15px;padding:8px 13px}}',
      /* Écrans étroits d'ordinateur : la barre débordait déjà à 980 px (bouton « Commencer » coupé) */
      '@media(min-width:961px) and (max-width:1099px){.n-links{gap:0}.n-link,.n-btn{padding:6px 8px}}',
      '@media(max-width:960px){.n-links,.n-right .nb-c,.n-right .nb-o{display:none}.hbg{display:flex}.n-right{margin-left:auto;margin-right:2px}}'
    ].join('');
    document.head.appendChild(style);
  }

  /* ── SVG CARET ── */
  var CARET = '<svg class="n-caret" viewBox="0 0 12 12" aria-hidden="true"><polyline points="2,4 6,8 10,4"/></svg>';
  var MOB_ARROW = '<svg class="mob-acc-arrow" viewBox="0 0 12 12" aria-hidden="true"><polyline points="2,4 6,8 10,4"/></svg>';
  function accBtn(icon, title, sub) {
    return '<button class="mob-acc-btn" aria-expanded="false">'
      + '<span class="mob-acc-ico"><i class="ph ' + icon + '"></i></span>'
      + '<span class="mob-acc-txt"><b>' + title + '</b><small>' + sub + '</small></span>'
      + MOB_ARROW + '</button>';
  }

  /* ── NAV HTML ── */
  var h = '<nav id="nav" class="n-boot">'
    + '<a href="/" class="n-logo">'
      + '<img class="n-sig n-sig-w" src="/marque/guidhote-logo-blanc.svg" alt="Guidhôte" width="123" height="32">'
      + '<img class="n-sig n-sig-g" src="/marque/guidhote-logo-clair.svg" alt="" width="123" height="32">'
    + '</a>'
    + '<ul class="n-links">'

      /* ── Services : 4 colonnes de 5 liens (proposition A du 13/10/2026 ; colonne « Ton annonce Airbnb » le 29/12/2026, Jason : colonnes déséquilibrées) ── */
      + '<li class="n-drop n-drop-wide">'
        + '<button class="n-btn" aria-haspopup="true" aria-expanded="false">Services ' + CARET + '</button>'
        + '<div class="n-mega n-mega-svc3">'
          + '<div class="n-svc3-cols">'
            + '<div class="n-svc3-col">'
              + '<div class="n-svc3-h"><i class="ph ph-calendar-check"></i>Gérer ta location</div>'
              + '<div class="n-svc3-cap">Dans l\'app, au quotidien</div>'
              + '<a href="/services/contrats"><i class="ph ph-signature"></i>Contrats & paiements</a>'
              + '<a href="/services/planning-menage"><i class="ph ph-broom"></i>Planning ménage</a>'
              + '<a href="/services/declarations-voyageurs"><i class="ph ph-identification-card"></i>Déclarations voyageurs</a>'
              + '<a href="/services/calendrier"><i class="ph ph-calendar-check"></i>Calendrier & check-list</a>'
              + '<a href="/services/securite"><i class="ph ph-shield-check"></i>Vérifier un voyageur</a>'
              + '<a href="/services" class="n-svc3-all">Tous les services <i class="ph-bold ph-arrow-right"></i></a>'
            + '</div>'
            + '<div class="n-svc3-col">'
              + '<div class="n-svc3-h"><i class="ph ph-sparkle"></i>Ton annonce Airbnb</div>'
              + '<div class="n-svc3-cap">Notée, refaite ou créée</div>'
              + '<a href="/services/analyse-annonce-airbnb"><i class="ph ph-star"></i>Analyse gratuite</a>'
              + '<a href="/services/refonte-annonce-airbnb"><i class="ph ph-pencil-simple"></i>Refaire mon annonce</a>'
              + '<a href="/services/creation-annonce-airbnb"><i class="ph ph-plus-circle"></i>Créer mon annonce</a>'
              + '<a href="/annuaires/photographes"><i class="ph ph-camera"></i>Trouver un photographe</a>'
              + '<a href="/services/gmb"><i class="ph ph-map-pin"></i>Fiche Google</a>'
              + '<a href="/blog/categorie/visibilite" class="n-svc3-all">Tous les conseils <i class="ph-bold ph-arrow-right"></i></a>'
            + '</div>'
            + '<div class="n-svc3-col">'
              + '<div class="n-svc3-h"><i class="ph ph-calculator"></i>Chiffrer & investir</div>'
              + '<div class="n-svc3-cap">Simulateurs gratuits</div>'
              + '<a href="/services/simulateurs/revenus-lcd"><i class="ph ph-trend-up"></i>Estimateur de revenus</a>'
              + '<a href="/services/simulateurs/prix-lcd"><i class="ph ph-tag"></i>Prix par nuit</a>'
              + '<a href="/services/simulateurs/bon-achat"><i class="ph ph-key"></i>Bon achat ou pas</a>'
              + '<a href="/services/simulateurs/rentabilite-location-courte-duree"><i class="ph ph-chart-line-up"></i>Rentabilité LCD</a>'
              + '<a href="/services/simulateurs/fiscalite-micro-bic"><i class="ph ph-currency-eur"></i>Fiscalité micro-BIC</a>'
              + '<a href="/services/simulateurs/taxe-de-sejour"><i class="ph ph-map-pin"></i>Taxe de séjour</a>'
              + '<a href="/services/simulateurs" class="n-svc3-all">Tous les simulateurs <i class="ph-bold ph-arrow-right"></i></a>'
            + '</div>'
            + '<div class="n-svc3-col">'
              + '<div class="n-svc3-h"><i class="ph ph-graduation-cap"></i>Apprendre</div>'
              + '<div class="n-svc3-cap">Formations et entraide</div>'
              + '<a href="/services/formations"><i class="ph ph-graduation-cap"></i>Formations LCD</a>'
              + '<a href="/formations-obligatoires-hote"><i class="ph ph-certificate"></i>Formations obligatoires</a>'
              + '<a href="/services/guides-lcd"><i class="ph ph-books"></i>Guides LCD</a>'
              + '<a href="/services/entre-hotes"><i class="ph ph-chats-circle"></i>Questions & réponses</a>'
              + '<a href="/sos-hote"><i class="ph ph-lifebuoy"></i>SOS Hôte (urgences)</a>'
              + '<a href="/services/formations" class="n-svc3-all">Toutes les formations <i class="ph-bold ph-arrow-right"></i></a>'
            + '</div>'
          + '</div>'
          + '<div class="n-svc3-bar">'
            + '<p>Gratuit pour commencer, sans carte bancaire.</p>'
            + '<span class="n-svc3-act">'
              + '<a href="/tarifs" class="n-svc3-tar"><i class="ph ph-tag"></i>Voir les tarifs</a>'
              + '<a href="https://app.guidhote.fr/auth/register" class="n-svc3-cta">Créer mon compte gratuit <i class="ph-bold ph-arrow-right"></i></a>'
            + '</span>'
          + '</div>'
        + '</div>'
      + '</li>'

      /* ── Annuaire (de retour dans la barre le 04/10/2026, demande de Jason : trop caché dans Services) ── */
      + '<li class="n-drop">'
        + '<button class="n-btn" aria-haspopup="true" aria-expanded="false">Annuaire ' + CARET + '</button>'
        + '<div class="n-mega n-mega-ann">'
          + '<a href="/annuaires/photographes" class="n-ann-vc n-ann-photo">'
            + '<span class="n-ann-mos" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>'
            + '<span class="n-ann-vt">Photographes & vidéastes</span>'
            + '<span class="n-ann-vs">Voir l\'annuaire <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
          + '<a href="/annuaires/menage" class="n-ann-vc n-ann-menage">'
            + '<span class="n-ann-chk" aria-hidden="true">'
              + '<span><i class="ph-bold ph-check-circle"></i>Chambres<b>Fait</b></span>'
              + '<span><i class="ph-bold ph-check-circle"></i>Linge<b>Fait</b></span>'
              + '<span><i class="ph-bold ph-camera"></i>Photos<b>Envoyées</b></span>'
            + '</span>'
            + '<span class="n-ann-vt">Équipes de ménage</span>'
            + '<span class="n-ann-vs">Voir l\'annuaire <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
          + '<a href="/annuaires/depannage" class="n-ann-vc n-ann-dep">'
            + '<span class="n-ann-chk" aria-hidden="true">'
              + '<span><i class="ph-bold ph-drop"></i>Plomberie<b>Sous 24 h</b></span>'
              + '<span><i class="ph-bold ph-lightning"></i>Électricité<b>Urgence</b></span>'
              + '<span><i class="ph-bold ph-key"></i>Serrurerie</span>'
            + '</span>'
            + '<span class="n-ann-vt">Dépannage et maintenance</span>'
            + '<span class="n-ann-vs">Voir l\'annuaire <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
          + '<div class="n-ann-side">'
            + '<div class="n-col-title">Pour les hôtes</div>'
            + '<a href="/trouver-un-pro" class="n-ann-need"><i class="ph-bold ph-paper-plane-tilt"></i><span><b>Décrire mon besoin</b><small>Les pros viennent à toi</small></span></a>'
            + '<div class="n-col-title n-ann-t2">Pour les pros</div>'
            + '<a href="/devenir-photographe-lcd"><i class="ph ph-camera"></i>Devenir photographe ou vidéaste</a>'
            + '<a href="/devenir-prestataire-menage-lcd"><i class="ph ph-sparkle"></i>Devenir équipe de ménage</a>'
            + '<a href="/devenir-prestataire-depannage-lcd"><i class="ph ph-wrench"></i>Devenir pro du dépannage</a>'
            + '<a href="/tarifs#photographes"><i class="ph ph-tag"></i>Tarifs des fiches</a>'
            + '<a href="/chiffres"><i class="ph ph-chart-line-up"></i>La visibilité en chiffres</a>'
          + '</div>'
        + '</div>'
      + '</li>'

      /* ── Pour qui : deux familles + bandeau Driing (proposition A, 13/10/2026) ── */
      + '<li class="n-drop">'
        + '<button class="n-btn" aria-haspopup="true" aria-expanded="false">Pour qui ' + CARET + '</button>'
        + '<div class="n-mega n-mega-pq">'
          + '<div class="n-pq-cols">'
            + '<div class="n-pq-col">'
              + '<div class="n-col-title">Tu loues</div>'
              + '<a href="/pour-qui/gites"><i class="ph ph-tree-evergreen"></i><span><b>Gîtes</b><small>Remplir le calendrier, plus de direct</small></span></a>'
              + '<a href="/pour-qui/chambres-dhotes"><i class="ph ph-house-line"></i><span><b>Chambres d\'hôtes</b><small>Visibilité Google et réservations directes</small></span></a>'
              + '<a href="/pour-qui/conciergeries"><i class="ph ph-buildings"></i><span><b>Conciergeries</b><small>Gérer plusieurs logements sans s\'éparpiller</small></span></a>'
              + '<a href="/photographe-hotel"><i class="ph ph-bed"></i><span><b>Hôtels et résidences</b><small>Trouver un photographe qui connaît l\'hôtellerie</small></span></a>'
              + '<a href="/pour-qui/investisseurs"><i class="ph ph-chart-line-up"></i><span><b>Investisseurs</b><small>Estimer un bien avant d\'acheter</small></span></a>'
            + '</div>'
            + '<div class="n-pq-col">'
              + '<div class="n-col-title">Tu travailles pour les hôtes</div>'
              + '<a href="/pour-qui/photographes"><i class="ph ph-camera"></i><span><b>Photographes & vidéastes</b><small>Une fiche vue par les hôtes de ta ville</small></span></a>'
              + '<a href="/pour-qui/menage"><i class="ph ph-sparkle"></i><span><b>Équipes de ménage</b><small>Des clients et leur planning, sans commission</small></span></a>'
              + '<a href="/pour-qui/depannage"><i class="ph ph-wrench"></i><span><b>Dépannage et maintenance</b><small>Les pannes des hôtes, même urgentes</small></span></a>'
            + '</div>'
          + '</div>'
          + '<div class="n-svc3-bar">'
            + '<p><b>Membre Driing ?</b> Ton accès à l\'app est inclus.</p>'
            + '<span class="n-svc3-act">'
              + '<a href="/tarifs" class="n-svc3-tar"><i class="ph ph-tag"></i>Voir les tarifs</a><a href="/pour-qui/membres-driing" class="n-svc3-cta">Voir mes avantages <i class="ph-bold ph-arrow-right"></i></a>'
            + '</span>'
          + '</div>'
        + '</div>'
      + '</li>'

      /* ── Ressources : derniers articles, Partenaires, liens rangés, Le Check-in (13/10/2026) ── */
      + '<li class="n-drop n-drop-res">'
        + '<button class="n-btn" aria-haspopup="true" aria-expanded="false">Ressources ' + CARET + '</button>'
        + '<div class="n-mega n-mega-res">'
          + '<div class="n-res-top">'
            + '<div class="n-res-news-list">'
              + '<div class="n-res-hd">'
                + '<a href="/blog" class="n-res-h"><i class="ph-bold ph-newspaper"></i>Derniers articles</a>'
                + '<a href="/blog" class="n-res-all">Tout le blog <i class="ph-bold ph-arrow-right"></i></a>'
              + '</div>'
              + '<div class="n-res-arts" data-derniers><span class="n-res-skel"></span><span class="n-res-skel"></span><span class="n-res-skel"></span><span class="n-res-skel"></span></div>'
            + '</div>'
            + '<a href="/partenaires" class="n-res-card n-res-part">'
              + '<span class="n-res-ico"><i class="ph-bold ph-handshake"></i></span>'
              + '<i class="ph ph-handshake n-res-deco"></i>'
              + '<span class="n-res-t">Partenaires</span>'
              + '<span class="n-res-d">Outils recommandés et offres pour les membres.</span>'
            + '</a>'
            + '<div class="n-res-more">'
              + '<div class="n-col-title">Pour apprendre</div>'
              + '<a href="/services/guides-lcd"><i class="ph ph-books"></i>Guides LCD</a>'
              + '<a href="/services/actualites"><i class="ph ph-megaphone"></i>Actualités LCD</a>'
              + '<a href="/partenaires#comparatifs"><i class="ph ph-scales"></i>Comparatifs outils</a>'
              + '<a href="/lexique-lcd"><i class="ph ph-book-open"></i>Lexique LCD</a>'
              + '<div class="n-col-title n-res-t2">Me connaître</div>'
              + '<a href="/qui-suis-je"><i class="ph ph-user-circle"></i>Qui suis-je</a>'
              + '<a href="/contact"><i class="ph ph-envelope"></i>Contact</a>'
            + '</div>'
          + '</div>'
          + '<div class="n-svc3-bar">'
            + '<p><b>Le Check-in</b> : une lettre par mois, ce qui change, un outil, un bon plan.</p>'
            + '<span class="n-svc3-act">'
              + '<a href="/blog" class="n-svc3-tar"><i class="ph ph-article"></i>Tout le blog</a><a href="/#contact" class="n-svc3-cta">M\'inscrire à la lettre <i class="ph-bold ph-arrow-right"></i></a>'
            + '</span>'
          + '</div>'
        + '</div>'
      + '</li>'

      /* ── Tarifs : une carte par offre, colonne Offres / Aide, places Fondateur en direct (13/10/2026) ── */
      + '<li class="n-drop n-drop-wide n-drop-tar">'
        + '<button class="n-btn" aria-haspopup="true" aria-expanded="false">Tarifs ' + CARET + '</button>'
        + '<div class="n-mega n-mega-tar">'
          + '<div class="n-tar-top">'
          + '<a href="/tarifs#hote" class="n-tar-card n-tar-hote">'
            + '<span class="n-tar-vis">'
              + '<span class="n-tar-row"><i class="ph-bold ph-file-text"></i>Contrat<b>Signé</b></span>'
              + '<span class="n-tar-row"><i class="ph-bold ph-sparkle"></i>Ménage<b>Planifié</b></span>'
              + '<span class="n-tar-row"><i class="ph-bold ph-identification-card"></i>Fiche police<b>Prête</b></span>'
            + '</span>'
            + '<span class="n-tar-foot"><span class="n-tar-t">Plateforme hôte</span><span class="n-tar-s">Gratuit pour commencer, Standard à l\'année</span></span>'
          + '</a>'
          + '<a href="/tarifs#photographes" class="n-tar-card n-tar-photo">'
            + '<span class="n-tar-vis">'
              + '<span class="n-tar-grid"><i></i><i></i><i></i><i></i><i></i><i></i></span>'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-link"></i>Ton site<b>Dofollow</b></span>'
            + '</span>'
            + '<span class="n-tar-foot"><span class="n-tar-t">Photographes & vidéastes</span><span class="n-tar-s">Ta fiche à l\'année, sans commission</span></span>'
          + '</a>'
          + '<a href="/tarifs#menage" class="n-tar-card n-tar-menage">'
            + '<span class="n-tar-vis">'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-check-circle"></i>Chambres<b>Fait</b></span>'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-check-circle"></i>Linge<b>Fait</b></span>'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-calendar-check"></i>Planning<b>À jour</b></span>'
            + '</span>'
            + '<span class="n-tar-foot"><span class="n-tar-t">Équipes de ménage</span><span class="n-tar-s">Ta fiche à l\'année, sans commission</span></span>'
          + '</a>'
          + '<a href="/tarifs#depannage" class="n-tar-card n-tar-dep">'
            + '<span class="n-tar-vis">'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-drop"></i>Fuite<b>Urgent</b></span>'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-key"></i>Serrure<b>24 h</b></span>'
              + '<span class="n-tar-row n-tar-row-dk"><i class="ph-bold ph-file-text"></i>Devis<b>Accepté</b></span>'
            + '</span>'
            + '<span class="n-tar-foot"><span class="n-tar-t">Dépannage et maintenance</span><span class="n-tar-s">Ta fiche à l\'année, sans commission</span></span>'
          + '</a>'
          + '<div class="n-tar-side">'
            + '<div class="n-col-title">Offres</div>'
            + '<a href="/tarifs#hote"><i class="ph ph-seal-check"></i>Membre Fondateur, prix à vie</a>'
            + '<a href="/pour-qui/membres-driing"><i class="ph ph-lightning"></i>Membres Driing : tout inclus</a>'
            + '<div class="n-col-title n-tar-t2">Aide</div>'
            + '<a href="/tarifs#compare"><i class="ph ph-table"></i>Comparer les plans</a>'
            + '<a href="/tarifs#garantie"><i class="ph ph-arrow-counter-clockwise"></i>Remboursé 14 jours</a>'
            + '<a href="/tarifs#faq"><i class="ph ph-question"></i>Questions fréquentes</a>'
          + '</div>'
          + '</div>'
          + '<div class="n-svc3-bar">'
            + '<p><b>Places Fondateur : prix bloqué à vie.</b> <span data-tar-places>Pour les premiers inscrits de chaque offre</span></p>'
            + '<span class="n-svc3-act">'
              + '<a href="/tarifs#compare" class="n-svc3-tar"><i class="ph ph-table"></i>Comparer les plans</a><a href="/tarifs" class="n-svc3-cta">Voir les offres <i class="ph-bold ph-arrow-right"></i></a>'
            + '</span>'
          + '</div>'
        + '</div>'
      + '</li>'

    + '</ul>'
    + '<div class="n-right">'
      + '<button type="button" class="nb-st" id="nb-st" aria-label="Le site en chiffres" aria-expanded="false" aria-controls="nst">'
        + '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20h16"/><path d="M7 16v-4"/><path d="M12 16V7"/><path d="M17 16v-7"/></svg>'
        + '<span class="nb-st-dot"></span>'
      + '</button>'
      + '<a href="https://app.guidhote.fr/ouverture" class="nb-o"><i class="ph ph-user"></i> Mon espace</a>'
      + '<a href="https://app.guidhote.fr/auth/register" class="nb-c">Commencer <i class="ph-bold ph-arrow-right"></i></a>'
    + '</div>'
    + '<button class="hbg" id="hbg" aria-label="Menu" aria-expanded="false" aria-controls="mob"><span></span><span></span><span></span></button>'
    + '<div class="nst" id="nst" role="dialog" aria-label="Le site en chiffres"></div>'
  + '</nav>'

  /* ── MOBILE MENU, ordre identique au desktop ── */
  + '<div class="mob-menu" id="mob">'

    + '<div class="mob-acc" id="acc-sv">'
      + accBtn('ph-squares-four', 'Services', 'Contrats, ménage, simulateurs, formations')
      + '<div class="mob-acc-body">'
        /* Mêmes 4 groupes et mêmes liens que le menu ordinateur (proposition A, 13/10/2026) */
        + '<span class="mob-stitle">Gérer ta location</span>'
        + '<a href="/services/contrats"><i class="ph ph-signature"></i>Contrats & paiements</a>'
        + '<a href="/services/planning-menage"><i class="ph ph-broom"></i>Planning ménage</a>'
        + '<a href="/services/declarations-voyageurs"><i class="ph ph-identification-card"></i>Déclarations voyageurs</a>'
        + '<a href="/services/calendrier"><i class="ph ph-calendar-check"></i>Calendrier & check-list</a>'
        + '<a href="/services/securite"><i class="ph ph-shield-check"></i>Vérifier un voyageur</a>'
        + '<a href="/services" class="mob-sublink">Tous les services <i class="ph-bold ph-arrow-right"></i></a>'
        + '<span class="mob-stitle">Ton annonce Airbnb</span>'
        + '<a href="/services/analyse-annonce-airbnb"><i class="ph ph-star"></i>Analyse gratuite</a>'
        + '<a href="/services/refonte-annonce-airbnb"><i class="ph ph-pencil-simple"></i>Refaire mon annonce</a>'
        + '<a href="/services/creation-annonce-airbnb"><i class="ph ph-plus-circle"></i>Créer mon annonce</a>'
        + '<a href="/annuaires/photographes"><i class="ph ph-camera"></i>Trouver un photographe</a>'
        + '<a href="/services/gmb"><i class="ph ph-map-pin"></i>Fiche Google</a>'
        + '<a href="/blog/categorie/visibilite" class="mob-sublink">Tous les conseils <i class="ph-bold ph-arrow-right"></i></a>'
        + '<span class="mob-stitle">Chiffrer & investir</span>'
        + '<a href="/services/simulateurs/revenus-lcd"><i class="ph ph-trend-up"></i>Estimateur de revenus</a>'
        + '<a href="/services/simulateurs/prix-lcd"><i class="ph ph-tag"></i>Prix par nuit</a>'
        + '<a href="/services/simulateurs/bon-achat"><i class="ph ph-key"></i>Bon achat ou pas</a>'
              + '<a href="/services/simulateurs/rentabilite-location-courte-duree"><i class="ph ph-chart-line-up"></i>Rentabilité LCD</a>'
        + '<a href="/services/simulateurs/fiscalite-micro-bic"><i class="ph ph-currency-eur"></i>Fiscalité micro-BIC</a>'
        + '<a href="/services/simulateurs/taxe-de-sejour"><i class="ph ph-map-pin"></i>Taxe de séjour</a>'
        + '<a href="/services/simulateurs" class="mob-sublink">Tous les simulateurs <i class="ph-bold ph-arrow-right"></i></a>'
        + '<span class="mob-stitle">Apprendre</span>'
        + '<a href="/services/formations"><i class="ph ph-graduation-cap"></i>Formations LCD</a>'
              + '<a href="/formations-obligatoires-hote"><i class="ph ph-certificate"></i>Formations obligatoires</a>'
        + '<a href="/services/guides-lcd"><i class="ph ph-books"></i>Guides LCD</a>'
        + '<a href="/services/entre-hotes"><i class="ph ph-chats-circle"></i>Questions & réponses</a>'
        + '<a href="/sos-hote"><i class="ph ph-lifebuoy"></i>SOS Hôte (urgences)</a>'
        + '<a href="/services/formations" class="mob-sublink">Toutes les formations <i class="ph-bold ph-arrow-right"></i></a>'
      + '</div>'
    + '</div>'

    /* Annuaire : même contenu que le menu ordinateur (proposition C) */
    + '<div class="mob-acc" id="acc-ann">'
      + accBtn('ph-address-book', 'Annuaire', 'Photo, ménage et dépannage')
      + '<div class="mob-acc-body mob-wide">'
        + '<div class="mob-vgrid">'
          + '<a href="/annuaires/photographes" class="mob-vc mob-vc-photo">'
            + '<span class="n-ann-mos" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>'
            + '<span class="mob-vt">Photographes & vidéastes</span>'
            + '<span class="mob-vs">Voir l\'annuaire <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
          + '<a href="/annuaires/menage" class="mob-vc mob-vc-menage">'
            + '<span class="n-ann-chk" aria-hidden="true">'
              + '<span><i class="ph-bold ph-check-circle"></i>Chambres<b>Fait</b></span>'
              + '<span><i class="ph-bold ph-check-circle"></i>Linge<b>Fait</b></span>'
            + '</span>'
            + '<span class="mob-vt">Équipes de ménage</span>'
            + '<span class="mob-vs">Voir l\'annuaire <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
          + '<a href="/annuaires/depannage" class="mob-vc mob-vc-dep">'
            + '<span class="mob-dep-tags" aria-hidden="true"><span><i class="ph-bold ph-drop"></i>Fuite</span><span><i class="ph-bold ph-lightning"></i>Panne</span><span><i class="ph-bold ph-key"></i>Serrure</span><span class="mob-dep-ok"><i class="ph-bold ph-check"></i>Réparé</span></span>'
            + '<span class="mob-vt">Dépannage et maintenance</span>'
            + '<span class="mob-vs">Plombiers, électriciens, serruriers <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
        + '</div>'
        + '<span class="mob-stitle">Pour les hôtes</span>'
        + '<a href="/trouver-un-pro" class="mob-driing">'
          + '<i class="ph-bold ph-paper-plane-tilt"></i>'
          + '<div class="mob-driing-body">'
            + '<span class="mob-driing-name">Décrire mon besoin</span>'
            + '<span class="mob-driing-sub">Les pros près de chez toi viennent à toi</span>'
          + '</div>'
        + '</a>'
        + '<span class="mob-stitle">Pour les pros</span>'
        + '<a href="/devenir-photographe-lcd"><i class="ph ph-camera"></i>Devenir photographe ou vidéaste</a>'
        + '<a href="/devenir-prestataire-menage-lcd"><i class="ph ph-sparkle"></i>Devenir équipe de ménage</a>'
        + '<a href="/devenir-prestataire-depannage-lcd"><i class="ph ph-wrench"></i>Devenir pro du dépannage</a>'
        + '<a href="/tarifs#photographes"><i class="ph ph-tag"></i>Tarifs des fiches</a>'
        + '<a href="/chiffres"><i class="ph ph-chart-line-up"></i>La visibilité en chiffres</a>'
      + '</div>'
    + '</div>'

    + '<div class="mob-acc" id="acc-pq">'
      + accBtn('ph-users-three', 'Pour qui', 'Gîtes, chambres d\'hôtes, conciergeries…')
      + '<div class="mob-acc-body">'
        + '<span class="mob-stitle">Tu loues</span>'
        + '<a href="/pour-qui/gites"><i class="ph ph-tree-evergreen"></i>Gîtes</a>'
        + '<a href="/pour-qui/chambres-dhotes"><i class="ph ph-house-line"></i>Chambres d\'hôtes</a>'
        + '<a href="/pour-qui/conciergeries"><i class="ph ph-buildings"></i>Conciergeries</a>'
        + '<a href="/photographe-hotel"><i class="ph ph-bed"></i>Hôtels et résidences</a>'
        + '<a href="/pour-qui/investisseurs"><i class="ph ph-chart-line-up"></i>Investisseurs</a>'
        + '<span class="mob-stitle">Tu travailles pour les hôtes</span>'
        + '<a href="/pour-qui/photographes"><i class="ph ph-camera"></i>Photographes & vidéastes</a>'
        + '<a href="/pour-qui/menage"><i class="ph ph-sparkle"></i>Équipes de ménage</a>'
        + '<a href="/pour-qui/depannage"><i class="ph ph-wrench"></i>Dépannage et maintenance</a>'
        + '<a href="/pour-qui/membres-driing" class="mob-driing">'
          + '<i class="ph ph-lightning"></i>'
          + '<div class="mob-driing-body">'
            + '<span class="mob-driing-name">Membre Driing ?</span>'
            + '<span class="mob-driing-sub">Ton accès à l\'app est inclus</span>'
          + '</div>'
        + '</a>'
      + '</div>'
    + '</div>'

    + '<div class="mob-acc" id="acc-res">'
      + accBtn('ph-books', 'Ressources', 'Blog, partenaires, guides, lexique')
      + '<div class="mob-acc-body mob-wide">'
        + '<div class="mob-vgrid">'
          + '<a href="/blog" class="mob-vc mob-vc-blog">'
            + '<span class="mob-vc-ico"><i class="ph-bold ph-newspaper"></i></span>'
            + '<span class="mob-vt">Blog</span>'
            + '<span class="mob-vs">Conseils et actus <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
          + '<a href="/partenaires" class="mob-vc mob-vc-part">'
            + '<span class="mob-vc-ico"><i class="ph-bold ph-handshake"></i></span>'
            + '<span class="mob-vt">Partenaires</span>'
            + '<span class="mob-vs">Outils et offres <i class="ph-bold ph-arrow-right"></i></span>'
          + '</a>'
        + '</div>'
        + '<span class="mob-stitle">Pour apprendre</span>'
        + '<a href="/services/guides-lcd"><i class="ph ph-books"></i>Guides LCD</a>'
        + '<a href="/services/actualites"><i class="ph ph-megaphone"></i>Actualités LCD</a>'
        + '<a href="/partenaires#comparatifs"><i class="ph ph-scales"></i>Comparatifs outils</a>'
        + '<a href="/lexique-lcd"><i class="ph ph-book-open"></i>Lexique LCD</a>'
        + '<span class="mob-stitle">Me connaître</span>'
        + '<a href="/qui-suis-je"><i class="ph ph-user-circle"></i>Qui suis-je</a>'
        + '<a href="/contact"><i class="ph ph-envelope"></i>Contact</a>'
        + '<a href="/#contact" class="mob-driing">'
          + '<i class="ph ph-envelope-simple"></i>'
          + '<div class="mob-driing-body">'
            + '<span class="mob-driing-name">Le Check-in</span>'
            + '<span class="mob-driing-sub">Une lettre par mois : ce qui change, un outil, un bon plan</span>'
          + '</div>'
        + '</a>'
      + '</div>'
    + '</div>'

    + '<div class="mob-acc" id="acc-tar">'
      + accBtn('ph-tag', 'Tarifs', 'Gratuit pour commencer, sans carte')
      + '<div class="mob-acc-body mob-wide">'
        + '<a href="/tarifs#hote" class="mob-offer mob-offer-hote"><span class="mob-offer-ic"><i class="ph-bold ph-house-line"></i></span><span class="mob-offer-t"><b>Plateforme hôte</b><small>Gratuit, puis Standard à l\'année</small></span><i class="ph-bold ph-arrow-right mob-offer-go"></i></a>'
        + '<a href="/tarifs#photographes" class="mob-offer mob-offer-photo"><span class="mob-offer-ic"><i class="ph-bold ph-camera"></i></span><span class="mob-offer-t"><b>Photographes & vidéastes</b><small>Ta fiche à l\'année, sans commission</small></span><i class="ph-bold ph-arrow-right mob-offer-go"></i></a>'
        + '<a href="/tarifs#menage" class="mob-offer mob-offer-menage"><span class="mob-offer-ic"><i class="ph-bold ph-sparkle"></i></span><span class="mob-offer-t"><b>Équipes de ménage</b><small>Ta fiche et le planning de tes clients</small></span><i class="ph-bold ph-arrow-right mob-offer-go"></i></a>'
        + '<a href="/tarifs#depannage" class="mob-offer mob-offer-dep"><span class="mob-offer-ic"><i class="ph-bold ph-wrench"></i></span><span class="mob-offer-t"><b>Dépannage et maintenance</b><small>Les demandes des hôtes, même urgentes</small></span><i class="ph-bold ph-arrow-right mob-offer-go"></i></a>'
        + '<span class="mob-stitle">Offres & aide</span>'
        + '<a href="/tarifs#hote"><i class="ph ph-seal-check"></i>Membre Fondateur, prix à vie</a>'
        + '<a href="/pour-qui/membres-driing"><i class="ph ph-lightning"></i>Membres Driing : tout inclus</a>'
        + '<a href="/tarifs#compare"><i class="ph ph-table"></i>Comparer les plans</a>'
        + '<a href="/tarifs#garantie"><i class="ph ph-arrow-counter-clockwise"></i>Remboursé 14 jours</a>'
        + '<a href="/tarifs#faq"><i class="ph ph-question"></i>Questions fréquentes</a>'
      + '</div>'
    + '</div>'


    + '<div class="mob-ctas">'
      + '<a href="https://app.guidhote.fr/ouverture" class="mc-o"><i class="ph ph-user"></i> Mon espace</a>'
      + '<a href="https://app.guidhote.fr/auth/register" class="mc-c">Commencer <i class="ph-bold ph-arrow-right"></i></a>'
    + '</div>'

  + '</div>';

  /* ── INJECTION ── */
  var tmp = document.createElement('div');
  tmp.innerHTML = h;
  var frag = document.createDocumentFragment();
  while (tmp.firstChild) frag.appendChild(tmp.firstChild);
  // Always prepend to body, regardless of where the script tag lives
  // (works for inline body scripts, deferred head scripts, async, etc.)
  // nav:ready : l'accueil attend le menu avant l'entrée du hero (index.html)
  function navReady() { document.dispatchEvent(new Event('nav:ready')) }
  if (document.body) {
    document.body.prepend(frag);
    navReady();
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      document.body.prepend(frag);
      navReady();
    });
  }

  /* ── INTERACTIONS ── */
  document.addEventListener('DOMContentLoaded', function () {
    var nav = document.getElementById('nav');
    /* Filet : la barre apparaît au plus tard après 1,5 s */
    if (nav) setTimeout(function () { nav.classList.remove('n-boot'); }, 1500);
    var hbg = document.getElementById('hbg');
    var mob = document.getElementById('mob');

    /* Scroll shadow */
    window.addEventListener('scroll', function () {
      nav.classList.toggle('sc', window.scrollY > 10);
    }, { passive: true });

    /* Couleur de la barre selon le fond qu'elle survole (07/11/2026) : on lit le fond juste
       sous la barre (là où commence le contenu : derrière elle, beaucoup de pages n'ont que le
       fond clair du body) en 5 points ; fond foncé (vert, photo) = barre blanche, sinon verte. */
    function lum(c) {
      var a = [c.r, c.g, c.b].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    }
    function rgbOf(str) {
      var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,\/]\s*([\d.]+)(%?))?/.exec(str || '');
      if (!m) return null;
      var a = m[4] === undefined ? 1 : parseFloat(m[4]) / (m[5] ? 100 : 1);
      return { r: +m[1], g: +m[2], b: +m[3], a: a };
    }
    /* true = fond foncé, false = fond clair, null = rien trouvé */
    function darkBehind(el) {
      /* Seuls les fonds de section (toute la largeur) comptent : une carte blanche qui passe
         sous la barre (« Trouver un pro » de l'accueil) la faisait clignoter vert puis blanc. */
      var full = window.innerWidth * 0.97;
      for (; el && el.nodeType === 1; el = el.parentElement) {
        if (el !== document.body && el !== document.documentElement && el.getBoundingClientRect().width < full) continue;
        var cs = getComputedStyle(el);
        var c = rgbOf(cs.backgroundColor);
        if (c && c.a >= 0.5) return lum(c) < 0.3;
        var bi = cs.backgroundImage;
        if (bi && bi !== 'none') {
          /* Dégradés : la première couleur bien opaque (les halos transparents sont ignorés) */
          var parts = bi.match(/rgba?\([^)]*\)/g) || [];
          for (var k = 0; k < parts.length; k++) {
            var gc = rgbOf(parts[k]);
            if (gc && gc.a >= 0.5) return lum(gc) < 0.3;
          }
          if (bi.indexOf('url(') > -1) return true;
        }
      }
      return null;
    }
    function applyTheme() {
      if (!document.elementsFromPoint) return;
      var r = nav.getBoundingClientRect(), y = r.bottom + 12, dark = 0, light = 0;
      [0.06, 0.3, 0.5, 0.7, 0.94].forEach(function (f) {
        var els = document.elementsFromPoint(window.innerWidth * f, y);
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          if (e === nav || nav.contains(e) || (e.closest && e.closest('#mob'))) continue;
          if (darkBehind(e)) dark++; else light++;
          break;
        }
      });
      nav.classList.toggle('nv-light', dark > light);
    }
    var themeTick = false;
    function queueTheme() {
      if (themeTick) return;
      themeTick = true;
      requestAnimationFrame(function () { themeTick = false; applyTheme(); });
    }
    /* Bandeau du haut prolongé jusqu'en haut de la page (07/11/2026, Jason : « sur la page
       chiffres il y a une barre blanche tout en haut ») : beaucoup de pages commencent leur
       premier bandeau à 64 px (place de l'ancienne barre) ; au-dessus, le fond clair du body
       se voyait autour de la barre flottante (avant : caché par la bande verte de secours).
       Si le premier bloc visible a son propre fond et commence entre 1 et 140 px, il remonte
       jusqu'en haut (marge négative + même hauteur de plus en haut) : le contenu ne bouge pas. */
    function ownBg(cs) {
      var c = rgbOf(cs.backgroundColor);
      return (c && c.a >= 0.5) || (cs.backgroundImage && cs.backgroundImage !== 'none');
    }
    function fillTop() {
      var el = document.body, sy = window.scrollY || 0;
      for (var depth = 0; depth < 5 && el; depth++) {
        var next = null, kids = el.children;
        for (var i = 0; i < kids.length; i++) {
          var k = kids[i];
          if (k === nav || k.id === 'mob' || /^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(k.tagName)) continue;
          var ks = getComputedStyle(k);
          if (ks.position === 'fixed' || ks.position === 'absolute' || ks.display === 'none') continue;
          if (k.getBoundingClientRect().height < 1) continue;
          next = k; break;
        }
        if (!next) return;
        var cs = getComputedStyle(next), r = next.getBoundingClientRect();
        if (ownBg(cs) && r.width >= window.innerWidth * 0.97) {
          var gap = Math.round(r.top + sy);
          if (gap >= 1 && gap <= 140) {
            next.style.marginTop = (parseFloat(cs.marginTop) - gap) + 'px';
            next.style.paddingTop = (parseFloat(cs.paddingTop) + gap) + 'px';
          }
          return;
        }
        el = next;
      }
    }
    fillTop();
    applyTheme();
    /* Couleur choisie sur la page mise en page (deux images plus tard), puis la barre apparaît */
    requestAnimationFrame(function () { requestAnimationFrame(function () { applyTheme(); nav.classList.remove('n-boot'); }); });
    window.addEventListener('scroll', queueTheme, { passive: true });
    window.addEventListener('resize', queueTheme);
    window.addEventListener('load', queueTheme);

    /* Le site en chiffres : panneau rempli à la première ouverture */
    var st = document.getElementById('nb-st');
    var nst = document.getElementById('nst');
    var stLoaded = false;
    var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    function fmtN(n) { return typeof n === 'number' ? n.toLocaleString('fr-FR') : '-'; }
    function deltaTxt(cur, prev, suffix) {
      if (typeof cur !== 'number' || typeof prev !== 'number' || prev <= 0) return '';
      var p = Math.round((cur - prev) / prev * 100);
      return (p >= 0 ? '+' : '') + p + ' %' + (suffix || '');
    }
    function renderSt(d) {
      var g = d.google || {}, v = d.visitors || {};
      var months = (g.months || []).filter(function (m) { return !m.partial; }).slice(-6);
      var max = Math.max.apply(null, months.map(function (m) { return m.impressions; }).concat([1]));
      var trend = '';
      if (months.length > 1 && months[0].impressions > 0) {
        var x = months[months.length - 1].impressions / months[0].impressions;
        if (x >= 2) trend = 'x' + Math.round(x) + ' depuis ' + MOIS[+months[0].month.slice(5, 7) - 1];
      }
      var tile = function (label, value, em, neutral) {
        return '<div class="nst-c"><span>' + label + '</span><b>' + value + '</b>' + (em ? '<em' + (neutral ? ' class="nst-n"' : '') + '>' + em + '</em>' : '') + '</div>';
      };
      nst.innerHTML =
        '<div class="nst-h"><div><div class="nst-t">Le site en chiffres</div><div class="nst-s">Mis à jour chaque jour</div></div><span class="nst-b">28 derniers jours</span></div>'
        + '<div class="nst-g">'
          + tile('Visiteurs', fmtN(v.last30), deltaTxt(v.last30, v.prev30, ' sur 30 jours'))
          + tile('Vus dans Google', fmtN(g.impressions), deltaTxt(g.impressions, g.prevImpressions))
          + tile('Clics depuis Google', fmtN(g.clicks), deltaTxt(g.clicks, g.prevClicks))
          + tile('Recherches en 1re page', fmtN(g.firstPageCount), typeof g.pagesSeen === 'number' ? 'sur ' + fmtN(g.pagesSeen) + ' pages vues' : '', true)
        + '</div>'
        + (months.length > 1
          ? '<div class="nst-ch"><div class="nst-ch-h" aria-live="polite"><span>Affichages Google par mois</span><b>' + trend + '</b></div>'
            + '<div class="nst-bars">' + months.map(function (m) { return '<i tabindex="0" role="button" aria-label="' + moisLong(m.month) + ' : ' + fmtN(m.impressions) + ' affichages, ' + fmtN(m.clicks) + ' clics" style="height:' + Math.max(4, Math.round(m.impressions / max * 100)) + '%"></i>'; }).join('') + '</div>'
            + '<div class="nst-m">' + months.map(function (m) { return '<span>' + MOIS[+m.month.slice(5, 7) - 1] + '</span>'; }).join('') + '</div>'
            + '<div class="nst-hint"><span class="s">Passe la souris sur un mois pour voir son chiffre.</span><span class="t">Touche un mois pour voir son chiffre.</span></div></div>'
          : '')
        + '<div class="nst-f"><small>Google Search Console et mesures du site</small><a class="nst-go" href="/chiffres">Voir tous les chiffres <i class="ph-bold ph-arrow-right"></i></a></div>';
      stChart(months, trend);
    }
    /* Graphique du panneau : le chiffre du mois s'affiche dans l'en-tête du graphique (pas de bulle
       flottante qui serait coupée ou cacherait les cases), au survol, au toucher ou au clavier. */
    var stPick = function () {};
    function moisLong(m) {
      var L = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
      return L[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
    }
    function stChart(months, trend) {
      var bars = nst.querySelector('.nst-bars'), head = nst.querySelector('.nst-ch-h');
      if (!bars || !head) { stPick = function () {}; return; }
      var bs = bars.children, labs = nst.querySelectorAll('.nst-m span'), cur = -1;
      var fine = window.matchMedia && matchMedia('(hover:hover)').matches;
      /* Espace fine des milliers absente de la police Outfit : espace insécable classique */
      var sp = function (t) { return String(t).replace(/\u202f/g, '\u00a0'); };
      var pick = function (i) {
        cur = i;
        for (var k = 0; k < bs.length; k++) { bs[k].classList.toggle('on', k === i); if (labs[k]) labs[k].classList.toggle('on', k === i); }
        bars.classList.toggle('sel', i >= 0); head.classList.toggle('sel', i >= 0);
        var m = months[i];
        head.innerHTML = m
          ? '<span>' + moisLong(m.month) + '</span><b>' + sp(fmtN(m.impressions)) + ' affichages, ' + sp(fmtN(m.clicks)) + ' clic' + (m.clicks > 1 ? 's' : '') + '</b>'
          : '<span>Affichages Google par mois</span><b>' + trend + '</b>';
      };
      stPick = pick;
      Array.prototype.forEach.call(bs, function (b, i) {
        if (fine) b.addEventListener('mouseenter', function () { pick(i); });
        /* Au toucher, le focus arrive juste avant le clic : seul un second toucher referme */
        b.addEventListener('click', function (e) { e.stopPropagation(); pick(!fine && cur === i && Date.now() - (b._f || 0) > 400 ? -1 : i); });
        b.addEventListener('focus', function () { b._f = Date.now(); pick(i); });
      });
      if (fine) bars.addEventListener('mouseleave', function () { pick(-1); });
      bars.addEventListener('focusout', function (e) { if (!bars.contains(e.relatedTarget)) pick(-1); });
    }
    function loadSt() {
      nst.innerHTML = '<div class="nst-t">Le site en chiffres</div><p class="nst-msg">Chargement des chiffres…</p>';
      fetch('https://app.guidhote.fr/api/public/chiffres')
        .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
        .then(renderSt)
        .catch(function () {
          stLoaded = false;
          nst.innerHTML = '<div class="nst-t">Le site en chiffres</div><p class="nst-msg">Chiffres indisponibles pour le moment.</p><div class="nst-f"><span></span><a class="nst-go" href="/chiffres">Voir la page des chiffres <i class="ph-bold ph-arrow-right"></i></a></div>';
        });
    }
    function closeSt() {
      if (!nst || !nst.classList.contains('open')) return;
      nst.classList.remove('open');
      st.setAttribute('aria-expanded', 'false');
      stPick(-1);
    }
    if (st && nst) {
      st.addEventListener('click', function (e) {
        e.stopPropagation();
        if (nst.classList.contains('open')) { closeSt(); return; }
        if (mob && mob.classList.contains('open') && hbg) hbg.click();
        nst.classList.add('open');
        st.setAttribute('aria-expanded', 'true');
        if (!stLoaded) { stLoaded = true; loadSt(); }
      });
      nst.addEventListener('click', function (e) { e.stopPropagation(); stPick(-1); });
      document.addEventListener('click', closeSt);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSt(); });
      if (hbg) hbg.addEventListener('click', closeSt);
    }

    /* Ferme tous les accordéons mobile */
    function closeAccordions() {
      document.querySelectorAll('.mob-acc.open').forEach(function (acc) {
        acc.classList.remove('open');
        acc.querySelector('.mob-acc-btn').setAttribute('aria-expanded', 'false');
      });
    }

    /* Ouverture / fermeture du menu mobile. La page derrière est bloquée
       pendant l'ouverture ; à la fermeture le menu est vraiment masqué
       (avant : un lien d'ancre sur la même page laissait un menu invisible
       qui captait les clics). */
    function openMob() {
      mob.style.display = 'flex';
      mob.offsetHeight; /* force reflow pour déclencher la transition */
      mob.classList.add('open');
      hbg.classList.add('open');
      hbg.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('mob-lock');
      /* Barre du navigateur du téléphone de la couleur du menu ouvert */
      var tc = document.querySelector('meta[name="theme-color"]');
      if (tc) { if (tc.dataset.base == null) tc.dataset.base = tc.content; tc.content = nav.classList.contains('nv-light') ? '#ffffff' : '#003329'; }
    }
    function closeMob() {
      if (!mob.classList.contains('open')) return;
      mob.classList.remove('open');
      hbg.classList.remove('open');
      hbg.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('mob-lock');
      var tc = document.querySelector('meta[name="theme-color"]');
      if (tc && tc.dataset.base != null) tc.content = tc.dataset.base;
      setTimeout(function () {
        if (!mob.classList.contains('open')) { mob.style.display = ''; closeAccordions(); mob.scrollTop = 0; }
      }, 220);
    }

    hbg.addEventListener('click', function (e) {
      e.stopPropagation();
      if (mob.classList.contains('open')) closeMob(); else openMob();
    });

    /* Fermer au clic extérieur */
    document.addEventListener('click', function (e) {
      if (mob.classList.contains('open') && !mob.contains(e.target) && !hbg.contains(e.target)) closeMob();
    });

    /* Fermer mobile au clic d'un lien */
    mob.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMob);
    });

    /* Accordéons mobile : un seul ouvert à la fois, la rubrique ouverte
       remonte en haut du menu. */
    document.querySelectorAll('.mob-acc-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var acc = btn.parentElement;
        var wasOpen = acc.classList.contains('open');
        document.querySelectorAll('.mob-acc.open').forEach(function (other) {
          if (other === acc) return;
          var body = other.querySelector('.mob-acc-body');
          body.style.transition = 'none';
          other.classList.remove('open');
          other.querySelector('.mob-acc-btn').setAttribute('aria-expanded', 'false');
          body.offsetHeight;
          body.style.transition = '';
        });
        acc.classList.toggle('open', !wasOpen);
        btn.setAttribute('aria-expanded', String(!wasOpen));
        if (!wasOpen) {
          var top = acc.offsetTop - 6;
          if (Math.abs(mob.scrollTop - top) > 4) {
            try { mob.scrollTo({ top: top, behavior: 'smooth' }); } catch (_) { mob.scrollTop = top; }
          }
        }
      });
    });

    /* Mega menu desktop, toggle au clic (touch/clavier) */
    document.querySelectorAll('.n-drop').forEach(function (drop) {
      drop.querySelector('.n-btn').addEventListener('click', function (e) {
        e.stopPropagation();
        var wasOpen = drop.classList.contains('open');
        document.querySelectorAll('.n-drop').forEach(function (d) { d.classList.remove('open'); });
        if (!wasOpen) drop.classList.add('open');
      });
    });
    document.addEventListener('click', function () {
      document.querySelectorAll('.n-drop.open').forEach(function (d) { d.classList.remove('open'); });
    });

    /* Ressources : les 4 derniers articles, chargés à la première ouverture
       du menu (derniers-articles.json, écrit au build par
       scripts/build-derniers-articles.mjs). */
    var derniersBox = document.querySelector('[data-derniers]');
    var derniersAsked = false;
    function loadDerniers() {
      if (derniersAsked || !derniersBox) return;
      derniersAsked = true;
      fetch('/derniers-articles.json').then(function (r) {
        if (!r.ok) throw new Error('http');
        return r.json();
      }).then(function (list) {
        if (!Array.isArray(list) || !list.length) throw new Error('vide');
        derniersBox.textContent = '';
        list.slice(0, 4).forEach(function (art) {
          if (!art || typeof art.u !== 'string' || art.u.indexOf('/blog/') !== 0) return;
          var a = document.createElement('a');
          a.href = art.u;
          var d = document.createElement('small');
          d.textContent = art.d || '';
          var t = document.createElement('span');
          t.textContent = art.t || '';
          a.appendChild(d); a.appendChild(t);
          derniersBox.appendChild(a);
        });
      }).catch(function () {
        derniersBox.innerHTML = '<p>Conseils, stratégies et actus pour les hôtes, un article tous les 2 jours.</p>';
      });
    }
    var resDrop = document.querySelector('.n-drop-res');
    if (resDrop) {
      ['mouseenter', 'focusin', 'touchstart', 'click'].forEach(function (ev) {
        resDrop.addEventListener(ev, loadDerniers, { passive: true });
      });
    }

    /* Tarifs : places Fondateur restantes, lues à la première ouverture du menu
       (/api/founder-seats de l'app pour les hôtes, /api/annuaire-places pour
       les pros, en cache 5 min côté serveur). */
    var tarPlaces = document.querySelector('[data-tar-places]');
    var tarAsked = false;
    function loadTarPlaces() {
      if (tarAsked || !tarPlaces) return;
      tarAsked = true;
      var get = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
      Promise.all([get('https://app.guidhote.fr/api/founder-seats'), get('/api/annuaire-places')]).then(function (res) {
        var h = res[0] && typeof res[0].remaining === 'number' ? res[0].remaining : null;
        var p = res[1] && typeof res[1].photographers === 'number' ? res[1].photographers : null;
        var c = res[1] && typeof res[1].cleaners === 'number' ? res[1].cleaners : null;
        var d = res[1] && typeof res[1].depannage === 'number' ? res[1].depannage : null;
        var parts = [];
        if (h) parts.push(h + ' place' + (h > 1 ? 's' : '') + ' hôtes');
        if (p) parts.push(p + ' photographe' + (p > 1 ? 's' : ''));
        if (c) parts.push(c + ' équipe' + (c > 1 ? 's' : '') + ' de ménage');
        if (d) parts.push(d + ' pro' + (d > 1 ? 's' : '') + ' du dépannage');
        if (parts.length) tarPlaces.textContent = 'Encore ' + parts.join(' · ');
      });
    }
    var tarDrop = document.querySelector('.n-drop-tar');
    if (tarDrop) {
      ['mouseenter', 'focusin', 'touchstart', 'click'].forEach(function (ev) {
        tarDrop.addEventListener(ev, loadTarPlaces, { passive: true });
      });
    }

    /* Échap */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.n-drop.open').forEach(function (d) { d.classList.remove('open'); });
        closeMob();
      }
    });

    /* Lien actif */
    var path = window.location.pathname;
    document.querySelectorAll('.n-mega a[href], .n-link[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href && href !== '/' && path.startsWith(href)) a.classList.add('active');
    });
  });
}());

/* Ping léger "page vue" pour le compteur en direct + canal d'acquisition
   (admin). Une ligne par navigation, pas de dédup (sert à mesurer
   l'activité récente). session_id généré une fois par onglet, pas de
   cookie, aucune IP/UA stockée côté serveur. Fail-silent : ne doit
   jamais bloquer ni ralentir l'affichage de la page. */
(function () {
  if (window.__jmVisitSent) return;
  window.__jmVisitSent = true;
  try {
    var KEY = 'jm_sid';
    var sid = sessionStorage.getItem(KEY);
    if (!sid) {
      sid = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(KEY, sid);
    }
    var params = new URLSearchParams(window.location.search);
    /* Identifiant de cette vue de page : sert à y rattacher le temps passé */
    var vid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
      });
    /* Facebook ajoute fbclid à ses liens sortants mais son navigateur intégré
       ne transmet souvent pas d'origine : sans ça, ces visites passaient en « direct ». */
    var fbclid = params.get('fbclid');
    var utmSource = params.get('utm_source') || (fbclid ? 'facebook' : '');
    var utmMedium = params.get('utm_medium') || (fbclid ? 'social' : '');
    var utmCampaign = params.get('utm_campaign') || '';
    var payload = JSON.stringify({
      visit_id: vid,
      session_id: sid,
      path: window.location.pathname,
      referrer: document.referrer || '',
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
    });

    /* Provenance des inscriptions (10/10/2026) : point d'entrée de la visite
       (source, campagne, site d'origine, première page), gardé le temps de
       l'onglet. Ajouté aux liens vers l'inscription de l'app et envoyé par les
       formulaires d'inscription des pros. Jamais le parcours sur le site. */
    /* 22/12/2026 : gardé 30 jours (localStorage) au lieu du temps de l'onglet :
       une personne venue par Google qui revient plus tard en tapant l'adresse
       passait en « accès direct ». Mêmes règles que shouldReplaceAcquisition
       (jason-app/lib/acquisition/rules.ts) : première origine connue gardée,
       remplacée par une origine connue si l'ancienne n'en avait pas, ou par un
       lien suivi (campagne). */
    var ACQ_MAX = 30 * 86400000;
    var acq = null;
    try { acq = JSON.parse(localStorage.getItem('jm_acq') || sessionStorage.getItem('jm_acq') || 'null'); } catch (err) { acq = null; }
    if (acq && !(acq.at && Date.now() - Date.parse(acq.at) <= ACQ_MAX)) acq = null;
    var refHost = '';
    try { refHost = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (err) { refHost = ''; }
    if (/(^|\.)(guidhote\.fr|jasonmarinho\.com)$/.test(refHost)) refHost = ''; // ancien-domaine
    var saveAcq = function (a) { try { localStorage.setItem('jm_acq', JSON.stringify(a)); } catch (err) { /* stockage refusé */ } };
    /* Arrivée depuis l'app (choix du profil sur la page d'inscription) : la provenance suit */
    if (params.get('acq_t')) {
      acq = { source: params.get('acq_s') || '', medium: params.get('acq_m') || '', campaign: params.get('acq_c') || '', ref: params.get('acq_r') || '', landing: params.get('acq_l') || '', at: params.get('acq_t') };
      saveAcq(acq);
    } else {
      var nextAcq = { source: utmSource, medium: utmMedium, campaign: utmCampaign, ref: refHost, landing: window.location.pathname, at: new Date().toISOString() };
      var knownNext = !!(utmSource || refHost), knownPrev = !!(acq && (acq.source || acq.ref));
      if (!acq || (knownNext && !knownPrev) || (utmCampaign && !acq.campaign)) { acq = nextAcq; saveAcq(acq); }
    }
    window.__jmAcq = acq;
    document.addEventListener('click', function (e) {
      try {
        /* Tous les liens vers l'app (22/12/2026 : accueil, simulateurs et
           connexion mènent aussi à « Créer un compte »), sauf ses API */
        var a = e.target && e.target.closest ? e.target.closest('a[href*="app.guidhote.fr"]') : null;
        if (!a || !acq) return;
        var u = new URL(a.href);
        if (u.hostname !== 'app.guidhote.fr' || u.pathname.indexOf('/api/') === 0 || u.searchParams.has('acq_t')) return;
        [['acq_s', 'source'], ['acq_m', 'medium'], ['acq_c', 'campaign'], ['acq_r', 'ref'], ['acq_l', 'landing'], ['acq_t', 'at']].forEach(function (p) {
          if (acq[p[1]]) u.searchParams.set(p[0], acq[p[1]]);
        });
        a.href = u.toString();
      } catch (err) { /* fail-silent */ }
    }, true);
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/track/visit', new Blob([payload], { type: 'application/json' }));
    } else {
      fetch('/api/track/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(function () {});
    }

    /* Temps passé sur la page (onglet visible seulement), envoyé quand on
       la quitte ou qu'on change d'onglet : le total remplace le précédent. */
    var shownAt = document.visibilityState === 'visible' ? Date.now() : 0;
    var spent = 0, lastSent = 0;
    /* Vitesse réelle (29/12/2026) : temps avant que le contenu principal soit
       visible (LCP), un nombre joint au temps passé. Page ouverte dans un
       onglet caché : pas de mesure (elle serait fausse). Navigateur sans
       cette mesure (anciens iPhone) : rien n'est envoyé. */
    var lcp = 0;
    try {
      if (shownAt && window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).indexOf('largest-contentful-paint') >= 0) {
        new PerformanceObserver(function (l) {
          l.getEntries().forEach(function (e) { lcp = Math.round(e.startTime); });
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      }
    } catch (err) { /* fail-silent */ }
    var sendLeave = function () {
      if (shownAt) { spent += Date.now() - shownAt; shownAt = 0; }
      var secs = Math.round(spent / 1000);
      if (secs < 1 || secs === lastSent) return;
      lastSent = secs;
      var b = JSON.stringify({ visit_id: vid, seconds: Math.min(secs, 3600), lcp: lcp > 0 && lcp < 60000 ? lcp : undefined });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track/leave', new Blob([b], { type: 'application/json' }));
    };
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') sendLeave();
      else shownAt = Date.now();
    });
    window.addEventListener('pagehide', sendLeave);

    /* Clics sortants sur les liens affiliés/partenaires (rel="sponsored") :
       une ligne par clic, pour savoir quelles pages envoient des clients. */
    document.addEventListener('click', function (e) {
      try {
        var a = e.target && e.target.closest ? e.target.closest('a[rel~="sponsored"]') : null;
        if (!a || !a.href) return;
        var body = JSON.stringify({ session_id: sid, path: window.location.pathname, url: a.href });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/track/click', new Blob([body], { type: 'application/json' }));
        } else {
          fetch('/api/track/click', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
        }
      } catch (err) { /* fail-silent */ }
    }, true);

    /* Passage vers Driing (15/11/2026, demande de Jason) : chaque lien vers
       driing.co part avec utm_source=guidhote.fr, utm_medium=site et
       utm_campaign=<page de départ>, pour que le CRM Driing sache de quelle
       page vient le visiteur, et le clic est compté chez nous (partenaire
       « driing » de la page Visibilité). */
    document.addEventListener('click', function (e) {
      try {
        var a = e.target && e.target.closest ? e.target.closest('a[href*="driing.co"]') : null;
        if (!a || !a.href) return;
        var u = new URL(a.href);
        if (!/(^|\.)driing\.co$/i.test(u.hostname)) return;
        if (!u.searchParams.has('utm_source')) {
          var page = window.location.pathname.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 80) || 'accueil';
          u.searchParams.set('utm_source', 'guidhote.fr');
          u.searchParams.set('utm_medium', 'site');
          u.searchParams.set('utm_campaign', page);
          a.href = u.toString();
        }
        if (a.getAttribute('rel') && /\bsponsored\b/.test(a.getAttribute('rel'))) return;
        var body = JSON.stringify({ session_id: sid, path: window.location.pathname, url: a.href });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/track/click', new Blob([body], { type: 'application/json' }));
        } else {
          fetch('/api/track/click', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
        }
      } catch (err) { /* fail-silent */ }
    }, true);
  } catch (e) { /* fail-silent */ }
}());

/* ── Réveil de l'app avant le clic sur « Mon espace » (30/09/2026) ──
   Sur l'offre Vercel gratuite, la fonction qui rend les pages de
   app.guidhote.fr s'endort quand personne ne s'en sert : le premier
   appel coûtait jusqu'à 1 s de plus. On ouvre la connexion tôt, on réveille
   l'app au survol (ou au toucher) d'un lien vers elle, et dès le chargement
   pour un membre qui a déjà cliqué sur « Mon espace » (au plus toutes les
   5 min). Aucune donnée envoyée. */
(function () {
  if (window.__jmAppWarm) return;
  window.__jmAppWarm = true;
  try {
    var APP = 'https://app.guidhote.fr';
    var head = document.head || document.getElementsByTagName('head')[0];
    var pc = document.createElement('link');
    pc.rel = 'preconnect'; pc.href = APP;
    head.appendChild(pc);

    var done = false;
    function warm() {
      if (done) return;
      done = true;
      try {
        var last = Number(sessionStorage.getItem('jm-app-warm') || 0);
        if (Date.now() - last < 5 * 60 * 1000) return;
        sessionStorage.setItem('jm-app-warm', String(Date.now()));
      } catch (e) { /* stockage bloqué : on réveille quand même */ }
      try { fetch(APP + '/reveil', { mode: 'no-cors', credentials: 'omit', cache: 'no-store', keepalive: true }).catch(function () {}); } catch (e) {}
    }
    function appLink(t) {
      var a = t && t.closest ? t.closest('a[href^="' + APP + '"]') : null;
      return a;
    }
    function onIntent(e) { if (appLink(e.target)) warm(); }
    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('touchstart', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    document.addEventListener('click', function (e) {
      var a = appLink(e.target);
      if (a && (a.href.indexOf('/dashboard') !== -1 || a.href.indexOf('/ouverture') !== -1)) { try { localStorage.setItem('jm-membre', '1'); } catch (err) {} }
    }, true);

    var membre = false;
    try { membre = localStorage.getItem('jm-membre') === '1'; } catch (e) {}
    if (membre) (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(warm);
  } catch (e) { /* fail-silent */ }
}());

/* ── Black Friday Lodgify (code JASON65, mail de Lodgify du 30/10/2026) ──
   -65 % sur Professional et Ultimate en annuel ou 2 ans, nouveaux clients,
   du 12/11 au 12/12/2026. Annoncé dès maintenant, actif à partir du 12/11,
   retiré seul après le 12/12. Les ventes passent par le lien affilié, pas
   par le code : le bouton porte toujours le lien. Encart posé avant la
   première mention du code Lodgify JASON15 de la page (pas celle de LegalPlace). */
(function () {
  try {
    var now = Date.now();
    var DEBUT = Date.parse('2026-11-12T00:00:00+01:00');
    var FIN = Date.parse('2026-12-13T00:00:00+01:00');
    if (now >= FIN) return;
    var actif = now >= DEBUT;
    var LIEN = 'https://www.lodgify.com/fr/tarifs/?afmc=uhp';
    function pose() {
      if (document.getElementById('bf-lodgify')) return;
      // Catalogue /partenaires : la carte Lodgify affiche le code du moment
      if (actif) document.querySelectorAll('.mk-card,.pa-c').forEach(function (c) {
        var o = c.querySelector('.mk-offre,.pa-o');
        if (o && c.textContent.indexOf('Lodgify') !== -1 && o.textContent.indexOf('JASON15') !== -1) { o.textContent = '-65 % avec JASON65 (Black Friday)'; o.title = '-65 % avec JASON65, jusqu\u2019au 12 décembre'; }
      });
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var cible = null, n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue.indexOf('JASON15') === -1) continue;
        var bloc = n.parentElement && n.parentElement.closest('p,li,div,section,aside,article');
        if (!bloc || bloc.closest('#nav,#mob,footer,.bf-skip')) continue;
        var t = bloc.textContent;
        if (t.indexOf('Lodgify') === -1 && location.pathname.indexOf('lodgify') === -1) continue;
        if (t.indexOf('LegalPlace') !== -1) continue;
        cible = bloc; break;
      }
      if (!cible) return;
      var box = document.createElement('aside');
      box.id = 'bf-lodgify';
      box.setAttribute('aria-label', 'Offre Black Friday Lodgify');
      box.style.cssText = 'margin:0 0 18px;padding:16px 18px;border-radius:16px;background:#FFF4D2;border:1px solid #F2E2A8;color:#4A4022;font-family:Outfit,Outfit Fallback,system-ui,sans-serif;font-size:14.5px;line-height:1.55;text-align:left;display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px';
      var txt = actif
        ? '<strong style="color:#0F1A0D">Black Friday Lodgify : -65 % avec le code JASON65</strong>, jusqu’au 12 décembre. Sur les abonnements Professional et Ultimate en annuel ou 2 ans, pour les nouveaux clients. Ajoute le code au paiement.'
        : '<strong style="color:#0F1A0D">Black Friday Lodgify : -65 % avec le code JASON65</strong>, du 12 novembre au 12 décembre. Sur les abonnements Professional et Ultimate en annuel ou 2 ans, pour les nouveaux clients. D’ici là, le code JASON15 reste valable.';
      var btn = actif
        ? '<span style="display:flex;flex-direction:column;gap:4px;align-items:flex-start"><a href="' + LIEN + '" target="_blank" rel="sponsored noopener" style="display:inline-flex;align-items:center;height:42px;padding:0 16px;border-radius:10px;background:#0F1A0D;color:#fff;font-weight:600;text-decoration:none">Profiter de l’offre</a><span style="font-size:12px;color:#6B5F3A">Lien affilié</span></span>'
        : '';
      box.innerHTML = '<span style="flex:none;padding:4px 10px;border-radius:99px;background:#FFD56B;color:#3D2E00;font-size:12px;font-weight:600">' + (actif ? 'Black Friday' : 'Bientôt') + '</span><span style="flex:1 1 280px;min-width:0">' + txt + '</span>' + btn;
      cible.parentNode.insertBefore(box, cible);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pose); else pose();
  } catch (e) { /* fail-silent */ }
}());

/* ── Offres partenaires datées (Black Week JD2M, Black Friday Shine) ──
   Chaque offre s'affiche entre `du` et `au` (heure de Paris), puis disparaît
   seule. Pendant l'offre : texte de la carte du catalogue /partenaires et de la
   tuile de l'accueil changé, encart posé avant chaque encadré du partenaire
   dans les articles (`box`). `lien` : lien de l'offre ; `lienPromo`, s'il est
   rempli, remplace le lien habituel (`lienNormal`, repéré par son numéro
   d'affilié) dans toute la page pendant l'offre, et le lien habituel revient
   seul ensuite (Shine l'exige dès la fin de l'offre).
   Les pages /partenaires/<nom> ont leur propre affichage (champ bf de
   scripts/data/partenaires-pages.mjs) ; l'accueil a sa diapo (data-du / data-au).
   - JD2M (e-mail Affilae reçu le 25/11/2026) : 1 année achetée, la 2e offerte,
     offres Essentielle et Intégrale (hors Prestige), nouveaux clients, payée
     jusqu'au 30/11/2026 inclus.
   - Shine (e-mail de Thibaut, Affilae, 25/11/2026) : nouveaux comptes Start
     3 mois offerts, Plus 4 mois, Business 6 mois, jusqu'au 30/11 23:59:59. */
(function () {
  try {
    var PROMOS = [
      {
        nom: 'JD2M', du: '2026-11-23T00:00:00+01:00', au: '2026-12-01T00:00:00+01:00', etiquette: 'Black Week', box: '.aff-jd2m',
        offre: '2e année offerte (Black Week)', titre: '1 année achetée, la 2e offerte, jusqu’au 30 novembre',
        texte: '<strong style="color:#0F1A0D">JD2M : 1 année achetée, la 2e offerte</strong>, jusqu’au 30 novembre. Tu souscris pour l’année fiscale 2026 au tarif habituel, l’année 2027 t’est offerte. Offres Essentielle et Intégrale, nouveaux clients.',
        lien: 'https://www.jedeclaremonmeuble.com/offres-comptabilite-lmnp/?utm_source=affilae&utm_campaign=partenariat&utm_content=244&ae=244'
      },
      {
        nom: 'Shine', du: '2026-11-25T00:00:00+01:00', au: '2026-12-01T00:00:00+01:00', etiquette: 'Black Friday', box: '.aff-shine',
        offre: 'Jusqu’à 6 mois offerts (Black Friday)', titre: 'Compte pro Shine : jusqu’à 6 mois offerts, jusqu’au 30 novembre',
        texte: '<strong style="color:#0F1A0D">Black Friday Shine : jusqu’à 6 mois offerts</strong> sur ton compte pro, jusqu’au 30 novembre. Start : 3 mois offerts, Plus : 4 mois, Business : 6 mois. Pour les nouveaux comptes.',
        lienNormal: 'ae=2249',
        lienPromo: 'https://www.shine.fr/tarifs-black-week/?cycle=mensuel&utm_source=affiliation&utm_medium=affilae&utm_campaign=jason-marinho&ae=2249', // lien de l'offre (Affilae > Profil > Élément pub > Élément créatif) ; vide = lien habituel
        lien: 'https://www.shine.fr/?utm_source=affiliation&utm_medium=affilae&utm_campaign=jason-marinho&ae=2249'
      }
    ];
    var now = Date.now();
    var actives = PROMOS.filter(function (p) { return now >= Date.parse(p.du) && now < Date.parse(p.au); });
    if (!actives.length) return;
    function pose() {
      actives.forEach(function (p) {
        var lien = p.lienPromo || p.lien;
        if (p.lienPromo && p.lienNormal) document.querySelectorAll('a[href*="' + p.lienNormal + '"]').forEach(function (a) { a.href = p.lienPromo; });
        document.querySelectorAll('.mk-card,.pa-c,.pt').forEach(function (c) {
          var o = c.querySelector('.mk-offre,.pa-o,.pt-o');
          var nom = c.querySelector('h3,b,.mk-nom');
          if (o && nom && nom.textContent.trim() === p.nom && o.getAttribute('data-promo') !== '1') { o.textContent = p.offre; o.title = p.titre; o.setAttribute('data-promo', '1'); }
        });
        document.querySelectorAll(p.box).forEach(function (b) {
          if (b.previousElementSibling && b.previousElementSibling.getAttribute('data-promo-box') === p.nom) return;
          var box = document.createElement('aside');
          box.setAttribute('data-promo-box', p.nom);
          box.setAttribute('aria-label', 'Offre ' + p.etiquette + ' ' + p.nom);
          box.style.cssText = 'margin:18px 0 0;padding:16px 18px;border-radius:16px;background:#FFF4D2;border:1px solid #F2E2A8;color:#4A4022;font-family:Outfit,Outfit Fallback,system-ui,sans-serif;font-size:14.5px;line-height:1.55;text-align:left;display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px';
          box.innerHTML = '<span style="flex:none;padding:4px 10px;border-radius:99px;background:#FFD56B;color:#3D2E00;font-size:12px;font-weight:600">' + p.etiquette + '</span>'
            + '<span style="flex:1 1 280px;min-width:0">' + p.texte + '</span>'
            + '<span style="display:flex;flex-direction:column;gap:4px;align-items:flex-start"><a href="' + lien + '" target="_blank" rel="sponsored noopener" style="display:inline-flex;align-items:center;height:42px;padding:0 16px;border-radius:10px;background:#0F1A0D;color:#fff;font-weight:600;text-decoration:none">Profiter de l’offre</a><span style="font-size:12px;color:#6B5F3A">Lien affilié</span></span>';
          b.parentNode.insertBefore(box, b);
        });
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pose); else pose();
  } catch (e) { /* fail-silent */ }
}());

/* Espaces insécables du français (22/12/2026, Jason : « vérifie les NBSP, les sauts à la ligne »).
   Sur 414 pages, un « : », « ? », « % » ou « € » se retrouvait seul en début de ligne. Les textes
   viennent de dizaines de générateurs : la correction se fait ici, à l'affichage, sur toutes les
   pages, sans toucher au HTML (ni au contenu, ni aux contrôles des injections). Espace insécable
   avant ; ! ? % : » €, après « et entre les milliers (3 900). Pas d'espace fine (U+202F) : absente
   des polices du site, elle s'affichait sans largeur (« 71% »). */
(function () {
  try {
    var SAUT = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE|NOSCRIPT|TEMPLATE)$/;
    function fixe(t) {
      return t
        .replace(/ ([;!?%])/g, '\u00A0$1')
        .replace(/ ([:»€])/g, '\u00A0$1')
        .replace(/« /g, '«\u00A0')
        .replace(/(\d) (\d{3})(?!\d)/g, '$1\u00A0$2');
    }
    function passe(racine) {
      var tw = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, null), n, a = [];
      while ((n = tw.nextNode())) {
        var p = n.parentNode;
        if (!p || SAUT.test(p.nodeName) || p.isContentEditable) continue;
        if (/ [;!?%:»€]|« |\d \d{3}/.test(n.nodeValue)) a.push(n);
      }
      for (var i = 0; i < a.length; i++) { var v = fixe(a[i].nodeValue); if (v !== a[i].nodeValue) a[i].nodeValue = v; }
    }
    function lance() { passe(document.body); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lance); else lance();
    /* contenus ajoutés ensuite (cartes des annuaires, résultats) : une seconde passe après le chargement */
    window.addEventListener('load', function () { setTimeout(lance, 300); });
  } catch (e) { /* fail-silent */ }
}());

// 🔥 LE FEU DE CAMP DE PAPAJOUE
// Les avatars des viewers connectés sur la carte se retrouvent autour du feu, au bord de l'étang.
// Paramètres de l'adresse :
//   ?overlay=1      → pour OBS : pas de boutons, ton avatar n'apparaît pas
//   &fond=0         → fond transparent (seuls les avatars et le feu)
//   &chaine=papajoue→ la chaîne Twitch dont on lit le chat (bulles + commandes !coucou, !pfc…)
//   &texte=0        → les bulles montrent « … » au lieu du message du chat
//   &demo=8         → ajoute 8 avatars de démonstration (pour essayer la scène)
(function () {
  const C = window.CONFIG, A = window.Avatar;
  const Q = new URLSearchParams(location.search);
  const OVERLAY = Q.get("overlay") === "1", FOND = Q.get("fond") !== "0", TEXTE = Q.get("texte") !== "0";
  const CHAINE = (Q.get("chaine") || "papajoue").toLowerCase(), DEMO = Math.min(20, parseInt(Q.get("demo") || "0", 10) || 0);
  const W = 1344, H = 756, T = 2;                     // taille de la scène et des avatars (pixels × 2)
  const AH = 64 * T, AW = 64 * T; // plus large que l'avatar (40) : la place pour les objets penchés en main
  const cv = document.getElementById("scene"), ctx = cv.getContext("2d");
  cv.width = W; cv.height = H;
  if (OVERLAY) document.body.classList.add("overlay");
  if (!FOND) document.body.classList.add("sans-fond");

  // ---------- le décor ----------
  const fond = new Image(); fond.src = "img/feu/campement-eteint.webp?v=2"; // ?v= : oblige le navigateur à reprendre la nouvelle image
  const imgFlammes = new Image(); imgFlammes.src = "img/feu/flammes.webp?v=2"; // 4 images de flamme (Gemini), 148×190 chacune
  const sprites = {};
  const sprite = (nom) => { if (!sprites[nom]) { sprites[nom] = new Image(); sprites[nom].src = "img/sprites/" + nom + ".webp"; } const i = sprites[nom]; return i.complete && i.naturalWidth ? i : null; };
  const FEU = { x: 672, y: 522, rx: 108, ry: 58, ryH: 20 }; // la zone des flammes où l'on ne marche pas (on peut toucher les cailloux)
  const TENTE = { x: 262, y: 428 };
  // 🔥 la taille du feu : 0,5 = des braises (personne autour), 1 = normal, 2 et 3 = on a remis du bois
  // Le même pour tout le monde : on partage {n: niveau atteint, t: heure de la dernière bûche} ; le feu baisse d'un cran toutes les 70 s
  // r = bûches rangées dans la réserve à côté de la tente, v = version (la plus récente gagne)
  let niveauFeu = 1, feuEtat = { n: 1, t: 0, r: 0, v: 0 };
  const RESERVE = { x: 404, y: 432, max: 8 };
  function niveauCalcule() { return Math.max(1, feuEtat.n - Math.floor((Date.now() - feuEtat.t) / 70000)); }
  function reglerFeu(f) {
    if (!f || !((f.v || f.t) > (feuEtat.v || feuEtat.t))) return; // on garde toujours l'état le plus récent
    feuEtat = { n: Math.min(3, Math.max(1, f.n | 0)), t: f.t || 0, r: Math.max(0, Math.min(RESERVE.max, f.r | 0)), v: f.v || f.t };
    if (canal && maPresence) { maPresence.feu = feuEtat; canal.track(maPresence); }
  }
  // celui qui agit calcule le nouvel état et l'envoie à tout le monde
  function changerFeu(modif, x) {
    if (canal && x !== moi && !x.demo) return;
    const f = Object.assign({ n: niveauCalcule(), t: feuEtat.t, r: feuEtat.r }, modif, { v: Date.now() });
    if (canal && x === moi) diffuser({ t: "feu", feu: f }); else reglerFeu(f);
  }
  // 🪵 la réserve de bois : y ranger sa bûche (feu plein) ou en reprendre une
  function reserveBois(c, sens) {
    if (!c) return;
    allerVers(c, RESERVE.x + 34, RESERVE.y + 12, (x) => {
      x.etat = "debout"; x.minuteur = 3; x.sens = -1;
      if (sens > 0 && x.porte === "bois") { x.porte = null; changerFeu({ r: Math.min(RESERVE.max, feuEtat.r + 1) }, x); dire(x, "Rangée dans la réserve ! 🪵", 2.5); son("toc"); }
      else if (sens < 0 && !x.porte) { x.porte = "bois"; x.porteT = 0; changerFeu({ r: Math.max(0, feuEtat.r - 1) }, x); dire(x, "Une bûche de la réserve 🪵", 2.5); son("toc"); }
    });
  }
  // 🌧️ la danse de la pluie… fait venir la pluie (tant que quelqu'un tourne autour du feu)
  let pluie = 0;
  function dessinerPluie(dt) {
    const danse = [...campeurs.values()].filter((c) => c.etat === "ronde").length;
    pluie += ((danse ? Math.min(1, 0.35 + danse * 0.2) : 0) - pluie) * Math.min(1, dt * 0.6);
    if (pluie < 0.02) return;
    ctx.save(); ctx.strokeStyle = "rgba(180,210,255," + (0.45 * pluie) + ")"; ctx.lineWidth = 1.2; ctx.beginPath();
    const n = Math.floor(140 * pluie);
    for (let i = 0; i < n; i++) { const x = (i * 151.7 + tScene * 60) % (W + 60) - 30, y = (i * 73.13 + tScene * 620) % (H + 40) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15); }
    ctx.stroke(); ctx.restore();
  }
  function dessinerReserve() {
    const im = sprite("buche"); if (!im) return;
    const n = feuEtat.r, pos = [[0, 0], [30, 0], [60, 0], [15, -15], [45, -15], [30, -30], [0, -30], [60, -30]];
    for (let k = 0; k < n; k++) ctx.drawImage(im, RESERVE.x - 44 + pos[k][0], RESERVE.y - 18 + pos[k][1], 36, 21);
  }
  function ajouterBuche(c) {
    if (!c || c.porte !== "bois") return;
    const b = bordFeu(angleFeu(c.x, c.y), 1.04);
    allerVers(c, b.x, b.y, (x) => {
      x.porte = null; x.etat = "debout"; x.minuteur = 3;
      // c'est celui qui pose la bûche qui calcule le nouveau feu et l'envoie à tous
      if (!canal || x === moi || x.demo) { changerFeu({ n: Math.min(3, niveauCalcule() + 1), t: Date.now() }, x); }
      dire(x, niveauCalcule() >= 3 ? "Le feu est énorme ! 🔥🔥🔥" : "Et hop, dans le feu ! 🔥", 2.5);
      for (let k = 0; k < 40; k++) flammes.push({ x: FEU.x + hasard(-30, 30), y: FEU.y - 10, vy: -hasard(120, 260), vx: hasard(-40, 40), vie: hasard(0.8, 1.6), t: 0, r: 1.8, etincelle: true });
    });
  }
  const TROUVAILLES = [["J'ai trouvé un cèpe ! 🍄"], ["Des mûres ! Qui en veut ? 🫐", "mures"], ["Juste une pomme de pin… 🌰"], ["Un champignon bizarre… je le jette 😅"], ["Des myrtilles ! J'en ai plein 🫐", "mures"], ["Une jolie plume ! 🪶"]];
  const LIEUX = {
    tente:   { x: 262, y: 428, duree: [8, 14], fin: () => "Ah, bien reposé ! 😴", indice: "zz" },
    herbesG: { x: 110, y: 714, duree: [8, 15], fin: () => choisir(["Bouh ! 😜", "Vous m'aviez vu ? 🙈"]), indice: "herbe" },
    herbesD: { x: 1228, y: 708, duree: [8, 15], fin: () => choisir(["Bouh ! 😜", "Coucou ! 👀"]), indice: "herbe" },
    boisG:   { x: 140, y: 478, duree: [7, 10], fin: () => "Une bûche pour le feu ! 🪵", indice: "hache", bois: true },
    boisD:   { x: 1110, y: 462, duree: [7, 10], fin: () => "Une bûche pour le feu ! 🪵", indice: "hache", bois: true },
    pause:   { x: 34, y: 612, duree: [6, 9], fin: () => choisir(["Ah, ça va mieux ! 😌", "Pause nature terminée 🌿"]) },
    // 🎣 les deux coins de pêche, au fond, de l'autre côté de l'étang : on part par le chemin et on réapparaît tout petit
    pecheG:  { x: 34, y: 612, duree: [7, 7], peche: { x: 470, y: 236, sens: 1 } },
    pecheD:  { x: 1312, y: 606, duree: [7, 7], peche: { x: 842, y: 231, sens: -1 } },
    champi:  { x: 1312, y: 606, duree: [8, 12], fin: (c) => { const tr = TROUVAILLES[hache(c.id + (c.sorties || 0)) % TROUVAILLES.length]; if (tr[1]) setTimeout(() => { c.cuit = tr[1]; c.cuitT = 0; c.minuteur = 999; menuNourriture(c); }, 50); return tr[0]; } }
  };
  const TENTE_BLAGUES = ["{n} dans la tente… ils dorment pas du tout là-dedans 😏", "Euh… ça bouge beaucoup dans cette tente ! 🙈", "Chuuut ! Y en a qui veulent dormir ! 😴", "On entend glousser sous la toile… 🤭", "Qui a éteint la lampe de poche ?! 😳", "Soirée pyjama à {n} ! Pas de bêtises hein 😏", "« Arrête, tu me chatouilles ! » 🙊", "La tente tangue toute seule… 😮", "Pousse-toi, t'as pris toute la couverture ! 🫣", "{n} dans une tente pour deux… coquins ! 😜"];
  function allerLieu(c, nom) {
    const L = LIEUX[nom]; if (!c || !L || occupe(c)) return;
    if (c.cuit) manger(c);
    allerVers(c, L.x, L.y, (x) => { x.etat = "cache"; x.lieu = nom; x.sorties = (x.sorties || 0) + 1; x.minuteur = L.duree[0] + (hache(x.id + x.sorties) % 100) / 100 * (L.duree[1] - L.duree[0]); x.tocT = 0;
      // ⛺ à partir de 3 dans la tente… on se demande s'ils dorment vraiment 😏
      if (nom === "tente") { const n = [...campeurs.values()].filter((o) => o.etat === "cache" && o.lieu === "tente").length;
        if (n >= 3) effets.push({ type: "texte", x: L.x, y: L.y - 120, vie: 4.5, t: 0, txt: TENTE_BLAGUES[hache(x.id + x.sorties + n) % TENTE_BLAGUES.length].replace("{n}", n) }); }
    });
  }
  // les places assises : x, y (= les hanches), dos = on le voit de dos (devant le feu)
  const SIEGES = [
    [477, 440], [564, 440], [793, 431], [880, 438], [941, 500], [403, 518],
    [457, 618, 1], [544, 624, 1], [685, 640, 1], [806, 618, 1], [887, 614, 1],
    [288, 660, 0, 1], [1190, 396, 0, 1]         // le caillou en bas à gauche, celui entre les troncs en haut à droite
  ].map(([x, y, d, p]) => ({ x, y, dos: !!d, pierre: !!p, pris: null }));
  const hasard = (a, b) => a + Math.random() * (b - a);
  const choisir = (l) => l[Math.floor(Math.random() * l.length)];
  const hache = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  // derrière le feu (en haut) on peut venir beaucoup plus près : les flammes cachent moins
  const ryDe = (y) => (y < FEU.y ? FEU.ryH : FEU.ry);
  const dansFeu = (x, y) => { const dx = (x - FEU.x) / FEU.rx, dy = (y - FEU.y) / ryDe(y); return dx * dx + dy * dy < 1; };
  const angleFeu = (x, y) => Math.atan2((y - FEU.y) / ryDe(y), (x - FEU.x) / FEU.rx);
  const bordFeu = (a, k) => ({ x: FEU.x + Math.cos(a) * FEU.rx * k, y: FEU.y + Math.sin(a) * (Math.sin(a) < 0 ? FEU.ryH : FEU.ry) * k });
  function pointLibre() {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      const x = 672 + Math.cos(a) * 340 * r, y = 565 + Math.sin(a) * 120 * r;
      if (!dansFeu(x, y) && y > 445 && y < 700) return { x, y };
    }
    return { x: 672, y: 660 };
  }

  // ---------- les campeurs ----------
  const campeurs = new Map();   // id → campeur
  let moi = null, moiId = null;
  function nouveauCampeur(id, info) {
    const p = pointLibre();
    const c = {
      id, pseudo: info.pseudo || "Viewer", login: (info.login || "").toLowerCase(), cfg: A.nettoyer(info.cfg || A.DEFAUT),
      x: hasard(560, 780), y: 700, cible: p, etat: "marche", minuteur: 0, sens: 1, siege: null, dos: false,
      t: Math.random() * 10, salut: 3, bulle: null, action: null, actionT: 0, cuisson: 0, cuit: null,
      tampon: document.createElement("canvas"), pied: 0, cleCfg: ""
    };
    c.tampon.width = AW; c.tampon.height = AH;
    return c;
  }
  function majCampeurs(liste) {
    const vus = new Set();
    liste.forEach((info) => {
      vus.add(info.id);
      const c = campeurs.get(info.id);
      if (!c) {
        const n = nouveauCampeur(info.id, info); campeurs.set(info.id, n);
        // arrivé en cours : on le met tout de suite là où il est (à la pêche, avec sa bûche)
        const L = LIEUX[info.peche];
        if (L && L.peche) { n.etat = "peche"; n.retour = { x: L.x + (L.x < 672 ? 30 : -30), y: L.y }; n.x = L.peche.x + ((hache(n.id) % 5) - 2) * 24; n.y = L.peche.y + (hache(n.id) % 3); n.sens = L.peche.sens; n.prise = 30; }
        if (info.porte === "bois") { n.porte = "bois"; n.porteT = 0; }
      }
      else { c.cfg = A.nettoyer(info.cfg || A.DEFAUT); c.pseudo = info.pseudo || c.pseudo; c.login = (info.login || c.login).toLowerCase(); }
    });
    campeurs.forEach((c, id) => { if (!vus.has(id) && !c.demo) { liberer(c); campeurs.delete(id); } });
    majCompteur();
  }
  function majCompteur() {
    const n = campeurs.size, el = document.getElementById("compteur");
    if (el) el.textContent = n ? "🔥 " + n + " campeur" + (n > 1 ? "s" : "") + " autour du feu" : "🔥 Personne autour du feu pour l'instant…";
  }
  const parPseudo = (nom) => { nom = String(nom || "").replace(/^@/, "").toLowerCase(); return [...campeurs.values()].find((c) => c.login === nom || c.pseudo.toLowerCase() === nom); };
  const occupe = (c) => ["grille", "cache", "pfc", "offre"].includes(c.etat) || c.cuit;
  function dire(c, txt, duree) { if (c) c.bulle = { txt, t: duree || 3 }; }

  // ---------- ce que font les campeurs tout seuls ----------
  function decider(c) {
    const r = Math.random();
    if (r < 0.5) {
      const libres = SIEGES.filter((s) => !s.pris);
      if (libres.length) { const s = choisir(libres); s.pris = c.id; c.siege = s; c.cible = { x: s.x, y: s.y + 2 }; c.etat = "marche"; return; }
    }
    if (r < 0.62) { c.etat = "debout"; c.minuteur = hasard(2, 5); if (Math.random() < 0.4) c.salut = 2.5; return; }
    c.cible = pointLibre(); c.etat = "marche";
  }
  function liberer(c) { if (c.siege) { c.siege.pris = null; c.siege = null; } }
  function seLever(c) {
    if (c.etat !== "assis") return;
    const s = c.siege; liberer(c);
    c.y = s.dos ? s.y - 4 : s.y + 24; c.etat = "debout"; c.minuteur = 3;
  }
  function allerVers(c, x, y, puis) {
    if (c.etat === "peche") { c.x = c.retour ? c.retour.x : 60; c.y = c.retour ? c.retour.y : 612; c.etat = "debout"; }
    if (c.etat === "assis") seLever(c);
    liberer(c); c.cible = { x, y }; c.etat = "marche"; c.arrivee = puis || null;
  }
  function avancer(c, dt) {
    c.t += dt;
    if (c.salut > 0) c.salut -= dt;
    if (c.bulle) { c.bulle.t -= dt; if (c.bulle.t <= 0) c.bulle = null; }
    if (c.action === "danse") { c.actionT -= dt; if (c.actionT <= 0) c.action = null; }
    if (c.etat === "ronde") {
      const w = 0.9 * dt; c.rondeA += w; c.rondeReste -= w;
      const p = bordFeu(c.rondeA, 1.55); c.sens = p.x >= c.x ? 1 : -1; c.dos = p.y < c.y - 0.05; c.x = p.x; c.y = p.y;
      // le chef s'arrête : toute la file s'arrête avec lui
      if (!c.rondeChef && ![...campeurs.values()].some((o) => o.etat === "ronde" && o.rondeChef)) c.rondeReste = 0;
      if (c.rondeReste <= 0) { c.etat = "debout"; c.rondeChef = false; c.dos = false; c.minuteur = 4; dire(c, choisir(["Ouf, j'ai le tournis ! 😵‍💫", "Il va pleuvoir, c'est sûr ! 🌧️", "Encore un tour ? 😆"]), 2.5); }
      return;
    }
    if (c.etat === "cache") {
      const L = LIEUX[c.lieu] || LIEUX.tente;
      c.minuteur -= dt;
      if (L.indice === "hache") { c.tocT -= dt; if (c.tocT <= 0) { c.tocT = 1.1; son("toc"); } }
      if (c.minuteur <= 0 && L.peche) {
        c.etat = "peche"; c.lieu = null; c.retour = { x: L.x + (L.x < 672 ? 30 : -30), y: L.y };
        c.x = L.peche.x + ((hache(c.id) % 5) - 2) * 24; c.y = L.peche.y + (hache(c.id) % 3); c.sens = L.peche.sens; c.prise = 20 + hache(c.id + c.sorties) % 30;
        return;
      }
      if (c.minuteur <= 0) {
        c.etat = "debout"; c.minuteur = 2; c.x = L.x + (L.x < 672 ? 30 : -30); c.y = L.y + (c.lieu === "tente" ? 14 : 0); dire(c, L.fin(c), 2.8); c.salut = 1.5;
        // la bûche rapportée de la forêt : on va la mettre dans le feu
        if (L.bois && c.bucheFaite !== c.sorties) { c.porte = "bois"; c.porteT = 0; if (c === moi) message("Tu as une bûche ! Clique sur le feu pour l'ajouter 🔥"); if (c.demo) setTimeout(() => appliquer({ t: "buche", id: c.id }), 2500); }
        c.lieu = null;
      }
      return;
    }
    if (c.etat === "peche") { // 🎣 en lurk : on pêche tranquille, une prise de temps en temps
      c.prise -= dt; if (c.prise <= 0) { c.prise = 30 + Math.random() * 40; dire(c, choisir(["🐟 !", "Ça mord ! 🎣", "Une belle prise ! 🐠", "Encore une botte… 👢"]), 2.5); }
      return;
    }
    if (c.etat === "grille") {
      c.cuisson += dt;
      if (c.cuisson >= 7) { c.etat = "debout"; c.minuteur = 999; c.cuit = hache(c.id + c.t.toFixed(0)) % 6 === 0 ? "brule" : "grille"; c.cuitT = 0; dire(c, c.cuit === "brule" ? "Oups, un peu brûlé… 😅" : "Il est parfait ! 🤤", 3); menuChamallow(c); }
      return;
    }
    if (c.cuit) { c.cuitT += dt; if (c.cuitT > 30 && c.etat !== "offre") manger(c); }
    if (c.porte === "bois" && c !== moi && !c.demo && canal && c.porteT > 60) c.porte = null; // jamais de bûche fantôme chez les autres
    if (c.porte === "bois") { c.porteT += dt; if (c.porteT > 45 && c.etat !== "marche" && (c === moi || !canal || c.demo)) { c.porteT = -999; const plein = niveauCalcule() >= 3 && feuEtat.r < RESERVE.max, evt = plein ? { t: "reserve", id: c.id, sens: 1 } : { t: "buche", id: c.id };
        if (c === moi && canal) diffuser(evt); else if (plein) reserveBois(c, 1); else ajouterBuche(c); } } // oubliée ? on la met au feu toute seule
    if (c.etat === "marche" || c.etat === "offre") {
      if (c.etat === "offre") { const r = campeurs.get(c.offreA); if (!r) { c.etat = "debout"; c.minuteur = 2; return; } c.cible = { x: r.x + (c.x < r.x ? -46 : 46), y: r.y + 2 }; }
      const dx = c.cible.x - c.x, dy = c.cible.y - c.y, d = Math.hypot(dx, dy), v = 70 * (c.vite || 1) * dt;
      if (Math.abs(dx) > 2) c.sens = dx > 0 ? 1 : -1;
      c.dos = dy < -Math.abs(dx) * 0.8;
      if (d <= v) {
        c.x = c.cible.x; c.y = c.cible.y;
        if (c.etat === "offre") { donner(c); return; }
        const puis = c.arrivee; c.arrivee = null;
        if (puis) { puis(c); return; }
        if (c.siege) { c.etat = "assis"; c.minuteur = hasard(12, 35); c.x = c.siege.x; c.y = c.siege.y; }
        else { c.etat = "debout"; c.minuteur = hasard(2, 6); }
      } else {
        let nx = c.x + (dx / d) * v, ny = c.y + (dy / d) * v;
        // 🔥 on contourne le feu au lieu de marcher dedans
        if (dansFeu(nx, ny)) { const a = angleFeu(nx, ny); const sgn = (dx * Math.sin(a) - dy * Math.cos(a)) > 0 ? -1 : 1; const b = bordFeu(a + sgn * 0.06, 1.02); nx = b.x; ny = b.y; }
        c.x = nx; c.y = ny;
      }
      return;
    }
    if (c.etat === "pfc") return;
    c.minuteur -= dt;
    if (c.minuteur <= 0 && !c.cuit) { liberer(c); decider(c); }
  }

  // ---------- les actions ----------
  const effets = [];
  // prix en papamoula (le serveur a le dernier mot : table carte_pm_articles, rayon « feu »)
  const ACTIONS = {
    coucou: { e: "👋", nom: "Coucou", prix: 0 }, coeur: { e: "❤️", nom: "Cœurs", prix: 0 }, danse: { e: "💃", nom: "Danse", prix: 0 },
    ronde: { e: "🌧️", nom: "Danse de la pluie", prix: 0 },
    pfc: { e: "✊", nom: "Pierre-feuille-ciseaux", prix: 0 }, tente: { e: "⛺", nom: "Sieste dans la tente", prix: 0, cache: true },
    cachette: { e: "🌾", nom: "Se cacher", prix: 0, cache: true }, bois: { e: "🪓", nom: "Couper du bois", prix: 0, cache: true }, champi: { e: "🍄", nom: "Cueillette", prix: 0, cache: true },
    confettis: { e: "🎉", nom: "Confettis", prix: 10 }, prout: { e: "💨", nom: "Prout", prix: 20 },
    feu: { e: "🎆", nom: "Feu d'artifice", prix: 30 }, chamallow: { e: "🍡", nom: "Chamallow", prix: 50 }
  };
  function lancerAction(c, nom) {
    if (!c || !ACTIONS[nom] || c.etat === "cache") return;
    const hx = c.x, hy = c.y - (c.etat === "assis" ? 70 : 130);
    if (nom === "coucou") { c.salut = 3; dire(c, "Coucou ! 👋", 2.5); }
    if (nom === "coeur") for (let k = 0; k < 8; k++) effets.push({ type: "coeur", x: hx + hasard(-20, 20), y: hy, vy: -hasard(40, 80), vx: hasard(-15, 15), vie: hasard(1.6, 2.6), t: 0 });
    if (nom === "confettis") for (let k = 0; k < 60; k++) { const a = hasard(-Math.PI, 0), v = hasard(150, 380); effets.push({ type: "confetti", x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: hasard(1.6, 2.8), t: 0, coul: ["#ff5a7a", "#ffd23a", "#5ad1ff", "#8dff8a", "#c39bff"][k % 5], rot: hasard(0, 6) }); }
    if (nom === "feu") {
      // la fusée explose toujours dans le ciel visible, même lancée du haut de la scène
      const haut = Math.max(70, Math.min(hy - 160, 230)), duree = 1;
      effets.push({ type: "fusee", x: hx, y: hy, vy: -(hy - haut) / duree, vie: duree, t: 0, coul: choisir(["#ff5a7a", "#ffd23a", "#5ad1ff", "#c39bff"]) });
      son("fusee");
    }
    if (nom === "ronde") {
      // 🌧️ 6 tours autour du feu ; ceux qui lancent la danse pendant qu'elle tourne se mettent à la queue leu leu
      if (c.etat === "ronde") return;
      seLever(c); if (c.cuit) manger(c);
      const chef = [...campeurs.values()].find((o) => o.etat === "ronde" && o.rondeChef);
      const rang = chef ? [...campeurs.values()].filter((o) => o.etat === "ronde" || o.versRonde).length : 0;
      const a0 = chef ? chef.rondeA - 0.42 * rang : angleFeu(c.x, c.y), p0 = bordFeu(a0, 1.55);
      c.versRonde = true;
      allerVers(c, p0.x, p0.y, (x) => {
        x.versRonde = false;
        const ch = [...campeurs.values()].find((o) => o.etat === "ronde" && o.rondeChef);
        x.etat = "ronde"; x.rondeChef = !ch;
        if (ch) { const r = [...campeurs.values()].filter((o) => o.etat === "ronde").length - 1; x.rondeA = ch.rondeA - 0.42 * r; x.rondeReste = ch.rondeReste; dire(x, choisir(["Attendez-moi ! 💃", "Je suis la queue leu leu ! 🐛", "Tchou tchou ! 🚂"]), 2.5); }
        else { x.rondeA = angleFeu(x.x, x.y); x.rondeReste = Math.PI * 2 * 6; dire(x, "Danse de la pluie ! 🌧️💃", 2.5); }
      });
      return;
    }
    if (nom === "danse") { seLever(c); if (c.etat === "debout") c.minuteur = Math.max(c.minuteur, 5); c.action = "danse"; c.actionT = 5; }
    if (nom === "prout") {
      for (let k = 0; k < 16; k++) effets.push({ type: "pet", x: c.x - c.sens * 14 + hasard(-8, 8), y: c.y - (c.etat === "assis" ? 4 : 44), vx: -c.sens * hasard(10, 50) + hasard(-20, 20), vy: -hasard(10, 40), vie: hasard(1.5, 2.6), t: 0, r: hasard(6, 14) });
      son("prout"); dire(c, choisir(["Oups 😇", "C'est pas moi !", "Pardon… 🙊"]), 2.5);
      [...campeurs.values()].filter((o) => o !== c && Math.hypot(o.x - c.x, o.y - c.y) < 190).forEach((o, k) => setTimeout(() => dire(o, choisir(["😷 Beurk !", "Qui a fait ça ?!", "🤢", "Ça sent le chamallow brûlé…"]), 2.5), 400 + k * 250));
      // 💨 et ceux qui sont tout près s'enfuient en se bouchant le nez
      [...campeurs.values()].filter((o) => o !== c && ["debout", "assis", "marche"].includes(o.etat) && Math.hypot(o.x - c.x, o.y - c.y) < 150).forEach((o, k) => setTimeout(() => {
        if (!["debout", "assis", "marche"].includes(o.etat)) return;
        let dx = o.x - c.x, dy = o.y - c.y; const l = Math.hypot(dx, dy) || 1; if (l < 2) { dx = (hache(o.id) % 2 ? 1 : -1); dy = 0.3; }
        let tx = Math.max(60, Math.min(1280, o.x + (dx / (l || 1)) * 170)), ty = Math.max(455, Math.min(720, o.y + (dy / (l || 1)) * 110));
        if (dansFeu(tx, ty)) { const b = bordFeu(angleFeu(tx, ty), 1.15); tx = b.x; ty = b.y; }
        o.vite = 1.8; allerVers(o, tx, ty, (x) => { x.vite = 1; x.etat = "debout"; x.minuteur = 4; });
      }, 250 + k * 120));
    }
    if (nom === "tente") allerLieu(c, "tente");
    if (nom === "cachette") allerLieu(c, c.x < 672 ? "herbesG" : "herbesD");
    if (nom === "bois") allerLieu(c, c.x < 672 ? "boisG" : "boisD");
    if (nom === "champi") allerLieu(c, "champi");
    if (nom === "chamallow") {
      if (c.cuit) return;
      const b = bordFeu(angleFeu(c.x, c.y), 1.02);
      allerVers(c, b.x, b.y, (x) => { x.etat = "grille"; x.cuisson = 0; x.dos = x.y > FEU.y + 10; x.sens = x.x < FEU.x ? 1 : -1; });
    }
  }
  const NOURRITURE = { grille: "chamallow", brule: "chamallow", mures: "mûres" };
  function manger(c) { if (!c || !c.cuit) return; dire(c, c.cuit === "brule" ? "Croustillant… 😬" : c.cuit === "mures" ? "Miam, les mûres ! 😋" : "Miam ! 😋", 2.5); c.cuit = null; c.etat = "debout"; c.minuteur = 2; fermerPanneau(c); }
  function offrir(c, a) {
    const r = campeurs.get(a);
    if (!c || !c.cuit || !r || r === c) return;
    seLever(c); liberer(c); c.etat = "offre"; c.offreA = a; fermerPanneau(c);
  }
  function donner(c) {
    const r = campeurs.get(c.offreA);
    dire(c, c.cuit === "mures" ? "Tiens, des mûres pour toi ! 🫐" : "Tiens, pour toi ! 🍡", 2.5); c.cuit = null; c.etat = "debout"; c.minuteur = 3; c.sens = r && r.x > c.x ? 1 : -1;
    if (r) { setTimeout(() => { dire(r, "Miam, merci ! 😋", 3); lancerAction(r, "coeur"); }, 900); }
  }

  // ---------- ✊✋✌️ pierre-feuille-ciseaux ----------
  const parties = {};
  const PFC = { pierre: "✊", feuille: "✋", ciseaux: "✌️" };
  function pfcInviter(de, a, partie) {
    const A1 = campeurs.get(de), B1 = campeurs.get(a);
    if (!A1 || !B1 || A1 === B1 || parties[partie]) return;
    parties[partie] = { a: de, b: a, etat: "invite", choix: {}, t: 0, manche: 1, score: { [de]: 0, [a]: 0 } };
    dire(A1, "✊✋✌️ " + B1.pseudo + ", une partie ?", 6);
    if (B1 === moi || OVERLAY) son("ding");
    if (B1 === moi) panneauInvitation(partie, A1);
    if (B1.demo) setTimeout(() => appliquer({ t: "pfc-reponse", id: a, partie, ok: Math.random() < 0.85 }), 1500);
  }
  function pfcReponse(id, partie, ok) {
    const P = parties[partie]; if (!P || P.etat !== "invite" || id !== P.b) return;
    const A1 = campeurs.get(P.a), B1 = campeurs.get(P.b); if (!A1 || !B1) { delete parties[partie]; return; }
    if (!ok) { dire(B1, "Pas maintenant 🙈", 2.5); delete parties[partie]; return; }
    P.etat = "jeu"; P.t = 0;
    let mx = (A1.x + B1.x) / 2, my = Math.max(470, Math.min(690, (A1.y + B1.y) / 2));
    if (dansFeu(mx - 50, my) || dansFeu(mx + 50, my)) my = Math.min(690, FEU.y + FEU.ry + 40);
    [A1, B1].forEach((c, k) => { allerVers(c, mx + (k ? 48 : -48), my, (x) => {
      x.etat = "pfc"; x.sens = k ? -1 : 1; x.dos = false;
      if (x.demo) choixDemo(x, partie);
    }); });
    dire(B1, "C'est parti ! 💪", 2);
    if (A1 === moi || B1 === moi) setTimeout(() => panneauPfc(partie), 1600);
  }
  function choixDemo(x, partie) { const m = parties[partie] && parties[partie].manche; setTimeout(() => appliquer({ t: "pfc-choix", id: x.id, partie, manche: m, choix: choisir(Object.keys(PFC)) }), hasard(1200, 3000)); }
  function pfcChoix(id, partie, choix, manche) {
    const P = parties[partie]; if (!P || P.etat !== "jeu" || !PFC[choix] || (id !== P.a && id !== P.b) || P.choix[id]) return;
    if (manche != null && manche !== P.manche) return;
    P.choix[id] = choix;
    dire(campeurs.get(id), "🤫 C'est choisi !", 2);
    if (P.choix[P.a] && P.choix[P.b]) pfcResultat(partie);
  }
  // ✊✋✌️ en 2 manches gagnantes : une égalité se rejoue, et à 1-1 on fait la revanche
  function pfcResultat(partie) {
    const P = parties[partie]; if (!P || P.etat !== "jeu") return;
    P.etat = "revele";
    const A1 = campeurs.get(P.a), B1 = campeurs.get(P.b);
    // quelqu'un est parti, ou personne ne choisit plus (ancienne version de la page, onglet fermé…) : on arrête
    const absents = [P.a, P.b].filter((id) => !P.choix[id]);
    P.vides = absents.length === 2 ? (P.vides || 0) + 1 : 0;
    if (!A1 || !B1 || P.vides >= 2) { [A1, B1].forEach((c) => { if (c) { dire(c, "Partie annulée 🤷", 2.5); c.etat = "debout"; c.minuteur = 3; } }); delete parties[partie]; fermerPanneau(); return; }
    // un seul n'a pas choisi à temps : il perd la manche
    if (absents.length === 1) { const ok = absents[0] === P.a ? P.choix[P.b] : P.choix[P.a]; const perd = { pierre: "ciseaux", feuille: "pierre", ciseaux: "feuille" }[ok]; P.choix[absents[0]] = perd; }
    [P.a, P.b].forEach((id) => { if (!P.choix[id]) P.choix[id] = Object.keys(PFC)[hache(partie + id + P.manche) % 3]; });
    const ca = P.choix[P.a], cb = P.choix[P.b];
    const bat = { pierre: "ciseaux", feuille: "pierre", ciseaux: "feuille" };
    dire(A1, PFC[ca], 2.2); dire(B1, PFC[cb], 2.2);
    fermerPanneau();
    setTimeout(() => {
      if (!parties[partie]) return;
      let fin = false;
      if (ca === cb) { dire(A1, "🤝 Égalité, on rejoue !", 2.2); dire(B1, "🤝 Égalité !", 2.2); }
      else {
        const g = bat[ca] === cb ? A1 : B1, gid = g === A1 ? P.a : P.b;
        P.score[gid]++;
        const sa = P.score[P.a], sbb = P.score[P.b], txt = Math.max(sa, sbb) + "-" + Math.min(sa, sbb);
        if (P.score[gid] >= 2) {
          fin = true; const p2 = g === A1 ? B1 : A1;
          dire(g, "🏆 Gagné " + txt + " !", 4); dire(p2, "😵 Perdu " + txt + "…", 4); son("ding");
          if (g) for (let k = 0; k < 30; k++) { const a = hasard(-Math.PI, 0), v = hasard(120, 260); effets.push({ type: "confetti", x: g.x, y: g.y - 130, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1.8, t: 0, coul: ["#ffd23a", "#ff5a7a", "#5ad1ff"][k % 3], rot: 0 }); }
        } else {
          dire(g, "Manche pour moi ! " + (sa === 1 && sbb === 1 ? "1-1, revanche !" : txt), 2.4);
          dire(g === A1 ? B1 : A1, sa === 1 && sbb === 1 ? "Revanche ! 😤" : "Grr… 😤", 2.4);
        }
      }
      // au bout de 5 manches sans vainqueur, on s'arrête là
      if (!fin && P.manche >= 5) { fin = true; dire(A1, "🤝 Match nul !", 3); dire(B1, "🤝 Match nul !", 3); }
      if (fin) { [A1, B1].forEach((c) => { if (c) { c.etat = "debout"; c.minuteur = 3; } }); delete parties[partie]; return; }
      // manche suivante
      setTimeout(() => {
        if (!parties[partie]) return;
        P.manche++; P.choix = {}; P.etat = "jeu"; P.t = 0;
        dire(A1, "Manche " + P.manche + " !", 1.6);
        if (A1 === moi || B1 === moi) panneauPfc(partie);
        [A1, B1].forEach((c) => { if (c && c.demo) choixDemo(c, partie); });
      }, 1200);
    }, 2300);
  }
  function animerParties(dt) {
    Object.keys(parties).forEach((k) => {
      const P = parties[k]; P.t += dt;
      if (P.etat === "invite" && P.t > 20) { delete parties[k]; if (campeurs.get(P.b) === moi) fermerPanneau(); }
      else if (P.etat === "jeu" && P.t > 16) pfcResultat(k);
    });
  }

  // ---------- les événements (envoyés à tout le campement, ou venus du chat) ----------
  function appliquer(ev) {
    if (!ev) return;
    const c = campeurs.get(ev.id);
    if (ev.t === "action") lancerAction(c, ev.action);
    if (ev.t === "manger") manger(c);
    if (ev.t === "lieu") allerLieu(c, ev.lieu);
    if (ev.t === "buche" && c) {
      if (c.etat === "cache" && LIEUX[c.lieu] && LIEUX[c.lieu].bois) { const L = LIEUX[c.lieu]; c.etat = "debout"; c.x = L.x + (L.x < 672 ? 30 : -30); c.y = L.y; c.lieu = null; }
      c.bucheFaite = c.sorties; c.porte = "bois"; ajouterBuche(c);
    }
    if (ev.t === "feu") reglerFeu(ev.feu);
    if (ev.t === "reserve" && c) reserveBois(c, ev.sens);
    if (ev.t === "etang" && c && !occupe(c)) allerVers(c, +ev.x, 432, (x) => { x.etat = "debout"; x.dos = true; x.minuteur = 10; dire(x, choisir(["Que c'est beau… 🌙", "Regardez la lune ! 🌕", "Une étoile filante ! 🌠"]), 3); });
    if (ev.t === "aller" && c && !occupe(c)) { allerVers(c, +ev.x, +ev.y, (x) => { x.etat = "debout"; x.minuteur = hasard(8, 14); }); }
    if (ev.t === "assoir" && c && !occupe(c)) {
      const st = SIEGES[ev.s];
      if (st && (!st.pris || st.pris === c.id)) { allerVers(c, st.x, st.y + 2, (x) => { if (st.pris && st.pris !== x.id) { x.etat = "debout"; x.minuteur = 3; return; } st.pris = x.id; x.siege = st; x.etat = "assis"; x.minuteur = hasard(25, 50); x.x = st.x; x.y = st.y; }); }
      else dire(c, "C'est pris ! 😅", 2);
    }
    if (ev.t === "offrir") offrir(c, ev.a);
    if (ev.t === "pfc-invite") pfcInviter(ev.id, ev.a, ev.partie);
    if (ev.t === "pfc-reponse") pfcReponse(ev.id, ev.partie, ev.ok);
    if (ev.t === "pfc-choix") pfcChoix(ev.id, ev.partie, ev.choix, ev.manche);
  }
  function diffuser(ev) {
    if (canal) canal.send({ type: "broadcast", event: "evt", payload: ev });
    else appliquer(ev);
  }

  // ---------- 🔊 les sons : bruitages, ambiance (feu, forêt, vent) et la radio ----------
  // réglages gardés sur l'appareil ; dans l'adresse : &sons=0, &ambiance=0, &musique=0 ou 1
  const prefs = (() => { try { return JSON.parse(localStorage.getItem("feu-sons")) || {}; } catch (e) { return {}; } })();
  const param = (k, def) => (Q.get(k) === "0" ? false : Q.get(k) === "1" ? true : prefs[k] != null ? prefs[k] : def);
  const reglage = { sons: param("sons", true), ambiance: param("ambiance", true), musique: param("musique", !OVERLAY), volume: prefs.volume != null ? prefs.volume : 0.5,
    volSons: prefs.volSons != null ? prefs.volSons : 0.8, volAmb: prefs.volAmb != null ? prefs.volAmb : 0.8 };
  const BASE = { feu: 0.4, foret: 0.3 }; // le feu crépite 20 % moins fort qu'avant (0,5 × 0,8)
  const garderReglages = () => { try { localStorage.setItem("feu-sons", JSON.stringify(reglage)); } catch (e) {} };
  let audio = null, demarre = false;
  const boucle1 = (src, v) => { const a = new Audio(src); a.loop = true; a.volume = v; a.preload = "auto"; return a; };
  const AMB = { feu: boucle1("sons/ambiance/feu-crepite.mp3", BASE.feu * reglage.volAmb), foret: boucle1("sons/ambiance/foret-insectes.mp3", BASE.foret * reglage.volAmb) };
  const vent = new Audio("sons/ambiance/vent.mp3"); vent.volume = 0;
  const PROUTS = [1, 2, 3, 4, 5, 6].map((k) => "sons/sfx/prout" + k + ".mp3");
  function majAmbiance() {
    Object.keys(AMB).forEach((k) => (AMB[k].volume = BASE[k] * reglage.volAmb));
    Object.values(AMB).forEach((a) => { if (reglage.ambiance && demarre) a.play().catch(() => {}); else a.pause(); });
    if (!reglage.ambiance) vent.pause();
  }
  // le vent souffle de temps en temps, en montant et en redescendant doucement
  setInterval(() => {
    if (!reglage.ambiance || !demarre || !vent.paused) return;
    vent.currentTime = 0; vent.volume = 0; vent.play().catch(() => {});
    let t = 0; const id = setInterval(() => { t += 0.1; vent.volume = Math.max(0, Math.min(1, Math.sin((t / 14) * Math.PI) * 0.36 * reglage.volAmb)); if (t >= 14) { clearInterval(id); vent.pause(); } }, 100);
  }, 45000);
  function son(nom) {
    if (!reglage.sons || !demarre) return;
    if (nom === "prout") { const a = new Audio(choisir(PROUTS)); a.volume = Math.min(1, 0.85 * reglage.volSons); a.playbackRate = hasard(0.95, 1.2); a.play().catch(() => {}); return; }
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime, maitre = audio.createGain(), g = audio.createGain(); maitre.gain.value = reglage.volSons; maitre.connect(audio.destination); g.connect(maitre);
      if (nom === "ding") {
        // 🔔 petite notification (invitation à pierre-feuille-ciseaux)
        [[880, 0], [1320, 0.12]].forEach(([f, d]) => { const o = audio.createOscillator(), gg = audio.createGain(); o.type = "sine"; o.frequency.value = f; gg.gain.setValueAtTime(0.0001, t0 + d); gg.gain.exponentialRampToValueAtTime(0.25, t0 + d + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.6); o.connect(gg); gg.connect(maitre); o.start(t0 + d); o.stop(t0 + d + 0.65); });
      }
      if (nom === "toc") {
        // 🪓 un coup de hache dans la forêt (lointain)
        const n = audio.createBufferSource(), b = audio.createBuffer(1, audio.sampleRate * 0.12, audio.sampleRate), d = b.getChannelData(0), f = audio.createBiquadFilter();
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
        f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 2; n.buffer = b; g.gain.value = 0.35; n.connect(f); f.connect(g); n.start(t0);
      }
      if (nom === "fusee") {
        const o = audio.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(500, t0); o.frequency.exponentialRampToValueAtTime(1600, t0 + 0.9);
        g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95); o.connect(g); o.start(t0); o.stop(t0 + 1);
      }
      if (nom === "boum") {
        const n = audio.createBufferSource(), b = audio.createBuffer(1, audio.sampleRate * 0.6, audio.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
        n.buffer = b; g.gain.value = 0.25; n.connect(g); n.start(t0);
      }
    } catch (e) { /* pas de son, tant pis */ }
  }
  // 📻 la radio
  const LISTE = (window.RADIO_FEU || []).slice().sort(() => Math.random() - 0.5);
  const radio = new Audio(); radio.preload = "auto";
  let piste = -1;
  const mmss = (s) => (isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "-:--");
  function majRadio() {
    radio.volume = reglage.volume;
    const p = LISTE[piste], el = document.getElementById("radio-titre");
    if (el) { const txt = p ? (piste + 1) + ". " + p.auteur + " — " + p.titre + " (" + mmss(radio.duration) + ")" : "📻 Radio du feu de camp · appuie sur ▶"; if (el.textContent !== txt) el.textContent = txt; }
    const lit = !radio.paused;
    ["radio-lecture", "radio-pause"].forEach((id, k) => { const b = document.getElementById(id); if (b) b.classList.toggle("actif", k ? (!lit && piste >= 0) : lit); });
  }
  radio.addEventListener("loadedmetadata", majRadio);
  // l'écran de gauche : le temps et un petit égaliseur qui suit vraiment la musique
  let analyseur = null, freq = null;
  function brancherAnalyseur() {
    if (analyseur) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const src = audio.createMediaElementSource(radio); analyseur = audio.createAnalyser(); analyseur.fftSize = 64;
      src.connect(analyseur); analyseur.connect(audio.destination); freq = new Uint8Array(analyseur.frequencyBinCount);
      if (audio.state === "suspended") audio.resume();
    } catch (e) { analyseur = null; }
  }
  const ecranR = document.getElementById("radio-ecran"), ecr = ecranR && ecranR.getContext("2d");
  function dessinerRadio(t) {
    const barre = document.getElementById("radio-barre");
    if (barre) barre.style.width = (radio.duration ? (radio.currentTime / radio.duration) * 100 : 0) + "%";
    if (!ecr) return;
    const w = ecranR.width, h = ecranR.height; ecr.fillStyle = "#020602"; ecr.fillRect(0, 0, w, h);
    ecr.fillStyle = "#7dff6a"; ecr.font = "700 46px 'Courier New', monospace"; ecr.textAlign = "right"; ecr.textBaseline = "top";
    ecr.fillText(radio.paused && piste < 0 ? "--:--" : mmss(radio.currentTime), w - 10, 8);
    if (!radio.paused) { ecr.font = "700 16px monospace"; ecr.textAlign = "left"; ecr.fillText("▶", 10, 18); }
    if (analyseur && !radio.paused) analyseur.getByteFrequencyData(freq);
    for (let k = 0; k < 14; k++) {
      const v = analyseur && freq && !radio.paused ? freq[k + 1] / 255 : radio.paused ? 0.04 : 0.2 + 0.6 * Math.abs(Math.sin(t * 3 + k));
      const bh = Math.max(3, v * 56), x = 10 + k * 20;
      for (let y = 0; y < bh; y += 5) { ecr.fillStyle = y > 40 ? "#ff5a3a" : y > 26 ? "#ffd23a" : "#4ad84a"; ecr.fillRect(x, h - 8 - y - 4, 15, 4); }
    }
  }
  function precedente() { if (!LISTE.length) return; if (radio.currentTime > 4) { radio.currentTime = 0; return; } piste = (piste - 2 + LISTE.length) % LISTE.length; suivante(); }
  function suivante() {
    if (!LISTE.length) return;
    piste = (piste + 1) % LISTE.length; radio.src = LISTE[piste].fichier;
    if (reglage.musique && demarre) radio.play().catch(() => {});
    majRadio();
  }
  radio.addEventListener("ended", suivante);
  radio.addEventListener("play", majRadio); radio.addEventListener("pause", majRadio);
  function lecture() {
    reglage.musique = true; garderReglages(); brancherAnalyseur();
    if (piste < 0) suivante(); else radio.play().catch(() => {});
    majRadio();
  }
  function demarrerSons() {
    if (demarre) return; demarre = true;
    majAmbiance();
    if (reglage.musique) { brancherAnalyseur(); if (piste < 0) suivante(); else radio.play().catch(() => {}); }
    const a = document.getElementById("activer-son"); if (a) a.hidden = true;
  }
  // les navigateurs attendent un premier clic avant de jouer du son (OBS, lui, joue tout de suite)
  if (OVERLAY) demarrerSons(); else { ["pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, demarrerSons, { once: true })); }
  function boutonsSon() {
    const bS = document.getElementById("btn-sons"), bA = document.getElementById("btn-ambiance");
    const maj = () => { if (bS) bS.textContent = reglage.sons ? "🔊" : "🔇"; if (bA) bA.textContent = reglage.ambiance ? "🌲" : "🚫"; if (bS) bS.title = reglage.sons ? "Clic : couper les bruitages" : "Clic : remettre les bruitages"; if (bA) bA.title = reglage.ambiance ? "Clic : couper l'ambiance (feu, forêt, vent)" : "Clic : remettre l'ambiance"; };
    // au survol, un curseur de volume s'ouvre sous le bouton
    const vS = document.getElementById("vol-sons"), vA = document.getElementById("vol-ambiance");
    if (vS) { vS.value = Math.round(reglage.volSons * 100); vS.oninput = () => { reglage.volSons = vS.value / 100; if (!reglage.sons) { reglage.sons = true; maj(); } garderReglages(); }; vS.onchange = () => son("ding"); }
    if (vA) { vA.value = Math.round(reglage.volAmb * 100); vA.oninput = () => { reglage.volAmb = vA.value / 100; if (!reglage.ambiance) { reglage.ambiance = true; maj(); } garderReglages(); majAmbiance(); }; }
    if (bS) bS.onclick = () => { reglage.sons = !reglage.sons; garderReglages(); maj(); };
    if (bA) bA.onclick = () => { reglage.ambiance = !reglage.ambiance; garderReglages(); majAmbiance(); maj(); };
    const $ = (id) => document.getElementById(id), v = $("radio-volume");
    const allume = () => { demarrerSons(); brancherAnalyseur(); if (!reglage.musique) { reglage.musique = true; garderReglages(); } };
    if ($("radio-lecture")) $("radio-lecture").onclick = () => { demarrerSons(); lecture(); };
    if ($("radio-pause")) $("radio-pause").onclick = () => { reglage.musique = false; garderReglages(); radio.pause(); majRadio(); };
    if ($("radio-stop")) $("radio-stop").onclick = () => { reglage.musique = false; garderReglages(); radio.pause(); radio.currentTime = 0; majRadio(); };
    if ($("radio-suivante")) $("radio-suivante").onclick = () => { allume(); suivante(); };
    if ($("radio-prec")) $("radio-prec").onclick = () => { allume(); precedente(); };
    if ($("radio-progres")) $("radio-progres").onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(); if (radio.duration) radio.currentTime = ((e.clientX - r.left) / r.width) * radio.duration; };
    if (v) { v.value = Math.round(reglage.volume * 100); v.oninput = () => { reglage.volume = v.value / 100; garderReglages(); majRadio(); }; }
    // 📜 la playlist : clic sur un morceau pour le jouer
    const pl = $("playlist"), ul = $("pl-liste"), duree = {};
    const ouvrirPL = (o) => { if (!pl) return; pl.hidden = !o; if ($("btn-playlist")) $("btn-playlist").classList.toggle("actif", !!o); try { localStorage.setItem("feu-playlist", o ? "1" : "0"); } catch (e) {} if (o) { remplirPL(); allerEnCours(); } };
    function remplirPL() {
      if (!ul || pl.hidden) return;
      ul.innerHTML = "";
      LISTE.forEach((m, i) => {
        const li = document.createElement("li"); li.className = i === piste ? "en-cours" : "";
        li.title = m.auteur + " — " + m.titre;
        li.innerHTML = '<span class="duree"></span>'; li.querySelector(".duree").textContent = duree[m.fichier] || "";
        li.appendChild(document.createTextNode((i + 1) + ". " + m.auteur + " — " + m.titre));
        li.onclick = () => { allume(); piste = i - 1; suivante(); };
        ul.appendChild(li);
      });
    }
    function allerEnCours() { const li = ul && ul.children[piste]; if (li) li.scrollIntoView({ block: "nearest" }); }
    // les durées, lues une seule fois (juste l'en-tête des mp3)
    let dureesLues = false;
    function lireDurees() {
      if (dureesLues) return; dureesLues = true;
      LISTE.forEach((m) => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => { duree[m.fichier] = mmss(a.duration); remplirPL(); a.src = ""; }; a.src = m.fichier; });
    }
    radio.addEventListener("play", () => { remplirPL(); allerEnCours(); });
    if ($("btn-playlist")) $("btn-playlist").onclick = () => { lireDurees(); ouvrirPL(pl.hidden); };
    ["pl-fermer", "pl-cacher"].forEach((id) => { if ($(id)) $(id).onclick = () => ouvrirPL(false); });
    if ($("pl-encours")) $("pl-encours").onclick = allerEnCours;
    if ($("pl-melanger")) $("pl-melanger").onclick = () => {
      const cur = LISTE[piste]; LISTE.sort(() => Math.random() - 0.5);
      if (cur) { LISTE.splice(LISTE.indexOf(cur), 1); LISTE.unshift(cur); piste = 0; }
      remplirPL(); majRadio(); if (ul) ul.scrollTop = 0;
    };
    try { if (localStorage.getItem("feu-playlist") === "1" && !OVERLAY) { lireDurees(); ouvrirPL(true); } } catch (e) {}
    maj(); majRadio();
  }
  boutonsSon();

  // ---------- le dessin ----------
  function dessinerFeu(t) {
    const f = (0.85 + Math.sin(t * 7) * 0.06 + Math.sin(t * 13.7) * 0.05) * (niveauFeu < 1 ? 0.45 : 1 + (niveauFeu - 1) * 0.28);
    const g = ctx.createRadialGradient(FEU.x, FEU.y - 10, 10, FEU.x, FEU.y - 10, 330 * f);
    g.addColorStop(0, "rgba(255,170,60,0.28)"); g.addColorStop(0.45, "rgba(255,120,40,0.10)"); g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  const flammes = [];
  function animerFlammes(dt) {
    // le feu baisse d'un niveau toutes les 70 s ; sans personne autour, il ne reste que des braises
    const personne = ![...campeurs.values()].some((c) => !c.demo || DEMO);
    niveauFeu = personne ? 0.5 : niveauCalcule();
        if (Math.random() < (niveauFeu < 1 ? 0.03 : 0.08 * niveauFeu)) flammes.push({ x: FEU.x + hasard(-15, 15), y: FEU.y - 20, vy: -hasard(120, 200), vx: hasard(-30, 30), vie: hasard(1, 1.8), t: 0, r: 1.6, etincelle: true });
    for (let i = flammes.length - 1; i >= 0; i--) { const p = flammes[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > p.vie) flammes.splice(i, 1); }
  }
  function dessinerFlammes() {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    flammes.forEach((p) => {
      const k = 1 - p.t / p.vie;
      ctx.fillStyle = p.etincelle ? "rgba(255,220,120," + k + ")" : "rgba(255," + Math.round(120 + 100 * k) + ",40," + (0.5 * k) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.etincelle ? 1 : 0.5 + k), 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }
  // la dernière ligne de pixels des pieds (pour poser l'avatar pile sur son ombre)
  function mesurerPieds(c) {
    const g = c.tampon.getContext("2d");
    g.clearRect(0, 0, AW, AH); A.dessiner(g, c.cfg, { x: AW / 2, y: AH, taille: T, vue: "face", t: 0 });
    const d = g.getImageData(0, 0, AW, AH).data;
    let bas = AH;
    for (let y = AH - 1; y >= 0; y--) { let plein = false; for (let x = AW * 0.2 | 0; x < AW * 0.75; x++) if (d[(y * AW + x) * 4 + 3] > 40) { plein = true; break; } if (plein) { bas = y + 1; break; } }
    c.pied = AH - bas; c.cleCfg = JSON.stringify(c.cfg);
  }
  function etapeChamallow(c) {
    if (c.cuit) return c.cuit === "brule" ? "chamallow-brule" : "chamallow-grille";
    const k = c.cuisson; return k < 2.2 ? "chamallow-cru" : k < 4.5 ? "chamallow-dore" : "chamallow-grille";
  }
  function dessinerPecheur(c) {
    const g = c.tampon.getContext("2d"), k = 0.36, s = c.sens || 1;
    g.clearRect(0, 0, AW, AH); A.dessiner(g, c.cfg, { x: AW / 2, y: AH, taille: T, vue: "face", t: c.t });
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(c.x, c.y - 1, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(c.x, c.y + c.pied * k); ctx.scale(k * s, k); ctx.imageSmoothingEnabled = false; ctx.drawImage(c.tampon, -AW / 2, -AH); ctx.restore();
    // la canne et le bouchon qui danse sur l'eau
    const hx = c.x + 7 * s, hy = c.y - AH * k * 0.42, px = hx + 22 * s, py = hy - 18;
    const bx = px + 10 * s, by = c.y + 16 + Math.sin(c.t * 2.2) * 1.2;
    ctx.strokeStyle = "#4a2e14"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(px, py); ctx.stroke();
    ctx.strokeStyle = "rgba(235,235,235,0.55)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 6 * s, (py + by) / 2, bx, by); ctx.stroke();
    ctx.fillStyle = "#ff4a3a"; ctx.beginPath(); ctx.arc(bx, by, 2.2, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI); ctx.fill();
    const r = (c.t * 0.6) % 1; ctx.strokeStyle = "rgba(210,225,255," + (0.4 * (1 - r)) + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(bx, by + 1, 3 + r * 9, 1 + r * 2.5, 0, 0, Math.PI * 2); ctx.stroke();
    // le pseudo, en petit
    const haut = c.y - AH * k - 3;
    ctx.font = "700 9px Quicksand, Nunito, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,14,30,0.85)";
    ctx.fillStyle = c === moi ? "#FFD966" : "#ffffff"; ctx.strokeText(c.pseudo, c.x, haut); ctx.fillText(c.pseudo, c.x, haut);
    c.haut = haut;
  }
  function dessinerCampeur(c) {
    if (c.etat === "cache") return;
    if (c.etat === "peche") { if (c.cleCfg !== JSON.stringify(c.cfg)) mesurerPieds(c); dessinerPecheur(c); return; }
    if (c.cleCfg !== JSON.stringify(c.cfg)) mesurerPieds(c);
    const assis = c.etat === "assis", g = c.tampon.getContext("2d");
    const danse = c.action === "danse", ph = danse ? 5 - c.actionT : 0;
    // 💃 la danse : bras en l'air, puis miroir, puis les deux, puis un petit tour de dos
    let vue = assis ? (c.siege.dos ? "dos" : "face") : c.dos ? "dos" : "face", bras = c.salut > 0, miroir = false;
    if (danse) {
      vue = "face"; bras = ph < 1.4 || (ph > 2.6 && ph < 4);
      miroir = ph >= 1.4 && Math.floor(ph * 3.3) % 2 === 1;
      if (ph >= 4 && ph < 4.45) vue = "dos";
    } else miroir = (c.etat === "marche" || c.etat === "offre" || c.etat === "grille" || c.etat === "pfc" || c.etat === "ronde") && c.sens < 0;
    if (c.etat === "ronde") bras = Math.sin(c.t * 4) > -0.3;
    if (c.etat === "grille" || c.cuit) bras = false;
    g.clearRect(0, 0, AW, AH);
    A.dessiner(g, c.cfg, { x: AW / 2, y: AH, taille: T, vue, t: c.t, salut: bras && vue === "face" });
    const marche = c.etat === "marche" || c.etat === "offre" || c.etat === "ronde";
    const saut = danse ? Math.abs(Math.sin(c.t * 9)) * 12 : marche ? Math.abs(Math.sin(c.t * 10)) * 3 : 0;
    // l'ombre au sol, juste sous les pieds
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    // assis sur une pierre : l'ombre est sur la pierre, juste sous les fesses (sinon on croit qu'il flotte)
    if (assis && c.siege.pierre) { ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(c.x, c.y + 3, 20, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.beginPath(); ctx.ellipse(c.x, c.y + (assis ? 18 : -2), 26 - saut * 0.6, 8 - saut * 0.15, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.translate(c.x, c.y - saut + (assis ? 0 : c.pied)); if (miroir) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    if (assis) {
      const hanche = (c.cfg.morpho === "petit" ? 49 : c.cfg.morpho === "grand" ? 44 : 46) * T;
      ctx.drawImage(c.tampon, 0, 0, AW, hanche, -AW / 2, -hanche, AW, hanche);
      // les jambes sont tassées (assis), mais pas le compagnon à nos pieds : on le recopie à part, à taille normale, posé au sol
      const Hb = AH - c.pied - hanche, xPet = (AW / T / 2 + 12) * T;
      if (!c.siege.dos) ctx.drawImage(c.tampon, 0, hanche, xPet, Hb, -AW / 2, 0, xPet, Hb * 0.45);
      if (c.cfg.compagnon) ctx.drawImage(c.tampon, xPet, hanche, AW - xPet, Hb, -AW / 2 + xPet, (c.siege.dos ? 0 : Hb * 0.45) - Hb + (c.siege.pierre ? 14 : 4), AW - xPet, Hb);
    } else ctx.drawImage(c.tampon, -AW / 2, -AH);
    if (c.porte === "bois") { const yb = -AH + 47 * T, im = sprite("buche"); if (im) ctx.drawImage(im, -30, yb - 18, 64, 37); else { ctx.fillStyle = "#7a4a22"; ctx.fillRect(-22, yb - 4, 44, 12); } } // 🪵 la bûche dans les bras
    // 🍡 le bâton de chamallow, tenu dans la main (à droite de l'écran)
    if (c.cuit === "mures") { const im = sprite("icone-mures"); const yb = -AH + 44 * T; if (im) ctx.drawImage(im, 8, yb - 22, 34, 34); }
    else if (c.etat === "grille" || c.cuit) {
      const im = sprite(etapeChamallow(c)) || sprite("chamallow");
      const dy = c.cfg.morpho === "petit" ? 3 : c.cfg.morpho === "grand" ? -2 : 0;
      const mainX = 19, mainY = -AH + (45 + dy) * T, S = 84;
      if (im) ctx.drawImage(im, mainX - 0.07 * S, mainY - 0.93 * S, S, S); // le manche du bâton (en bas à gauche de l'image) est dans la main
      if (c.etat === "grille" && c.cuisson > 3 && Math.random() < 0.3) flammes.push({ x: c.x + (miroir ? -1 : 1) * (mainX + S * 0.55), y: c.y + c.pied + mainY - S * 0.7, vy: -40, vx: hasard(-8, 8), vie: 0.6, t: 0, r: 2, etincelle: true });
    }
    ctx.restore();
    // le pseudo
    const haut = c.y - saut - (assis ? (c.cfg.morpho === "grand" ? 92 : 86) : AH - c.pied) - 6;
    ctx.font = "700 15px Quicksand, Nunito, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,14,30,0.85)";
    ctx.fillStyle = c === moi ? "#FFD966" : "#ffffff";
    ctx.strokeText(c.pseudo, c.x, haut); ctx.fillText(c.pseudo, c.x, haut);
    c.haut = haut;
  }
  function dessinerBulle(x, y, txt, reste, k) {
    ctx.save();
    if (k && k !== 1) { ctx.translate(x, y); ctx.scale(k, k); x = 0; y = 0; } // bulle en tout petit (au loin, à la pêche)
    ctx.globalAlpha = Math.min(1, reste * 2);
    ctx.font = "700 15px Quicksand, Nunito, sans-serif";
    const lg = Math.max(46, Math.min(280, ctx.measureText(txt).width + 22)), h = 30;
    if (!k || k === 1) x = Math.max(lg / 2 + 4, Math.min(W - lg / 2 - 4, x));
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#1c2440"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x - lg / 2, y - h, lg, h, 12); ctx.moveTo(x - 6, y); ctx.lineTo(x, y + 9); ctx.lineTo(x + 6, y); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1c2440"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (txt === "…") { for (let k = 0; k < 3; k++) { const a = Math.sin(performance.now() / 160 - k) > 0 ? 1 : 0.35; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x - 10 + k * 10, y - h / 2, 3.2, 0, Math.PI * 2); ctx.fill(); } }
    else { let t = txt; while (ctx.measureText(t).width > lg - 18 && t.length > 4) t = t.slice(0, -2); if (t !== txt) t = t.slice(0, -1) + "…"; ctx.fillText(t, x, y - h / 2 + 1); }
    ctx.restore();
  }
  function animerEffets(dt) {
    for (let i = effets.length - 1; i >= 0; i--) {
      const e = effets[i]; e.t += dt;
      if (e.type === "coeur") { e.x += e.vx * dt + Math.sin(e.t * 5) * 0.4; e.y += e.vy * dt; }
      if (e.type === "texte") e.y -= 6 * dt;
      if (e.type === "confetti") { e.vy += 420 * dt; e.vx *= 0.99; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 8; }
      if (e.type === "pet") { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.98; e.r += dt * 9; }
      if (e.type === "fusee") { e.y += e.vy * dt; if (e.t >= e.vie) { son("boum"); for (let k = 0; k < 80; k++) { const a = (k / 80) * Math.PI * 2, v = hasard(80, 240); effets.push({ type: "eclat", x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: hasard(1, 1.9), t: 0, coul: k % 3 ? e.coul : "#ffffff" }); } } }
      if (e.type === "eclat") { e.vy += 70 * dt; e.vx *= 0.985; e.vy *= 0.985; e.x += e.vx * dt; e.y += e.vy * dt; }
      if (e.t >= e.vie) effets.splice(i, 1);
    }
  }
  function dessinerEffets() {
    effets.forEach((e) => {
      const k = Math.max(0, 1 - e.t / e.vie);
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6);
      if (e.type === "texte") { ctx.globalAlpha = Math.min(1, (e.vie - e.t) * 1.5, e.t * 4); dessinerBulle(e.x, e.y, e.txt, 9, 1); }
      if (e.type === "coeur") { const im = sprite("coeur"); if (im) ctx.drawImage(im, e.x - 12, e.y - 12, 24, 24); else { ctx.font = "20px sans-serif"; ctx.fillText("❤️", e.x, e.y); } }
      if (e.type === "confetti") { ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.fillStyle = e.coul; ctx.fillRect(-4, -2, 8, 4); }
      if (e.type === "pet") { ctx.globalAlpha = 0.55 * k; ctx.fillStyle = e.t % 0.4 < 0.2 ? "#9fd36a" : "#b8e08a"; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); }
      if (e.type === "fusee") { ctx.fillStyle = "#ffe9a0"; ctx.fillRect(e.x - 2, e.y - 6, 4, 12); ctx.fillStyle = "rgba(255,180,80,0.6)"; ctx.fillRect(e.x - 1, e.y + 6, 2, 16); }
      if (e.type === "eclat") { ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = e.coul; ctx.beginPath(); ctx.arc(e.x, e.y, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    // 💤 🌾 🪓 ceux qui sont partis : un petit indice là où ils sont
    const tps = performance.now() / 1000;
    [...campeurs.values()].filter((c) => c.etat === "cache").forEach((c, i) => {
      const L = LIEUX[c.lieu] || LIEUX.tente, k = (tps + i * 0.7) % 2;
      ctx.save(); ctx.textAlign = "center";
      if (L.indice === "zz") { ctx.globalAlpha = 1 - k / 2; ctx.font = "700 " + (16 + k * 6) + "px sans-serif"; ctx.fillText("💤", L.x + 40 + k * 10, L.y - 120 - k * 24); }
      else if (L.indice === "herbe") { ctx.font = "18px sans-serif"; if (Math.sin(tps * 1.3 + i) > 0.55) ctx.fillText("👀", L.x, L.y - 40); ctx.fillStyle = "#2a5a30"; for (let j = 0; j < 4; j++) { ctx.save(); ctx.translate(L.x - 24 + j * 16, L.y); ctx.rotate(Math.sin(tps * 9 + j) * 0.25); ctx.fillRect(-2, -34, 4, 34); ctx.restore(); } }
      else if (L.indice === "hache") { if (k < 0.6) { ctx.globalAlpha = 1 - k / 0.6; ctx.font = "700 16px Quicksand, sans-serif"; ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 3; ctx.strokeText("🪓 toc !", L.x, L.y - 70 - k * 20); ctx.fillText("🪓 toc !", L.x, L.y - 70 - k * 20); } }
      ctx.restore();
    });
  }

  // ---------- 🌿 le décor qui vit : arbres, nuages, eau, lanternes, lucioles, feuilles ----------
  const nuages = Array.from({ length: 5 }, (_, k) => ({ x: k * 300 + hasard(0, 200), y: hasard(55, 150), l: hasard(120, 220), v: hasard(4, 9) }));
  const rides = [], lucioles = Array.from({ length: 14 }, () => ({ x: hasard(250, 1100), y: hasard(300, 470), a: hasard(0, 6), v: hasard(0.4, 1) }));
  const feuilles = [];
  const LANTERNES = [{ x: 394, y: 316, r: 70 }, { x: 757, y: 462, r: 46 }];
  function balancerArbres(t) {
    // les cimes des arbres (à gauche et à droite) bougent un peu, ligne par ligne, comme sous le vent
    [[0, 330], [1010, 334]].forEach(([x0, w]) => {
      for (let y = 0; y < 300; y += 3) {
        const k = 1 - y / 300, off = Math.sin(t * 1.1 + y * 0.035 + x0) * 1.8 * k + Math.sin(t * 2.3 + y * 0.11) * 0.6 * k;
        ctx.drawImage(fond, x0, y, w, 3, x0 + off, y, w, 3);
      }
    });
  }
  function animerDecor(dt, t) {
    nuages.forEach((n) => { n.x += n.v * dt; if (n.x - n.l > W) { n.x = -n.l * 1.2; n.y = hasard(55, 150); } });
    if (Math.random() < dt * 2.2) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()); rides.push({ x: 670 + Math.cos(a) * 300 * r, y: 285 + Math.sin(a) * 42 * r, l: hasard(8, 26), t: 0, vie: hasard(1.4, 2.6) }); }
    for (let i = rides.length - 1; i >= 0; i--) { rides[i].t += dt; if (rides[i].t > rides[i].vie) rides.splice(i, 1); }
    lucioles.forEach((f) => { f.a += dt * f.v; f.x += Math.cos(f.a) * 8 * dt; f.y += Math.sin(f.a * 1.3) * 6 * dt; });
    if (Math.random() < dt * 0.5) { const g = Math.random() < 0.5; feuilles.push({ x: g ? hasard(30, 300) : hasard(1040, 1320), y: hasard(80, 250), vx: hasard(-15, 15), vy: hasard(18, 34), r: hasard(0, 6), t: 0, c: Math.random() < 0.5 ? "#d9822b" : "#7fa046" }); }
    for (let i = feuilles.length - 1; i >= 0; i--) { const f = feuilles[i]; f.t += dt; f.x += (f.vx + Math.sin(f.t * 2) * 20) * dt; f.y += f.vy * dt; f.r += dt * 2; if (f.y > H + 10) feuilles.splice(i, 1); }
  }
  // 🎣 un petit panneau qui flotte au-dessus des deux coins de pêche, pour montrer qu'on peut y aller
  function dessinerPanneauxPeche(t) {
    [LIEUX.pecheG.peche, LIEUX.pecheD.peche].forEach((p, k) => {
      if ([...campeurs.values()].some((c) => c.etat === "peche" && Math.abs(c.x - p.x) < 60)) return; // quelqu'un y pêche déjà : pas besoin du panneau
      const y = p.y - 34 + Math.sin(t * 1.6 + k) * 3;
      ctx.save(); ctx.globalAlpha = 0.7 + 0.25 * Math.sin(t * 2 + k * 2);
      ctx.fillStyle = "rgba(255,250,235,0.92)"; ctx.strokeStyle = "#5a3b1a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x - 4, y + 12); ctx.lineTo(p.x, y + 19); ctx.lineTo(p.x + 4, y + 12); ctx.fill();
      ctx.font = "15px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText("🎣", p.x, y + 1);
      ctx.restore();
    });
  }
  function dessinerDecorFond(t) {
    // ☁️ les nuages
    ctx.save();
    nuages.forEach((n) => { ctx.fillStyle = "rgba(150,170,210,0.16)"; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(n.x + (k - 2) * n.l * 0.2, n.y + Math.abs(k - 2) * 4, n.l * 0.22, 16 - Math.abs(k - 2) * 3, 0, 0, Math.PI * 2); ctx.fill(); } });
    // 💧 les petits traits sur l'étang
    rides.forEach((r) => { const k = Math.sin((r.t / r.vie) * Math.PI); ctx.strokeStyle = "rgba(210,225,255," + (0.45 * k) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x - r.l / 2, r.y); ctx.lineTo(r.x + r.l / 2, r.y); ctx.stroke(); });
    // le reflet de la lune qui scintille
    for (let k = 0; k < 4; k++) { const a = 0.25 + 0.25 * Math.sin(t * 3 + k * 1.7); ctx.fillStyle = "rgba(255,255,230," + a + ")"; ctx.fillRect(780 + k * 9 + Math.sin(t + k) * 4, 288 + k * 7, 14, 2); }
    ctx.restore();
  }
  function dessinerDecorDevant(t) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    // 🏮 les deux lanternes
    LANTERNES.forEach((l, k) => { const f = 0.85 + 0.1 * Math.sin(t * 6 + k * 2) + 0.05 * Math.sin(t * 15.3 + k); const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r * f); g.addColorStop(0, "rgba(255,210,120,0.45)"); g.addColorStop(1, "rgba(255,170,60,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y, l.r * f, 0, Math.PI * 2); ctx.fill(); });
    // ✨ les lucioles
    lucioles.forEach((f, k) => { const a = Math.max(0, Math.sin(t * 2 + k * 1.3)); if (a < 0.05) return; ctx.fillStyle = "rgba(210,255,120," + a * 0.9 + ")"; ctx.beginPath(); ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(210,255,120," + a * 0.2 + ")"; ctx.beginPath(); ctx.arc(f.x, f.y, 7, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
    // 🍂 les feuilles qui tombent
    feuilles.forEach((f) => { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
    // 🌿 les feuillages du premier plan, dans les coins du bas, qui se balancent
    [[-10, H + 10, 1], [W + 10, H + 10, -1]].forEach(([x, y, sgn], k) => {
      for (let i = 0; i < 7; i++) {
        const a = sgn * (-0.6 - i * 0.16) + Math.sin(t * 1.4 + i + k) * 0.06;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = i % 2 ? "#14301c" : "#1b3d22"; ctx.beginPath(); ctx.ellipse(0, -70 - i * 6, 14, 78 - i * 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    });
  }

  // 🔥 le feu : le décor est éteint, on pose par-dessus les flammes dessinées (Gemini) à la taille du niveau
  const BASE_FEU = { x: 672, y: 542 };
  let hFeu = 110; // hauteur affichée, qui grandit / rétrécit en douceur
  function dessinerBraises() {
    for (let k = 0; k < 10; k++) { const a = 0.35 + 0.35 * Math.sin(tScene * 2.6 + k * 2.1); ctx.fillStyle = "rgba(255," + (70 + k * 9) + ",20," + a + ")"; ctx.fillRect(BASE_FEU.x - 30 + k * 6, BASE_FEU.y - 14 + (k * 7 % 4) * 3, 4, 3); }
  }
  function dessinerFoyer(dt) {
    const cible = niveauFeu < 1 ? 0 : niveauFeu === 1 ? 110 : niveauFeu === 2 ? 150 : 195;
    hFeu += (cible - hFeu) * Math.min(1, dt * 2.5);
    dessinerBraises();
    if (hFeu > 6 && imgFlammes.complete && imgFlammes.naturalWidth) {
      const im = Math.floor(tScene * 7) % 4, sh = hFeu * (1 + Math.sin(tScene * 9) * 0.03), sw = sh * 148 / 190;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(imgFlammes, im * 148, 0, 148, 190, BASE_FEU.x - sw / 2, BASE_FEU.y - sh, sw, sh);
      ctx.restore();
    }
    dessinerFlammes(); // les étincelles
  }

  let tScene = 0, dernierT = performance.now();
  let etatPartage = "";
  function partagerMonEtat() {
    if (!canal || !maPresence || !moi) return;
    const e = (moi.etat === "peche" ? moi.retour && moi.retour.x < 672 ? "pecheG" : "pecheD" : "") + "|" + (moi.porte || "");
    if (e === etatPartage) return; etatPartage = e;
    const [peche, porte] = e.split("|"); maPresence.peche = peche || null; maPresence.porte = porte || null; canal.track(maPresence);
  }
  function boucle(now) {
    const dt = Math.min(0.05, (now - dernierT) / 1000); dernierT = now; tScene += dt;
    ctx.clearRect(0, 0, W, H);
    const fondPret = FOND && fond.complete && fond.naturalWidth;
    if (fondPret) { ctx.drawImage(fond, 0, 0, W, H); balancerArbres(tScene); }
    animerDecor(dt, tScene);
    if (fondPret) dessinerDecorFond(tScene);
    animerFlammes(dt); animerEffets(dt); animerParties(dt);
    campeurs.forEach((c) => avancer(c, dt)); partagerMonEtat();
    if (FOND) { dessinerFeu(tScene); dessinerReserve(); }
    dessinerPluie(dt);
    const ordre = [...campeurs.values()].sort((a, b) => a.y - b.y);
    // ceux qui sont derrière le feu, puis les flammes par-dessus eux, puis tous les autres
    ordre.filter((c) => c.y < FEU.y - 2).forEach(dessinerCampeur);
    dessinerFoyer(dt);
    ordre.filter((c) => c.y >= FEU.y - 2).forEach(dessinerCampeur);
    ordre.forEach((c) => { if (c.bulle && c.etat !== "cache" && c.haut != null) dessinerBulle(c.x, c.haut - (c.etat === "peche" ? 6 : 18), c.bulle.txt, c.bulle.t, c.etat === "peche" ? 0.5 : 1); }); // les bulles passent devant les pseudos
    dessinerEffets();
    if (fondPret) dessinerDecorDevant(tScene);
    if (!OVERLAY) dessinerRadio(tScene);
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  // ---------- l'interface du campeur connecté ----------
  const barre = document.getElementById("actions"), panneau = document.getElementById("panneau"), toast = document.getElementById("toast");
  let soldePM = null;
  function message(txt) { if (!toast) return; toast.textContent = txt; toast.hidden = false; clearTimeout(message.t); message.t = setTimeout(() => (toast.hidden = true), 3500); }
  function ouvrirPanneau(titre, boutons) {
    if (!panneau) return;
    panneau.innerHTML = ""; panneau.hidden = false;
    const h = document.createElement("div"); h.className = "titre"; h.textContent = titre; panneau.append(h);
    const l = document.createElement("div"); l.className = "choix";
    boutons.forEach(([txt, fn, ico]) => l.append(boutonChoix(txt, fn, ico)));
    panneau.append(l);
  }
  function fermerPanneau(c) { if (panneau && (!c || c === moi)) panneau.hidden = true; }
  const autres = () => [...campeurs.values()].filter((c) => c !== moi && c.etat !== "cache");
  // un bouton de menu avec sa petite icône dessinée (les emojis ne s'affichent pas partout)
  function boutonChoix(txt, fn, ico, apres) {
    const b = document.createElement("button"); b.type = "button"; b.className = "bouton-action";
    if (ico) { const im = document.createElement("img"); im.src = "img/sprites/icone-" + ico + ".webp"; im.alt = ""; im.className = "ico"; im.onerror = () => im.remove(); b.append(im); }
    b.append(document.createTextNode(txt));
    b.addEventListener("click", (e) => { e.stopPropagation(); if (apres) apres(); fn(); });
    return b;
  }
  function menuNourriture(c) { menuChamallow(c); }
  function menuChamallow(c) {
    if (c.demo) { setTimeout(() => { const l = autres().filter((o) => o !== c); if (Math.random() < 0.5 && l.length) appliquer({ t: "offrir", id: c.id, a: choisir(l).id }); else appliquer({ t: "manger", id: c.id }); }, 2500); return; }
    if (c !== moi) return;
    const liste = autres(), mures = c.cuit === "mures";
    ouvrirPanneau(mures ? "Tes mûres et myrtilles !" : "Ton chamallow est prêt !", [[mures ? "Les manger" : "Le manger", () => { diffuser({ t: "manger", id: moi.id }); fermerPanneau(); }, "manger"]].concat(liste.slice(0, 10).map((o) => [(mures ? "En donner à " : "L'offrir à ") + o.pseudo, () => { diffuser({ t: "offrir", id: moi.id, a: o.id }); fermerPanneau(); }, "offrir"])));
  }
  function panneauInvitation(partie, de) {
    ouvrirPanneau("✊✋✌️ " + de.pseudo + " te défie à pierre-feuille-ciseaux !", [
      ["✅ J'accepte", () => { diffuser({ t: "pfc-reponse", id: moi.id, partie, ok: true }); fermerPanneau(); }],
      ["🙈 Pas maintenant", () => { diffuser({ t: "pfc-reponse", id: moi.id, partie, ok: false }); fermerPanneau(); }]
    ]);
  }
  function panneauPfc(partie) {
    if (!parties[partie] || parties[partie].etat !== "jeu") return;
    const P = parties[partie], sc = P.score[P.a] + "-" + P.score[P.b];
    ouvrirPanneau("Manche " + P.manche + " (" + sc + ") : choisis vite !", Object.keys(PFC).map((k) => [PFC[k] + " " + k[0].toUpperCase() + k.slice(1), () => { diffuser({ t: "pfc-choix", id: moi.id, partie, manche: P.manche, choix: k }); fermerPanneau(); }]));
  }
  async function payer(nom) {
    const prix = ACTIONS[nom].prix;
    if (!prix) return true;
    if (!sb) { message("Les papamoula ne sont pas disponibles ici."); return false; }
    try {
      const { data, error } = await sb.rpc("carte_papamoula_depenser", { p_article: nom });
      if (error || !data) { message("Oups, le paiement n'a pas marché (" + ((error && error.message) || "erreur") + ")."); return false; }
      if (!data.ok) { message(data.erreur === "pas_assez" ? "Pas assez de papamoula : il en faut " + prix + " (tu en as " + data.solde + ")." : "Paiement refusé : " + data.erreur + (data.detail ? " · " + data.detail : "")); return false; }
      if (data.solde != null) { soldePM = data.solde; majSolde(); }
      return true;
    } catch (e) { message("Pas de connexion au serveur."); return false; }
  }
  function majSolde() { const el = document.getElementById("solde-pm"); if (el) el.textContent = soldePM == null ? "" : "💸 " + soldePM.toLocaleString("fr-FR") + " papamoula"; }
  async function cliquerAction(nom) {
    if (!moi) return;
    if (moi.etat === "cache") { message("Tu es caché dans la tente… 🤫"); return; }
    if (nom === "pfc") {
      const l = autres();
      if (!l.length) { message("Personne avec qui jouer pour l'instant…"); return; }
      ouvrirPanneau("✊✋✌️ Avec qui veux-tu jouer ?", l.slice(0, 12).map((o) => [o.pseudo, () => { diffuser({ t: "pfc-invite", id: moi.id, a: o.id, partie: moi.id.slice(0, 6) + Date.now().toString(36) }); fermerPanneau(); }]));
      return;
    }
    if (nom === "chamallow" && (moi.cuit || moi.etat === "grille")) { message("Tu as déjà un chamallow ! 🍡"); return; }
    if (!(await payer(nom))) return;
    diffuser({ t: "action", id: moi.id, action: nom });
  }
  if (barre) {
    Object.keys(ACTIONS).filter((n) => !ACTIONS[n].cache).forEach((nom) => {
      const a = ACTIONS[nom], b = document.createElement("button"); b.type = "button"; b.className = "bouton-action";
      b.innerHTML = '<span class="e">' + a.e + "</span>" + a.nom + (a.prix ? ' <span class="prix">' + a.prix + " PM</span>" : "");
      b.addEventListener("click", () => cliquerAction(nom));
      barre.append(b);
    });
    const s = document.createElement("span"); s.id = "solde-pm"; barre.append(s);
  }
  function pointEcran(ev) { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) }; }
  const bulleClic = document.getElementById("bulle-clic");
  function proposer(ev, boutons) {
    if (!bulleClic) return;
    clearTimeout(proposer.t); proposer.t = setTimeout(() => (bulleClic.hidden = true), 6000);
    bulleClic.innerHTML = ""; bulleClic.hidden = false;
    bulleClic.style.left = Math.min(window.innerWidth - 190, ev.clientX + 8) + "px"; bulleClic.style.top = Math.max(8, ev.clientY - 50) + "px";
    boutons.forEach(([txt, fn, ico]) => bulleClic.append(boutonChoix(txt, fn, ico, () => (bulleClic.hidden = true))));
  }
  cv.addEventListener("click", (ev) => {
    if (bulleClic) bulleClic.hidden = true;
    if (!moi) return;
    const p = pointEcran(ev);
    if (Math.abs(p.x - moi.x) < 45 && p.y < moi.y + 20 && p.y > moi.y - AH - 20) { barre.classList.toggle("ouvert"); return; }
    if (moi.etat === "cache" || occupe(moi)) return;
    const lieu = (nom) => () => diffuser({ t: "lieu", id: moi.id, lieu: nom });
    // 🔥 le feu
    if (Math.abs(p.x - FEU.x) < 95 && p.y > FEU.y - 100 && p.y < FEU.y + 55) {
      const ch = [];
      if (moi.porte === "bois" && niveauCalcule() >= 3) { ch.push(["Le feu est plein : ranger ma bûche dans la réserve", () => diffuser({ t: "reserve", id: moi.id, sens: 1 }), "buche"]); ch.push(["L'ajouter quand même", () => diffuser({ t: "buche", id: moi.id }), "buche"]); }
      else if (moi.porte === "bois") ch.push(["Ajouter ma bûche au feu", () => diffuser({ t: "buche", id: moi.id }), "buche"]);
      else if (feuEtat.r > 0) { ch.push(["Prendre une bûche dans la réserve (" + feuEtat.r + ")", () => diffuser({ t: "reserve", id: moi.id, sens: -1 }), "buche"]); ch.push(["Aller en couper en forêt", lieu(moi.x < FEU.x ? "boisG" : "boisD"), "hache"]); }
      else ch.push(["Pas de bois… aller en chercher en forêt", lieu(moi.x < FEU.x ? "boisG" : "boisD"), "hache"]);
      if (!moi.cuit && moi.etat !== "grille") ch.push(["Griller un chamallow (" + ACTIONS.chamallow.prix + " PM)", () => cliquerAction("chamallow"), "chamallow-grille"]);
      proposer(ev, ch); return;
    }
    // 🪵 la réserve de bois, à droite de la tente
    if (p.x > 352 && p.x < 448 && p.y > 382 && p.y < 448) {
      const ch = [];
      if (moi.porte === "bois") ch.push(feuEtat.r < RESERVE.max ? ["Ranger ma bûche dans la réserve", () => diffuser({ t: "reserve", id: moi.id, sens: 1 }), "buche"] : ["La réserve est pleine !", () => {}, "buche"]);
      else if (feuEtat.r > 0) ch.push(["Prendre une bûche (" + feuEtat.r + " en réserve)", () => diffuser({ t: "reserve", id: moi.id, sens: -1 }), "buche"]);
      else ch.push(["Réserve vide… aller couper du bois", lieu("boisG"), "hache"]);
      proposer(ev, ch); return;
    }
    // ⛺ la tente
    if (p.x > 130 && p.x < 360 && p.y > 270 && p.y < 445) { proposer(ev, [["Se reposer dans la tente", lieu("tente"), "tente"]]); return; }
    // 🌾 les hautes herbes du premier plan (en bas à gauche et à droite)
    if (p.y > 640 && (p.x < 215 || p.x > 1125)) { proposer(ev, [["Se cacher dans les hautes herbes", lieu(p.x < 672 ? "herbesG" : "herbesD"), "herbes"]]); return; }
    // 🚶 les deux chemins qui partent sur les côtés
    if (p.x < 175 && p.y > 560 && p.y <= 640) { proposer(ev, [["Petite pause nature", lieu("pause"), "nature"]]); return; }
    if (p.x > 1170 && p.y > 560 && p.y <= 640) { proposer(ev, [["Chercher des champignons", lieu("champi"), "champi"]]); return; }
    // 🌲 la forêt : couper du bois
    if ((p.x < 175 && p.y > 230 && p.y <= 560) || (p.x > 1040 && p.y > 230 && p.y <= 560 && Math.hypot(p.x - 1190, p.y - 400) > 70)) { proposer(ev, [["Aller couper du bois", lieu(p.x < 672 ? "boisG" : "boisD"), "hache"]]); return; }
    // 🎣 les deux rives du fond : aller pêcher (en lurk)
    if (p.y > 192 && p.y < 262 && ((p.x > 330 && p.x < 610) || (p.x > 720 && p.x < 1010))) {
      if (moi.etat === "peche") { proposer(ev, [["Revenir au camp", () => diffuser({ t: "aller", id: moi.id, x: moi.retour ? moi.retour.x : 80, y: moi.retour ? moi.retour.y : 612 }), "aller"]]); return; }
      proposer(ev, [["Aller pêcher là-bas (lurk)", lieu(p.x < 672 ? "pecheG" : "pecheD"), "etang"]]); return;
    }
    // 🌙 l'étang
    if (p.y > 215 && p.y < 360 && p.x > 330 && p.x < 1010) { proposer(ev, [["Admirer l'étang", () => diffuser({ t: "etang", id: moi.id, x: Math.round(Math.max(420, Math.min(960, p.x))) }), "etang"]]); return; }
    // 🪵 un rondin ou un caillou pour s'asseoir
    let best = -1, d0 = 60;
    SIEGES.forEach((st, k) => { const d = Math.hypot(p.x - st.x, (p.y - (st.y - 10)) * 1.4); if (d < d0) { d0 = d; best = k; } });
    if (best >= 0) { const st = SIEGES[best]; proposer(ev, [[st.pris && st.pris !== moi.id ? "Place prise…" : "S'asseoir ici", () => { if (!st.pris || st.pris === moi.id) diffuser({ t: "assoir", id: moi.id, s: best }); }, "assoir"]]); return; }
    // 🚶 le sol de la plage
    const dx = (p.x - 672) / 360, dy = (p.y - 565) / 140;
    if (dx * dx + dy * dy < 1 && p.y > 440 && !dansFeu(p.x, p.y)) { proposer(ev, [["Aller ici", () => diffuser({ t: "aller", id: moi.id, x: Math.round(p.x), y: Math.round(p.y) }), "aller"]]); return; }
  });

  // ---------- le temps réel (Supabase) ----------
  const sb = window.supabase && C.supabaseUrl ? window.supabase.createClient(C.supabaseUrl, C.supabaseCle) : null;
  let canal = null, maPresence = null;
  function lirePresence() {
    const etat = canal.presenceState(), liste = [];
    Object.keys(etat).forEach((cle) => { const e = etat[cle][0]; if (e && e.feu) reglerFeu(e.feu); if (e && e.id) liste.push(e); });
    majCampeurs(liste);
    moi = moiId ? campeurs.get(moiId) || null : null;
    document.body.classList.toggle("connecte", !!moi);
  }
  async function demarrer() {
    if (!sb) { majCompteur(); return; }
    let u = null;
    if (!OVERLAY) { try { const { data } = await sb.auth.getSession(); u = data && data.session ? data.session.user : null; } catch (e) {} }
    canal = sb.channel("carte-feu", { config: { presence: { key: u ? u.id : "spectateur-" + Math.random().toString(36).slice(2) }, broadcast: { self: true } } });
    canal.on("presence", { event: "sync" }, lirePresence);
    canal.on("broadcast", { event: "evt" }, ({ payload }) => appliquer(payload));
    canal.on("broadcast", { event: "action" }, ({ payload }) => payload && appliquer({ t: "action", id: payload.id, action: payload.action })); // ancienne version
    canal.subscribe(async (statut) => {
      if (statut !== "SUBSCRIBED" || !u) return;
      const m = u.user_metadata || {};
      const pseudo = m.nickname || m.full_name || m.name || m.preferred_username || "Viewer";
      const login = String(m.slug || m.preferred_username || m.user_name || m.name || pseudo).toLowerCase();
      let cfg = null; try { cfg = A.existe() ? A.charger() : null; } catch (e) {}
      moiId = u.id;
      maPresence = { id: u.id, pseudo, login, cfg, depuis: Date.now(), feu: feuEtat };
      await canal.track(maPresence);
      try { const { data } = await sb.rpc("carte_papamoula_solde"); if (data && data.ok) { soldePM = data.solde; majSolde(); } } catch (e) {}
    });
    const info = document.getElementById("info-connexion");
    if (info && !OVERLAY && !u) info.hidden = false;
  }
  demarrer();

  window.FeuCommande = window.FeuCommande || { prendre(id) { const k = "feu-cmd-" + id; try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, Date.now()); setTimeout(() => localStorage.removeItem(k), 60000); } catch (e) {} return true; } };
  // ---------- le chat Twitch (lecture anonyme, comme un spectateur) : bulles et commandes ----------
  // Les actions GRATUITES marchent aussi depuis le chat. Celles en papamoula se paient sur la page.
  function chatTwitch() {
    let ws;
    const ouvrir = () => {
      ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443");
      ws.onopen = () => { ws.send("CAP REQ :twitch.tv/tags"); ws.send("PASS SCHMOOPIIE"); ws.send("NICK justinfan" + Math.floor(10000 + Math.random() * 80000)); ws.send("JOIN #" + CHAINE); };
      ws.onmessage = (ev) => String(ev.data).split("\r\n").forEach(ligne);
      ws.onclose = () => setTimeout(ouvrir, 5000);
    };
    function ligne(l) {
      if (!l) return;
      if (l.startsWith("PING")) { ws.send("PONG :tmi.twitch.tv"); return; }
      const m = l.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
      if (!m) return;
      const tags = {}; (m[1] || "").split(";").forEach((kv) => { const [k, v] = kv.split("="); tags[k] = v; });
      const c = parPseudo(m[2]) || parPseudo(tags["display-name"]);
      if (!c) return;
      const msg = m[3].trim(), bas = msg.toLowerCase();
      const cmd = bas.match(/^!(\S+)\s*(\S*)/);
      if (cmd) {
        const [, n, arg] = cmd, P = Object.entries(parties).find(([, x]) => x.b === c.id && x.etat === "invite"), J = Object.entries(parties).find(([, x]) => x.etat === "jeu" && (x.a === c.id || x.b === c.id));
        if (["coucou", "coeur", "cœur", "danse", "ronde", "tente", "cachette", "bois", "champi"].includes(n)) { appliquer({ t: "action", id: c.id, action: n === "cœur" ? "coeur" : n }); return; }
        if (n === "pfc" && parPseudo(arg)) { appliquer({ t: "pfc-invite", id: c.id, a: parPseudo(arg).id, partie: "chat" + hache(l) }); return; }
        if ((n === "accepte" || n === "ok") && P) { appliquer({ t: "pfc-reponse", id: c.id, partie: P[0], ok: true }); return; }
        if ((n === "refuse" || n === "non") && P) { appliquer({ t: "pfc-reponse", id: c.id, partie: P[0], ok: false }); return; }
        if (PFC[n] && J) { appliquer({ t: "pfc-choix", id: c.id, partie: J[0], manche: J[1].manche, choix: n }); return; }
        if (n === "manger") { appliquer({ t: "manger", id: c.id }); return; }
        if (n === "offrir" && parPseudo(arg)) { appliquer({ t: "offrir", id: c.id, a: parPseudo(arg).id }); return; }
        // 💸 les actions payantes depuis le chat : seule la page de la personne elle-même paie (une seule fois)
        if (ACTIONS[n] && ACTIONS[n].prix) { if (c === moi && window.FeuCommande && FeuCommande.prendre(tags.id || l)) cliquerAction(n); return; }
      }
      if (/<3|❤|💖|💕|😍/.test(msg)) lancerAction(c, "coeur");
      c.bulle = { txt: TEXTE ? msg : "…", t: TEXTE ? 5 : 3.2 };
    }
    ouvrir();
  }
  if (CHAINE) chatTwitch();

  // ---------- démonstration ----------
  if (DEMO) {
    const noms = ["Mamangère", "Agh", "Ahnelia", "Lutin_Fou", "Biscotte", "Renard", "Pixel", "Choco", "Mimi", "Zébulon", "Nina", "Gaston"];
    for (let k = 0; k < DEMO; k++) {
      const cfg = Object.assign({}, A.DEFAUT, { peau: choisir(A.PEAUX), cheveux: choisir(A.CHEVEUX_COUL), coiffure: choisir(A.COIFFURES).id, haut: choisir(A.TENUES), bas: choisir(A.PANTALONS), yeux: choisir(A.YEUX), silhouette: choisir(A.SILHOUETTES).id, morpho: choisir(A.MORPHOS).id });
      const c = nouveauCampeur("demo" + k, { pseudo: noms[k % noms.length] + (k >= noms.length ? k : ""), login: "demo" + k, cfg });
      c.demo = true; const p = pointLibre(); c.x = p.x; c.y = p.y; campeurs.set(c.id, c);
    }
    setInterval(() => {
      const l = [...campeurs.values()].filter((c) => c.demo && !occupe(c)); const c = choisir(l); if (!c) return;
      const r = Math.random();
      if (r < 0.4) c.bulle = { txt: "…", t: 3 };
      else if (r < 0.5) { const o = choisir(l.filter((x) => x !== c)); if (o) appliquer({ t: "pfc-invite", id: c.id, a: o.id, partie: "demo" + Date.now() }); }
      else appliquer({ t: "action", id: c.id, action: choisir(Object.keys(ACTIONS).filter((n) => n !== "pfc")) });
    }, 2500);
    majCompteur();
  }
  window.FeuDeCamp = { campeurs, appliquer, lancerAction, sieges: SIEGES };
})();

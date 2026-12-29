// 🔥 LE FEU DE CAMP DE PAPAJOUE
// Les avatars des viewers connectés sur la carte se retrouvent autour du feu, au bord de l'étang.
// Paramètres de l'adresse :
//   ?overlay=1      → pour OBS : pas de boutons, ton avatar n'apparaît pas
//   &fond=0         → fond transparent (seuls les avatars et le feu)
//   &chaine=papajoue→ la chaîne Twitch dont on lit le chat (bulles + commandes !coucou, !chamallow…)
//   &texte=1        → les bulles montrent le message du chat (sinon « … »)
//   &demo=8         → ajoute 8 avatars de démonstration (pour essayer la scène)
(function () {
  const C = window.CONFIG, A = window.Avatar;
  const Q = new URLSearchParams(location.search);
  const OVERLAY = Q.get("overlay") === "1", FOND = Q.get("fond") !== "0", TEXTE = Q.get("texte") === "1";
  const CHAINE = (Q.get("chaine") || "papajoue").toLowerCase(), DEMO = Math.min(20, parseInt(Q.get("demo") || "0", 10) || 0);
  const W = 1344, H = 756, T = 2;                     // taille de la scène et des avatars (pixels × 2)
  const AH = 64 * T, AW = 40 * T;
  const cv = document.getElementById("scene"), ctx = cv.getContext("2d");
  cv.width = W; cv.height = H;
  if (OVERLAY) document.body.classList.add("overlay");
  if (!FOND) document.body.classList.add("sans-fond");

  // ---------- le décor ----------
  const fond = new Image(); fond.src = "img/feu/campement.webp";
  const sprites = {};
  const sprite = (nom) => { if (!sprites[nom]) { sprites[nom] = new Image(); sprites[nom].src = "img/sprites/" + nom + ".webp"; } const i = sprites[nom]; return i.complete && i.naturalWidth ? i : null; };
  const FEU = { x: 672, y: 522 };
  // les places assises : x, y (= les hanches), dos = on le voit de dos (devant le feu)
  const SIEGES = [
    [477, 440], [564, 440], [793, 431], [880, 438], [941, 500], [403, 518],
    [457, 618, 1], [544, 624, 1], [685, 640, 1], [806, 618, 1], [887, 614, 1]
  ].map(([x, y, d]) => ({ x, y, dos: !!d, pris: null }));
  const hasard = (a, b) => a + Math.random() * (b - a);
  function pointLibre() {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      const x = 672 + Math.cos(a) * 340 * r, y = 565 + Math.sin(a) * 120 * r;
      const dx = (x - FEU.x) / 120, dy = (y - FEU.y) / 62;
      if (dx * dx + dy * dy > 1 && y > 445 && y < 700) return { x, y };
    }
    return { x: 672, y: 660 };
  }

  // ---------- les campeurs ----------
  const campeurs = new Map();   // id → campeur
  let moi = null;
  function nouveauCampeur(id, info) {
    const p = pointLibre();
    const c = {
      id, pseudo: info.pseudo || "Viewer", login: (info.login || "").toLowerCase(), cfg: A.nettoyer(info.cfg || A.DEFAUT),
      x: hasard(560, 780), y: 700, cible: p, etat: "marche", minuteur: 0, sens: 1, siege: null,
      t: Math.random() * 10, salut: 3, bulle: null, action: null, actionT: 0, apparu: performance.now(),
      tampon: document.createElement("canvas")
    };
    c.tampon.width = AW; c.tampon.height = AH;
    return c;
  }
  function majCampeurs(liste) {
    const vus = new Set();
    liste.forEach((info) => {
      vus.add(info.id);
      const c = campeurs.get(info.id);
      if (!c) campeurs.set(info.id, nouveauCampeur(info.id, info));
      else { c.cfg = A.nettoyer(info.cfg || A.DEFAUT); c.pseudo = info.pseudo || c.pseudo; c.login = (info.login || c.login).toLowerCase(); }
    });
    campeurs.forEach((c, id) => { if (!vus.has(id) && !c.demo) { if (c.siege) c.siege.pris = null; campeurs.delete(id); } });
    majCompteur();
  }
  function majCompteur() {
    const n = campeurs.size, el = document.getElementById("compteur");
    if (el) el.textContent = n ? "🔥 " + n + " campeur" + (n > 1 ? "s" : "") + " autour du feu" : "🔥 Personne autour du feu pour l'instant…";
  }

  // ---------- ce que font les campeurs tout seuls ----------
  function decider(c) {
    if (c.action === "chamallow") return;
    const r = Math.random();
    if (r < 0.5) {
      const libres = SIEGES.filter((s) => !s.pris);
      if (libres.length) { const s = libres[Math.floor(Math.random() * libres.length)]; s.pris = c.id; c.siege = s; c.cible = { x: s.x, y: s.y + 2 }; c.etat = "marche"; return; }
    }
    if (r < 0.62) { c.etat = "debout"; c.minuteur = hasard(2, 5); if (Math.random() < 0.4) c.salut = 2.5; return; }
    c.cible = pointLibre(); c.etat = "marche";
  }
  function liberer(c) { if (c.siege) { c.siege.pris = null; c.siege = null; } }
  function avancer(c, dt) {
    c.t += dt;
    if (c.salut > 0) c.salut -= dt;
    if (c.bulle) { c.bulle.t -= dt; if (c.bulle.t <= 0) c.bulle = null; }
    if (c.actionT > 0) { c.actionT -= dt; if (c.actionT <= 0) finAction(c); }
    if (c.etat === "marche") {
      const dx = c.cible.x - c.x, dy = c.cible.y - c.y, d = Math.hypot(dx, dy), v = 70 * dt;
      if (Math.abs(dx) > 2) c.sens = dx > 0 ? 1 : -1;
      c.dos = dy < -Math.abs(dx) * 0.8;
      if (d <= v) {
        c.x = c.cible.x; c.y = c.cible.y;
        if (c.action === "chamallow") { c.etat = "grille"; c.dos = c.y > FEU.y; c.sens = c.x < FEU.x ? 1 : -1; return; }
        if (c.siege) { c.etat = "assis"; c.minuteur = hasard(12, 35); c.x = c.siege.x; c.y = c.siege.y; }
        else { c.etat = "debout"; c.minuteur = hasard(2, 6); }
      } else { c.x += (dx / d) * v; c.y += (dy / d) * v; }
      return;
    }
    if (c.etat === "grille") return;
    c.minuteur -= dt;
    if (c.minuteur <= 0) { liberer(c); decider(c); }
  }

  // ---------- les actions (boutons, ou commandes du chat Twitch) ----------
  const effets = [];
  const ACTIONS = {
    coucou: { e: "👋", nom: "Coucou" }, coeur: { e: "❤️", nom: "Cœurs" }, chamallow: { e: "🍡", nom: "Chamallow" },
    danse: { e: "💃", nom: "Danse" }, feu: { e: "🎆", nom: "Feu d'artifice" }, confettis: { e: "🎉", nom: "Confettis" }
  };
  function lancerAction(c, nom) {
    if (!c || !ACTIONS[nom]) return;
    const hx = c.x, hy = c.y - (c.etat === "assis" ? 70 : 130);
    if (nom === "coucou") c.salut = 3;
    if (nom === "coeur") for (let k = 0; k < 8; k++) effets.push({ type: "coeur", x: hx + hasard(-20, 20), y: hy, vy: -hasard(40, 80), vx: hasard(-15, 15), vie: hasard(1.6, 2.6), t: 0 });
    if (nom === "confettis") for (let k = 0; k < 60; k++) { const a = hasard(-Math.PI, 0), v = hasard(150, 380); effets.push({ type: "confetti", x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: hasard(1.6, 2.8), t: 0, coul: ["#ff5a7a", "#ffd23a", "#5ad1ff", "#8dff8a", "#c39bff"][k % 5], rot: hasard(0, 6) }); }
    if (nom === "feu") effets.push({ type: "fusee", x: hx, y: hy, vy: -420, vie: 1.1, t: 0, coul: ["#ff5a7a", "#ffd23a", "#5ad1ff", "#c39bff"][Math.floor(Math.random() * 4)] });
    if (nom === "danse") { c.action = "danse"; c.actionT = 4; }
    if (nom === "chamallow") {
      liberer(c);
      const a = Math.atan2(c.y - FEU.y, c.x - FEU.x);
      c.action = "chamallow"; c.actionT = 9; c.etat = "marche";
      c.cible = { x: FEU.x + Math.cos(a) * 125, y: FEU.y + 8 + Math.sin(a) * 66 };
    }
  }
  function finAction(c) {
    if (c.action === "chamallow") { c.bulle = { txt: "Miam ! 😋", t: 2.5 }; c.etat = "debout"; c.minuteur = 2; }
    c.action = null;
  }

  // ---------- le dessin ----------
  function dessinerFeu(t) {
    // la lueur qui vacille
    const f = 0.85 + Math.sin(t * 7) * 0.06 + Math.sin(t * 13.7) * 0.05;
    const g = ctx.createRadialGradient(FEU.x, FEU.y - 10, 10, FEU.x, FEU.y - 10, 330 * f);
    g.addColorStop(0, "rgba(255,170,60,0.28)"); g.addColorStop(0.45, "rgba(255,120,40,0.10)"); g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  const flammes = [];
  function animerFlammes(dt) {
    for (let k = 0; k < 3; k++) flammes.push({ x: FEU.x + hasard(-26, 26), y: FEU.y - 4, vy: -hasard(50, 110), vx: hasard(-12, 12), vie: hasard(0.4, 0.9), t: 0, r: hasard(4, 9) });
    if (Math.random() < 0.15) flammes.push({ x: FEU.x + hasard(-15, 15), y: FEU.y - 20, vy: -hasard(120, 200), vx: hasard(-30, 30), vie: hasard(1, 1.8), t: 0, r: 1.6, etincelle: true });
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
  function dessinerCampeur(c) {
    const assis = c.etat === "assis", g = c.tampon.getContext("2d");
    const danse = c.action === "danse", vue = assis ? (c.siege.dos ? "dos" : "face") : (c.etat === "grille" ? (c.dos ? "dos" : "face") : c.dos ? "dos" : "face");
    g.clearRect(0, 0, AW, AH);
    A.dessiner(g, c.cfg, { x: AW / 2, y: AH, taille: T, vue, t: c.t, salut: c.salut > 0 && vue === "face" });
    const marche = c.etat === "marche";
    const saut = danse ? Math.abs(Math.sin(c.t * 9)) * 14 : marche ? Math.abs(Math.sin(c.t * 10)) * 3 : 0;
    const miroir = (marche || c.etat === "grille" || danse) && (danse ? Math.sin(c.t * 4.5) > 0 : c.sens < 0);
    // l'ombre au sol
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(c.x, c.y + (assis ? 18 : 0), 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(c.x, c.y - saut); if (miroir) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    if (assis) {
      // assis : on montre jusqu'aux hanches, les jambes repliées en dessous
      const hanche = (c.cfg.morpho === "petit" ? 49 : c.cfg.morpho === "grand" ? 44 : 46) * T;
      ctx.drawImage(c.tampon, 0, 0, AW, hanche, -AW / 2, -hanche, AW, hanche);
      if (!c.siege.dos) ctx.drawImage(c.tampon, 0, hanche, AW, AH - hanche, -AW / 2, 0, AW, (AH - hanche) * 0.45);
    } else ctx.drawImage(c.tampon, -AW / 2, -AH);
    // le chamallow grillé au bout de son bâton
    if (c.etat === "grille") { const im = sprite("chamallow"); if (im) { ctx.save(); ctx.translate(18, -62); ctx.rotate(0.5); ctx.drawImage(im, -6, -40, 52, 52); ctx.restore(); } }
    ctx.restore();
    // le pseudo
    const haut = c.y - saut - (assis ? (c.cfg.morpho === "grand" ? 92 : 86) : AH) - 6;
    ctx.font = "700 15px Quicksand, Nunito, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,14,30,0.85)";
    ctx.fillStyle = c === moi ? "#FFD966" : "#ffffff";
    ctx.strokeText(c.pseudo, c.x, haut); ctx.fillText(c.pseudo, c.x, haut);
    if (c.bulle) dessinerBulle(c.x, haut - 18, c.bulle.txt, c.bulle.t);
    c.haut = haut;
  }
  function dessinerBulle(x, y, txt, reste) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, reste * 2);
    ctx.font = "700 15px Quicksand, Nunito, sans-serif";
    const lg = Math.max(46, Math.min(260, ctx.measureText(txt).width + 22)), h = 30;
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
      if (e.type === "confetti") { e.vy += 420 * dt; e.vx *= 0.99; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 8; }
      if (e.type === "fusee") { e.y += e.vy * dt; if (e.t >= e.vie) { for (let k = 0; k < 70; k++) { const a = (k / 70) * Math.PI * 2, v = hasard(80, 230); effets.push({ type: "eclat", x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: hasard(1, 1.8), t: 0, coul: k % 3 ? e.coul : "#ffffff" }); } } }
      if (e.type === "eclat") { e.vy += 70 * dt; e.vx *= 0.985; e.vy *= 0.985; e.x += e.vx * dt; e.y += e.vy * dt; }
      if (e.t >= e.vie) effets.splice(i, 1);
    }
  }
  function dessinerEffets() {
    effets.forEach((e) => {
      const k = Math.max(0, 1 - e.t / e.vie);
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6);
      if (e.type === "coeur") { const im = sprite("coeur"); if (im) ctx.drawImage(im, e.x - 12, e.y - 12, 24, 24); else { ctx.font = "20px sans-serif"; ctx.fillText("❤️", e.x, e.y); } }
      if (e.type === "confetti") { ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.fillStyle = e.coul; ctx.fillRect(-4, -2, 8, 4); }
      if (e.type === "fusee") { ctx.fillStyle = "#ffe9a0"; ctx.fillRect(e.x - 2, e.y - 6, 4, 12); ctx.fillStyle = "rgba(255,180,80,0.6)"; ctx.fillRect(e.x - 1, e.y + 6, 2, 16); }
      if (e.type === "eclat") { ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = e.coul; ctx.beginPath(); ctx.arc(e.x, e.y, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
  }

  let tScene = 0, dernierT = performance.now();
  function boucle(now) {
    const dt = Math.min(0.05, (now - dernierT) / 1000); dernierT = now; tScene += dt;
    ctx.clearRect(0, 0, W, H);
    if (FOND && fond.complete && fond.naturalWidth) ctx.drawImage(fond, 0, 0, W, H);
    animerFlammes(dt); animerEffets(dt);
    campeurs.forEach((c) => avancer(c, dt));
    if (FOND) dessinerFeu(tScene);
    dessinerFlammes();
    [...campeurs.values()].sort((a, b) => a.y - b.y).forEach(dessinerCampeur);
    dessinerEffets();
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  // ---------- clic sur son propre avatar : le menu des actions ----------
  function pointEcran(ev) { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) }; }
  cv.addEventListener("click", (ev) => {
    if (!moi) return;
    const p = pointEcran(ev);
    if (Math.abs(p.x - moi.x) < 45 && p.y < moi.y + 20 && p.y > moi.y - AH - 20) document.getElementById("actions").classList.toggle("ouvert");
  });
  function envoyer(nom) {
    if (!moi) return;
    if (canal) canal.send({ type: "broadcast", event: "action", payload: { id: moi.id, action: nom } });
    else lancerAction(moi, nom);
  }
  const barre = document.getElementById("actions");
  if (barre) Object.keys(ACTIONS).forEach((nom) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "bouton-action";
    b.innerHTML = '<span class="e">' + ACTIONS[nom].e + "</span>" + ACTIONS[nom].nom;
    b.addEventListener("click", () => envoyer(nom));
    barre.append(b);
  });

  // ---------- le temps réel (Supabase) ----------
  const sb = window.supabase && C.supabaseUrl ? window.supabase.createClient(C.supabaseUrl, C.supabaseCle) : null;
  let canal = null;
  function lirePresence() {
    const etat = canal.presenceState(), liste = [];
    Object.keys(etat).forEach((cle) => { const e = etat[cle][0]; if (e && e.id) liste.push(e); });
    majCampeurs(liste);
    if (moiId) moi = campeurs.get(moiId) || null;
    document.body.classList.toggle("connecte", !!moi);
  }
  let moiId = null;
  async function demarrer() {
    if (!sb) { majCompteur(); return; }
    let u = null;
    if (!OVERLAY) { try { const { data } = await sb.auth.getSession(); u = data && data.session ? data.session.user : null; } catch (e) {} }
    canal = sb.channel("carte-feu", { config: { presence: { key: u ? u.id : "spectateur-" + Math.random().toString(36).slice(2) }, broadcast: { self: true } } });
    canal.on("presence", { event: "sync" }, lirePresence);
    canal.on("broadcast", { event: "action" }, ({ payload }) => { if (payload && campeurs.has(payload.id)) lancerAction(campeurs.get(payload.id), payload.action); });
    canal.subscribe(async (statut) => {
      if (statut !== "SUBSCRIBED" || !u) return;
      const m = u.user_metadata || {};
      const pseudo = m.nickname || m.full_name || m.name || m.preferred_username || "Viewer";
      const login = String(m.slug || m.preferred_username || m.user_name || m.name || pseudo).toLowerCase();
      let cfg = null; try { cfg = A.existe() ? A.charger() : null; } catch (e) {}
      moiId = u.id;
      await canal.track({ id: u.id, pseudo, login, cfg, depuis: Date.now() });
    });
    const info = document.getElementById("info-connexion");
    if (info && !OVERLAY && !u) info.hidden = false;
  }
  demarrer();

  // ---------- le chat Twitch (lecture anonyme) : bulles et commandes ----------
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
      const login = m[2].toLowerCase(), nomAffiche = (tags["display-name"] || "").toLowerCase(), msg = m[3].trim();
      const c = [...campeurs.values()].find((x) => x.login === login || x.login === nomAffiche || x.pseudo.toLowerCase() === nomAffiche || x.pseudo.toLowerCase() === login);
      if (!c) return;
      const cmd = msg.toLowerCase().match(/^!(coucou|coeur|cœur|chamallow|danse|feu|confettis)\b/);
      if (cmd) { lancerAction(c, cmd[1] === "cœur" ? "coeur" : cmd[1]); return; }
      if (/<3|❤|💖|💕|😍/.test(msg)) lancerAction(c, "coeur");
      c.bulle = { txt: TEXTE ? msg : "…", t: TEXTE ? 5 : 3.2 };
    }
    ouvrir();
  }
  if (CHAINE) chatTwitch();

  // ---------- démonstration ----------
  if (DEMO) {
    const noms = ["Mamangère", "Agh", "Ahnelia", "Lutin_Fou", "Biscotte", "Renard", "Pixel", "Choco", "Mimi", "Zébulon", "Nina", "Gaston"];
    const pick = (l) => l[Math.floor(Math.random() * l.length)];
    for (let k = 0; k < DEMO; k++) {
      const cfg = Object.assign({}, A.DEFAUT, { peau: pick(A.PEAUX), cheveux: pick(A.CHEVEUX_COUL), coiffure: pick(A.COIFFURES).id, haut: pick(A.TENUES), bas: pick(A.PANTALONS), yeux: pick(A.YEUX), silhouette: pick(A.SILHOUETTES).id, morpho: pick(A.MORPHOS).id });
      const c = nouveauCampeur("demo" + k, { pseudo: noms[k % noms.length] + (k >= noms.length ? k : ""), login: "demo" + k, cfg });
      c.demo = true; c.x = pointLibre().x; c.y = pointLibre().y; campeurs.set(c.id, c);
    }
    setInterval(() => { const l = [...campeurs.values()].filter((c) => c.demo); const c = pick(l); if (!c) return; const r = Math.random(); if (r < 0.5) c.bulle = { txt: "…", t: 3 }; else lancerAction(c, pick(Object.keys(ACTIONS))); }, 2500);
    majCompteur();
  }
  window.FeuDeCamp = { campeurs, lancerAction, sieges: SIEGES };
})();

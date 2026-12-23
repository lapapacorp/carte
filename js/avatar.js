// 🧑‍🎨 L'AVATAR des joueurs, dessiné en pixel art (grille de 32 × 48 pixels, agrandie sans flou).
// Avatar.dessiner(ctx, cfg, { x, y, taille, vue: "face" | "dos", t, salut }) dessine le perso.
// Avatar.tete(ctx, cfg, x, y, taille) dessine juste la tête (pour les classements).
// La config (cfg) est un petit objet JSON, enregistré dans le navigateur et dans Supabase (table carte_avatars).
window.Avatar = (() => {
  // ---------- Les choix gratuits ----------
  const PEAUX = ["#fde2cf", "#f6c9a4", "#eab08a", "#d69467", "#b87348", "#8d5524", "#6b3d1e", "#4a2a16"];
  const CHEVEUX_COUL = ["#2b2118", "#4e3524", "#7a4a26", "#a8682d", "#d9a441", "#efd27a", "#c9c9c9", "#f4f1ea", "#b8382e", "#2f9e8f", "#4b6fd1", "#c25bb8"];
  const YEUX = ["#3b2416", "#5a3a1e", "#2f6b3a", "#2c5d8a", "#7a8a99", "#7b4fa0"];
  const TENUES = ["#2563eb", "#3a8dde", "#16a34a", "#d97706", "#dc2626", "#9b59b6", "#f4f1ea", "#1f2937", "#e66fa0", "#14b8a6"];
  const PANTALONS = ["#2d4a7a", "#3f2e21", "#57534e", "#1f2937", "#6b8e23", "#8b5a2b", "#c9b48a"];
  const COIFFURES = [
    { id: "court", nom: "Courts" }, { id: "bataille", nom: "En bataille" }, { id: "long", nom: "Longs" },
    { id: "queue", nom: "Queue de cheval" }, { id: "carre", nom: "Carré" }, { id: "chauve", nom: "Rasé" }
  ];
  const LUNETTES = [{ id: "", nom: "Aucune" }, { id: "rondes", nom: "Rondes" }, { id: "carrees", nom: "Carrées" }, { id: "soleil", nom: "De soleil" }];
  const BARBES = [{ id: "", nom: "Aucune" }, { id: "courte", nom: "Courte" }, { id: "longue", nom: "Longue" }, { id: "moustache", nom: "Moustache" }];
  const MORPHOS = [{ id: "petit", nom: "Petit" }, { id: "moyen", nom: "Moyen" }, { id: "grand", nom: "Grand" }];
  const BOUCHES = [{ id: "content", nom: "Content" }, { id: "emerveille", nom: "Émerveillé" }, { id: "neutre", nom: "Neutre" }];

  // ---------- La boutique (payée en pièces 🪙) ----------
  const BOUTIQUE = [
    { id: "casquette", type: "chapeau", nom: "Casquette", prix: 150 },
    { id: "bob", type: "chapeau", nom: "Bob de pêcheur", prix: 250 },
    { id: "paille", type: "chapeau", nom: "Chapeau de paille", prix: 350 },
    { id: "bonnet", type: "chapeau", nom: "Bonnet de Noël", prix: 400 },
    { id: "casque", type: "chapeau", nom: "Casque de streamer", prix: 600 },
    { id: "couronne", type: "chapeau", nom: "Couronne royale", prix: 2500 },
    { id: "sweat", type: "tenue", nom: "Sweat à capuche", prix: 200 },
    { id: "salopette", type: "tenue", nom: "Salopette", prix: 300 },
    { id: "gilet", type: "tenue", nom: "Gilet de pêche", prix: 500 },
    { id: "pullnoel", type: "tenue", nom: "Pull de Noël", prix: 450 },
    { id: "costume", type: "tenue", nom: "Costume chic", prix: 900 },
    { id: "echarpe", type: "accessoire", nom: "Écharpe", prix: 150 },
    { id: "noeud", type: "accessoire", nom: "Nœud papillon", prix: 200 }
  ];

  const DEFAUT = {
    peau: PEAUX[2], coiffure: "court", cheveux: CHEVEUX_COUL[1], yeux: YEUX[0], lunettes: "", barbe: "",
    haut: TENUES[1], bas: PANTALONS[0], morpho: "moyen", bouche: "content", chapeau: "", tenue: "", accessoire: ""
  };
  const CLE = "carte-avatar";
  function charger() {
    try { return Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE)) || {}); } catch (e) { return Object.assign({}, DEFAUT); }
  }
  function existe() { try { return !!localStorage.getItem(CLE); } catch (e) { return false; } }
  function nettoyer(cfg) { // on ne garde que des valeurs connues (la config est publique)
    const c = Object.assign({}, DEFAUT);
    Object.keys(DEFAUT).forEach((k) => { if (typeof cfg[k] === "string" && cfg[k].length <= 20) c[k] = cfg[k]; });
    return c;
  }

  // ---------- Couleurs ----------
  function teinte(hex, f) { // f < 0 : plus sombre, f > 0 : plus clair
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const m = (v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
    r = m(r); g = m(g); b = m(b);
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  const CONTOUR = "#241a24";

  // ---------- Le dessin, pixel par pixel ----------
  function peindre(g, cfg, vue, t, salut) {
    const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const dy = cfg.morpho === "petit" ? 3 : cfg.morpho === "grand" ? -1 : 0; // le petit est plus bas
    const jambe = cfg.morpho === "petit" ? 6 : cfg.morpho === "grand" ? 10 : 8;
    const respire = Math.sin((t || 0) * 2.2) > 0.6 ? 1 : 0; // petit mouvement de respiration
    const y0 = dy + respire;
    const peau = cfg.peau, peauOmbre = teinte(peau, -0.18), peauClair = teinte(peau, 0.15);
    const chev = cfg.cheveux, chevOmbre = teinte(chev, -0.3), chevClair = teinte(chev, 0.25);
    let haut = cfg.haut, bas = cfg.bas;
    if (cfg.tenue === "salopette") bas = "#3a6fb0";
    if (cfg.tenue === "gilet") haut = "#6b7a3a";
    if (cfg.tenue === "pullnoel") haut = "#c0392b";
    if (cfg.tenue === "costume") { haut = "#1f2937"; bas = "#1f2937"; }
    const hautOmbre = teinte(haut, -0.25), hautClair = teinte(haut, 0.18), basOmbre = teinte(bas, -0.25);
    const face = vue !== "dos";
    const yBas = 31 + y0; // haut des jambes

    // --- cheveux longs derrière ---
    if (["long", "queue"].includes(cfg.coiffure) && face) {
      P(8, 9 + y0, 16, cfg.coiffure === "long" ? 13 : 6, CONTOUR);
      P(9, 9 + y0, 14, cfg.coiffure === "long" ? 12 : 5, chevOmbre);
    }
    // --- jambes et chaussures ---
    P(10, yBas, 12, jambe + 1, CONTOUR);
    P(11, yBas, 10, jambe, bas);
    P(11, yBas, 2, jambe, basOmbre);
    P(15, yBas + 2, 2, jambe - 2, CONTOUR); // l'écart entre les jambes
    P(9, yBas + jambe, 6, 3, CONTOUR); P(17, yBas + jambe, 6, 3, CONTOUR);
    P(10, yBas + jambe, 4, 2, "#4a3426"); P(18, yBas + jambe, 4, 2, "#4a3426");
    // --- buste ---
    P(8, 19 + y0, 16, 13, CONTOUR);
    P(9, 20 + y0, 14, 11, haut);
    P(9, 20 + y0, 3, 11, hautOmbre);
    P(19, 20 + y0, 2, 9, hautClair);
    if (cfg.tenue === "salopette") { P(11, 24 + y0, 10, 7, bas); P(11, 20 + y0, 2, 4, bas); P(19, 20 + y0, 2, 4, bas); P(12, 22 + y0, 1, 1, "#ffd966"); P(19, 22 + y0, 1, 1, "#ffd966"); }
    if (cfg.tenue === "gilet") { for (let k = 0; k < 2; k++) { P(10 + k * 8, 23 + y0, 4, 3, teinte(haut, -0.35)); } P(15, 20 + y0, 2, 11, teinte(haut, -0.4)); }
    if (cfg.tenue === "sweat") { P(13, 21 + y0, 6, 1, hautOmbre); P(14, 22 + y0, 1, 3, "#f4f1ea"); P(17, 22 + y0, 1, 3, "#f4f1ea"); P(11, 27 + y0, 10, 3, hautOmbre); }
    if (cfg.tenue === "pullnoel") { for (let k = 0; k < 7; k++) P(9 + k * 2, 24 + y0, 1, 1, "#f4f1ea"); P(14, 26 + y0, 4, 2, "#2e8b57"); P(15, 25 + y0, 2, 1, "#2e8b57"); }
    if (cfg.tenue === "costume" && face) { P(14, 20 + y0, 4, 6, "#f4f1ea"); P(15, 21 + y0, 2, 5, "#b8382e"); }
    // --- bras ---
    const brasD = salut ? Math.sin(t * 9) > 0 : false;
    P(5, 20 + y0, 4, 10, CONTOUR); P(6, 20 + y0, 2, 8, haut); P(6, 28 + y0, 2, 2, peau);
    if (salut && face) { // le bras droit (à droite de l'image) qui fait coucou
      P(23, 11 + y0 + (brasD ? 0 : 1), 4, 10, CONTOUR); P(24, 13 + y0 + (brasD ? 0 : 1), 2, 8, haut);
      P(24, 11 + y0 + (brasD ? 0 : 1), 2, 2, peau); P(brasD ? 26 : 22, 10 + y0, 2, 2, peauClair);
    } else { P(23, 20 + y0, 4, 10, CONTOUR); P(24, 20 + y0, 2, 8, haut); P(24, 28 + y0, 2, 2, peau); }
    // --- accessoires du cou ---
    if (cfg.accessoire === "echarpe") { P(10, 18 + y0, 12, 3, "#c0392b"); P(18, 20 + y0, 3, 6, "#c0392b"); P(18, 25 + y0, 3, 1, "#f4f1ea"); }
    if (cfg.accessoire === "noeud" && face) { P(13, 19 + y0, 2, 2, "#c0392b"); P(17, 19 + y0, 2, 2, "#c0392b"); P(15, 19 + y0, 2, 2, "#8e2a20"); }
    // --- tête ---
    P(9, 4 + y0, 14, 15, CONTOUR);
    P(10, 5 + y0, 12, 13, peau);
    P(10, 14 + y0, 12, 4, peauOmbre);
    P(10, 5 + y0, 12, 9, peau);
    P(8, 10 + y0, 2, 3, peauOmbre); P(22, 10 + y0, 2, 3, peauOmbre); // oreilles
    if (face) {
      // yeux
      P(12, 10 + y0, 2, 2, cfg.yeux); P(18, 10 + y0, 2, 2, cfg.yeux);
      P(12, 10 + y0, 1, 1, "#ffffff"); P(18, 10 + y0, 1, 1, "#ffffff");
      P(11, 8 + y0, 3, 1, chevOmbre); P(18, 8 + y0, 3, 1, chevOmbre); // sourcils
      // joues
      P(11, 13 + y0, 2, 1, "rgba(230,110,110,0.45)"); P(19, 13 + y0, 2, 1, "rgba(230,110,110,0.45)");
      // bouche
      if (cfg.bouche === "content") { P(14, 14 + y0, 4, 1, "#7c2d12"); P(13, 13 + y0, 1, 1, "#7c2d12"); P(18, 13 + y0, 1, 1, "#7c2d12"); }
      else if (cfg.bouche === "emerveille") { P(14, 13 + y0, 4, 3, "#5a1f10"); P(15, 15 + y0, 2, 1, "#f19aa7"); }
      else P(14, 14 + y0, 4, 1, "#5a3a2a");
      // barbe
      const barbe = teinte(chev, -0.1);
      if (cfg.barbe === "courte") { P(10, 13 + y0, 12, 4, barbe); P(11, 17 + y0, 10, 1, barbe); P(14, 14 + y0, 4, 1, "#7c2d12"); }
      if (cfg.barbe === "longue") { P(10, 13 + y0, 12, 5, barbe); P(11, 18 + y0, 10, 2, barbe); P(13, 20 + y0, 6, 1, barbe); P(14, 14 + y0, 4, 1, "#7c2d12"); }
      if (cfg.barbe === "moustache") { P(12, 13 + y0, 8, 1, barbe); P(12, 14 + y0, 1, 1, barbe); P(19, 14 + y0, 1, 1, barbe); }
      // lunettes
      if (cfg.lunettes) {
        const c = cfg.lunettes === "soleil" ? "#111111" : "#1d1d1d";
        if (cfg.lunettes === "rondes") { P(11, 9 + y0, 4, 4, c); P(17, 9 + y0, 4, 4, c); P(12, 10 + y0, 2, 2, cfg.yeux); P(18, 10 + y0, 2, 2, cfg.yeux); P(12, 10 + y0, 1, 1, "#e0f2fe"); P(18, 10 + y0, 1, 1, "#e0f2fe"); }
        else { P(10, 9 + y0, 5, 4, c); P(17, 9 + y0, 5, 4, c); if (cfg.lunettes === "carrees") { P(11, 10 + y0, 3, 2, cfg.yeux); P(18, 10 + y0, 3, 2, cfg.yeux); P(11, 10 + y0, 1, 1, "#e0f2fe"); P(18, 10 + y0, 1, 1, "#e0f2fe"); } else { P(11, 10 + y0, 1, 1, "#6aa8d8"); P(18, 10 + y0, 1, 1, "#6aa8d8"); } }
        P(15, 10 + y0, 2, 1, c); P(9, 10 + y0, 1, 1, c); P(22, 10 + y0, 1, 1, c);
      }
    }
    // --- cheveux ---
    const st = cfg.coiffure;
    if (!face) { // vu de dos : les cheveux couvrent la tête
      if (st !== "chauve") { P(9, 3 + y0, 14, 12, CONTOUR); P(10, 4 + y0, 12, 10, chev); P(10, 4 + y0, 3, 10, chevOmbre); P(18, 5 + y0, 2, 3, chevClair); }
      if (st === "long") { P(9, 12 + y0, 14, 10, CONTOUR); P(10, 12 + y0, 12, 9, chev); P(10, 12 + y0, 3, 9, chevOmbre); }
      if (st === "queue") { P(14, 13 + y0, 4, 7, CONTOUR); P(15, 13 + y0, 2, 6, chev); }
      if (st === "carre") { P(9, 12 + y0, 14, 4, CONTOUR); P(10, 12 + y0, 12, 3, chev); }
    } else if (st === "court") {
      P(9, 3 + y0, 14, 5, CONTOUR); P(10, 4 + y0, 12, 3, chev); P(10, 7 + y0, 2, 3, chev); P(20, 7 + y0, 2, 3, chev);
      P(13, 4 + y0, 4, 1, chevClair); P(10, 4 + y0, 2, 2, chevOmbre);
    } else if (st === "bataille") {
      P(9, 3 + y0, 14, 5, CONTOUR); P(10, 4 + y0, 12, 3, chev);
      P(10, 1 + y0, 3, 3, CONTOUR); P(11, 2 + y0, 2, 2, chev); P(14, 0 + y0, 3, 4, CONTOUR); P(15, 1 + y0, 2, 3, chev); P(19, 1 + y0, 3, 3, CONTOUR); P(20, 2 + y0, 2, 2, chev);
      P(10, 7 + y0, 3, 2, chev); P(19, 7 + y0, 3, 2, chev); P(15, 3 + y0, 2, 1, chevClair);
    } else if (st === "long" || st === "carre") {
      P(8, 3 + y0, 16, 6, CONTOUR); P(9, 4 + y0, 14, 4, chev); P(9, 8 + y0, 2, st === "long" ? 12 : 8, chev); P(21, 8 + y0, 2, st === "long" ? 12 : 8, chev);
      P(13, 4 + y0, 6, 1, chevClair); P(15, 5 + y0, 1, 3, chevOmbre);
    } else if (st === "queue") {
      P(9, 3 + y0, 14, 5, CONTOUR); P(10, 4 + y0, 12, 3, chev); P(10, 7 + y0, 2, 2, chev); P(20, 7 + y0, 2, 2, chev); P(13, 4 + y0, 5, 1, chevClair);
      P(22, 6 + y0, 3, 3, CONTOUR); P(23, 7 + y0, 3, 8, chev);
    } else if (st === "chauve") {
      P(12, 5 + y0, 4, 1, peauClair);
    }
    // --- chapeaux ---
    const ch = cfg.chapeau;
    if (ch === "casquette") { P(9, 2 + y0, 14, 5, CONTOUR); P(10, 3 + y0, 12, 3, "#2a7fc1"); P(face ? 16 : 6, 6 + y0, face ? 9 : 9, 2, "#1f5e90"); P(14, 3 + y0, 4, 1, "#5aa8e0"); }
    if (ch === "bob") { P(8, 1 + y0, 16, 6, CONTOUR); P(9, 2 + y0, 14, 4, "#8a9a5b"); P(6, 6 + y0, 20, 2, "#6f7d48"); P(11, 3 + y0, 3, 1, "#a7b878"); }
    if (ch === "paille") { P(10, 0 + y0, 12, 5, "#d9b44a"); P(4, 5 + y0, 24, 2, "#e8c65a"); P(10, 4 + y0, 12, 1, "#b8382e"); P(4, 7 + y0, 24, 1, teinte("#d9b44a", -0.3)); }
    if (ch === "bonnet") { P(9, 1 + y0, 14, 6, "#c0392b"); P(8, 5 + y0, 16, 3, "#f4f1ea"); P(19, -1 + y0, 4, 3, "#c0392b"); P(22, -2 + y0, 3, 3, "#f4f1ea"); }
    if (ch === "casque") { P(8, 2 + y0, 16, 3, CONTOUR); P(9, 3 + y0, 14, 1, "#333"); P(6, 8 + y0, 4, 6, "#222"); P(22, 8 + y0, 4, 6, "#222"); P(7, 9 + y0, 2, 4, "#e66fa0"); P(23, 9 + y0, 2, 4, "#e66fa0"); }
    if (ch === "couronne") { P(10, 0 + y0, 12, 4, "#e0a720"); P(10, -2 + y0, 2, 2, "#e0a720"); P(15, -3 + y0, 2, 3, "#e0a720"); P(20, -2 + y0, 2, 2, "#e0a720"); P(15, 1 + y0, 2, 2, "#c0392b"); P(11, 1 + y0, 1, 1, "#3a8dde"); P(20, 1 + y0, 1, 1, "#3a8dde"); }
  }

  // un canevas 32 × 48 (avec 4 pixels de marge en haut pour les chapeaux), puis agrandi sans flou
  const tampon = document.createElement("canvas");
  tampon.width = 32; tampon.height = 52;
  const gt = tampon.getContext("2d");
  function dessiner(ctx, cfg, o) {
    o = o || {};
    gt.clearRect(0, 0, 32, 52);
    gt.save(); gt.translate(0, 4);
    peindre(gt, cfg || DEFAUT, o.vue || "face", o.t || 0, o.salut);
    gt.restore();
    const taille = o.taille || 3; // 1 pixel du perso = « taille » pixels à l'écran
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tampon, Math.round((o.x || 0) - 16 * taille), Math.round((o.y || 0) - 52 * taille), 32 * taille, 52 * taille);
    ctx.restore();
  }
  // juste la tête (pour les classements)
  function tete(ctx, cfg, x, y, taille) {
    gt.clearRect(0, 0, 32, 52);
    gt.save(); gt.translate(0, 4); peindre(gt, cfg || DEFAUT, "face", 0, false); gt.restore();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tampon, 4, 0, 24, 24, x, y, 24 * taille, 24 * taille);
    ctx.restore();
  }
  // un petit canevas tout prêt avec l'avatar (animé ou non)
  function canevas(cfg, o) {
    o = o || {};
    const c = document.createElement("canvas");
    const tl = o.taille || 3;
    c.width = 32 * tl; c.height = (o.tete ? 24 : 52) * tl;
    c.className = o.classe || "avatar-canevas";
    const g = c.getContext("2d");
    if (o.tete) tete(g, cfg, 0, 0, tl);
    else if (!o.anime) dessiner(g, cfg, { x: 16 * tl, y: 52 * tl, taille: tl });
    else {
      let t = 0, dernier = performance.now();
      const tour = (now) => {
        if (!c.isConnected && t > 0.5) return; // on arrête quand il n'est plus affiché
        t += Math.min(0.05, (now - dernier) / 1000); dernier = now;
        g.clearRect(0, 0, c.width, c.height);
        dessiner(g, cfg, { x: 16 * tl, y: 52 * tl, taille: tl, t, salut: o.salut && t < (o.dureeSalut || 2.5) });
        requestAnimationFrame(tour);
      };
      requestAnimationFrame(tour);
    }
    return c;
  }

  // ---------- La sauvegarde en ligne (table publique carte_avatars) ----------
  async function publier(cfg) {
    const s = window.CarteSession;
    if (!s || !s.sb || !s.utilisateur()) return;
    const u = s.utilisateur(), m = u.user_metadata || {};
    const pseudo = m.nickname || m.full_name || m.name || "Viewer";
    const { error } = await s.sb.from("carte_avatars").upsert({ user_id: u.id, pseudo, avatar: nettoyer(cfg), maj: new Date().toISOString() });
    if (error) console.warn("avatar", error);
  }
  function enregistrer(cfg) {
    try { localStorage.setItem(CLE, JSON.stringify(nettoyer(cfg))); } catch (e) {}
    return publier(cfg);
  }
  async function recupererEnLigne() { // en arrivant sur un nouvel appareil
    const s = window.CarteSession;
    if (!s || !s.sb || !s.utilisateur()) return null;
    const { data } = await s.sb.from("carte_avatars").select("avatar").eq("user_id", s.utilisateur().id).maybeSingle();
    if (data && data.avatar) { try { localStorage.setItem(CLE, JSON.stringify(nettoyer(data.avatar))); } catch (e) {} return nettoyer(data.avatar); }
    return null;
  }
  async function deCesJoueurs(ids) { // pour les classements : { user_id: cfg }
    const s = window.CarteSession, sb = (s && s.sb) || window.__sbClassement;
    if (!sb || !ids.length) return {};
    const { data } = await sb.from("carte_avatars").select("user_id, avatar").in("user_id", ids.slice(0, 300));
    const r = {};
    (data || []).forEach((x) => (r[x.user_id] = nettoyer(x.avatar || {})));
    return r;
  }

  return {
    PEAUX, CHEVEUX_COUL, YEUX, TENUES, PANTALONS, COIFFURES, LUNETTES, BARBES, MORPHOS, BOUCHES, BOUTIQUE, DEFAUT,
    charger, existe, enregistrer, recupererEnLigne, deCesJoueurs, nettoyer, dessiner, tete, canevas
  };
})();

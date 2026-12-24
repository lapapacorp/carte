// 🧑‍🎨 L'AVATAR des joueurs, dessiné en pixel art (grille de 40 × 64 pixels, agrandie sans flou).
// Avatar.dessiner(ctx, cfg, { x, y, taille, vue: "face" | "dos", t, salut }) dessine le perso (x = milieu, y = bas).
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

  // ---------- Le dessin, pixel par pixel (grille de 40 × 64, façon chibi) ----------
  const GW = 40, GH = 64;
  function peindre(g, cfg, vue, t, salut) {
    const P = (x, y, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
    // un bloc avec un contour de la couleur sombre (pas du noir pur : plus doux, façon jeu de ferme)
    const bloc = (x, y, w, h, c, contour, arrondi) => {
      P(x - 1, y, w + 2, h, contour); P(x, y - 1, w, h + 2, contour);
      if (!arrondi) { P(x - 1, y - 1, 1, 1, contour); P(x + w, y - 1, 1, 1, contour); P(x - 1, y + h, 1, 1, contour); P(x + w, y + h, 1, 1, contour); }
      P(x, y, w, h, c);
    };
    const face = vue !== "dos";
    const dy = cfg.morpho === "petit" ? 3 : cfg.morpho === "grand" ? -2 : 0;
    const jambe = cfg.morpho === "petit" ? 6 : cfg.morpho === "grand" ? 11 : 8;
    const respire = Math.sin((t || 0) * 2.2) > 0.6 ? 1 : 0;
    const y0 = dy + respire;
    const peau = cfg.peau, pO = teinte(peau, -0.16), pOO = teinte(peau, -0.32), pC = teinte(peau, 0.18), pL = teinte(peau, -0.45);
    const chev = cfg.cheveux, cO = teinte(chev, -0.28), cOO = teinte(chev, -0.5), cC = teinte(chev, 0.28);
    let haut = cfg.haut, bas = cfg.bas;
    if (cfg.tenue === "salopette") bas = "#3a6fb0";
    if (cfg.tenue === "gilet") haut = "#6b7a3a";
    if (cfg.tenue === "pullnoel") haut = "#c0392b";
    if (cfg.tenue === "costume") { haut = "#2a3140"; bas = "#2a3140"; }
    const hO = teinte(haut, -0.22), hOO = teinte(haut, -0.45), hC = teinte(haut, 0.2);
    const bO = teinte(bas, -0.25), bOO = teinte(bas, -0.5);
    const yT = 29 + y0;            // haut du buste
    const yJ = 42 + y0;            // haut des jambes
    const st = cfg.coiffure;

    // --- cheveux longs, derrière le corps ---
    if (face && (st === "long" || st === "queue" || st === "carre")) {
      const lg = st === "long" ? 20 : st === "carre" ? 11 : 0;
      if (lg) { bloc(9, 13 + y0, 22, lg, cO, cOO); P(10, 13 + y0, 2, lg, cOO); }
    }
    // --- jambes et chaussures ---
    bloc(13, yJ, 14, jambe, bas, bOO);
    P(13, yJ, 3, jambe, bO);
    P(19, yJ + 2, 2, jambe - 2, bOO);                 // l'écart entre les jambes
    P(24, yJ, 1, jambe - 1, teinte(bas, 0.15));
    const chaus = "#5a3b28", chausO = "#3a2618";
    bloc(12, yJ + jambe, 7, 3, chaus, chausO); bloc(21, yJ + jambe, 7, 3, chaus, chausO);
    P(13, yJ + jambe, 3, 1, teinte(chaus, 0.25)); P(22, yJ + jambe, 3, 1, teinte(chaus, 0.25));
    // --- buste ---
    bloc(12, yT, 16, 13, haut, hOO);
    P(12, yT, 3, 13, hO); P(12, yT + 11, 16, 2, hO); P(25, yT + 1, 1, 9, hC);
    if (face) P(17, yT, 6, 1, pO); // le col
    if (cfg.tenue === "salopette") { P(14, yT + 5, 12, 8, bas); P(14, yT, 2, 5, bas); P(24, yT, 2, 5, bas); P(15, yT + 2, 1, 1, "#ffd966"); P(24, yT + 2, 1, 1, "#ffd966"); P(17, yT + 7, 6, 3, bO); }
    if (cfg.tenue === "gilet") { P(13, yT + 4, 5, 4, hOO); P(22, yT + 4, 5, 4, hOO); P(14, yT + 5, 3, 1, hC); P(23, yT + 5, 3, 1, hC); P(19, yT, 2, 13, hOO); }
    if (cfg.tenue === "sweat") { P(14, yT - 1, 12, 2, hO); P(17, yT + 1, 1, 4, "#f4f1ea"); P(22, yT + 1, 1, 4, "#f4f1ea"); P(15, yT + 7, 10, 4, hO); P(16, yT + 8, 8, 1, hOO); }
    if (cfg.tenue === "pullnoel") { for (let k = 0; k < 8; k++) P(12 + k * 2, yT + 3, 1, 1, "#f4f1ea"); for (let k = 0; k < 8; k++) P(13 + k * 2, yT + 9, 1, 1, "#f4f1ea"); P(18, yT + 5, 4, 3, "#2e8b57"); P(19, yT + 4, 2, 1, "#2e8b57"); P(19, yT + 8, 2, 1, "#7a4a26"); }
    if (cfg.tenue === "costume" && face) { P(17, yT, 6, 9, "#f4f1ea"); P(19, yT + 1, 2, 7, "#b8382e"); P(16, yT, 1, 9, hOO); P(23, yT, 1, 9, hOO); }
    // --- bras et mains ---
    const coucou = salut && face, haut2 = coucou && Math.sin(t * 9) > 0;
    bloc(9, yT + 1, 3, 10, haut, hOO); P(9, yT + 1, 1, 10, hO); bloc(9, yT + 11, 3, 2, peau, pL);
    if (coucou) {
      // le bras levé est dessiné tout à la fin, par-dessus la tête (sinon la tête cache la main)
      bloc(28, yT + 1, 3, 3, haut, hOO);
    } else { bloc(28, yT + 1, 3, 10, haut, hOO); P(30, yT + 1, 1, 10, hC); bloc(28, yT + 11, 3, 2, peau, pL); }
    // --- accessoires du cou ---
    if (cfg.accessoire === "echarpe") { bloc(13, yT - 1, 14, 3, "#c0392b", "#7a1f16"); bloc(22, yT + 2, 3, 7, "#c0392b", "#7a1f16"); P(22, yT + 7, 3, 1, "#f4f1ea"); }
    if (cfg.accessoire === "noeud" && face) { P(16, yT, 3, 3, "#c0392b"); P(21, yT, 3, 3, "#c0392b"); P(19, yT + 1, 2, 2, "#7a1f16"); }
    // --- cou et tête (grosse tête de chibi) ---
    P(17, 26 + y0, 6, 3, pO);
    bloc(10, 8 + y0, 20, 19, peau, pL, true);
    bloc(8, 16 + y0, 2, 4, pO, pL); bloc(30, 16 + y0, 2, 4, pO, pL); // oreilles
    if (face) {
      // yeux : blanc + iris + reflet
      const oeil = (x) => { P(x, 16 + y0, 3, 4, "#ffffff"); P(x + 1, 17 + y0, 2, 3, cfg.yeux); P(x + 1, 19 + y0, 2, 1, teinte(cfg.yeux, -0.4)); P(x + 1, 17 + y0, 1, 1, "#ffffff"); P(x, 15 + y0, 3, 1, pL); };
      oeil(13); oeil(24);
      P(13, 13 + y0, 4, 1, cO); P(23, 13 + y0, 4, 1, cO);           // sourcils
      P(19, 20 + y0, 2, 1, pOO);                                     // nez
      P(11, 20 + y0, 3, 2, "rgba(235,110,110,0.45)"); P(26, 20 + y0, 3, 2, "rgba(235,110,110,0.45)"); // joues
      if (cfg.bouche === "content") { P(17, 23 + y0, 6, 1, "#8a2f1a"); P(16, 22 + y0, 1, 1, "#8a2f1a"); P(23, 22 + y0, 1, 1, "#8a2f1a"); }
      else if (cfg.bouche === "emerveille") { P(17, 22 + y0, 6, 3, "#5a1f10"); P(18, 24 + y0, 4, 1, "#f19aa7"); P(17, 22 + y0, 6, 1, "#ffffff"); }
      else P(17, 23 + y0, 6, 1, "#6a3a2a");
      const brb = teinte(chev, -0.1), brbO = teinte(chev, -0.4);
      if (cfg.barbe === "courte") { P(10, 20 + y0, 20, 7, brb); P(12, 27 + y0, 16, 1, brb); P(10, 20 + y0, 2, 7, brbO); P(16, 22 + y0, 8, 3, peau); P(17, 23 + y0, 6, 1, "#8a2f1a"); }
      if (cfg.barbe === "longue") { P(10, 20 + y0, 20, 8, brb); P(12, 28 + y0, 16, 3, brb); P(15, 31 + y0, 10, 2, brb); P(10, 20 + y0, 2, 8, brbO); P(16, 22 + y0, 8, 3, peau); P(17, 23 + y0, 6, 1, "#8a2f1a"); P(19, 27 + y0, 1, 4, brbO); }
      if (cfg.barbe === "moustache") { P(15, 21 + y0, 10, 2, brb); P(14, 22 + y0, 1, 2, brb); P(25, 22 + y0, 1, 2, brb); P(15, 21 + y0, 10, 1, teinte(chev, 0.15)); }
      if (cfg.lunettes) {
        const c = "#1f1a24";
        if (cfg.lunettes === "rondes") { [12, 23].forEach((x) => { P(x, 15 + y0, 5, 1, c); P(x, 20 + y0, 5, 1, c); P(x - 1, 16 + y0, 1, 4, c); P(x + 5, 16 + y0, 1, 4, c); }); P(18, 17 + y0, 5, 1, c); }
        else if (cfg.lunettes === "carrees") { [12, 23].forEach((x) => { P(x - 1, 15 + y0, 7, 1, c); P(x - 1, 20 + y0, 7, 1, c); P(x - 1, 15 + y0, 1, 6, c); P(x + 5, 15 + y0, 1, 6, c); }); P(18, 16 + y0, 5, 1, c); }
        else { [12, 23].forEach((x) => { P(x - 1, 15 + y0, 7, 5, "#151018"); P(x, 16 + y0, 2, 1, "#5a8ab8"); }); P(18, 16 + y0, 5, 1, "#151018"); }
        P(10, 16 + y0, 1, 1, c); P(29, 16 + y0, 1, 1, c);
      }
    }
    // --- cheveux ---
    if (!face) { // vu de dos
      if (st !== "chauve") { bloc(10, 6 + y0, 20, 18, chev, cOO, true); P(10, 6 + y0, 4, 18, cO); P(22, 8 + y0, 3, 4, cC); P(16, 7 + y0, 2, 2, cC); }
      if (st === "long") { bloc(10, 20 + y0, 20, 16, chev, cOO); P(10, 20 + y0, 4, 16, cO); }
      if (st === "queue") { bloc(18, 22 + y0, 4, 10, chev, cOO); P(18, 22 + y0, 1, 10, cO); P(18, 21 + y0, 4, 1, "#c0392b"); }
      if (st === "carre") { bloc(10, 20 + y0, 20, 6, chev, cOO); }
      if (st === "bataille") { [[11, 3], [16, 2], [22, 3], [27, 5]].forEach(([x, y]) => { bloc(x, y + y0, 3, 4, chev, cOO); }); }
    } else if (st === "court") {
      bloc(10, 6 + y0, 20, 7, chev, cOO, true); P(10, 13 + y0, 3, 4, chev); P(27, 13 + y0, 3, 4, chev);
      P(13, 12 + y0, 4, 2, chev); P(21, 12 + y0, 3, 1, chev);   // la frange
      P(10, 6 + y0, 4, 7, cO); P(18, 7 + y0, 6, 1, cC); P(14, 9 + y0, 2, 1, cC);
    } else if (st === "bataille") {
      bloc(10, 6 + y0, 20, 7, chev, cOO, true);
      [[10, 2], [15, 0], [21, 1], [26, 3]].forEach(([x, y]) => { bloc(x, y + y0, 4, 6, chev, cOO); P(x + 1, y + 1 + y0, 1, 3, cC); });
      P(11, 13 + y0, 4, 3, chev); P(25, 13 + y0, 4, 3, chev); P(16, 12 + y0, 3, 2, chev); P(22, 12 + y0, 2, 2, chev);
      P(10, 6 + y0, 3, 7, cO);
    } else if (st === "long" || st === "carre") {
      bloc(9, 5 + y0, 22, 9, chev, cOO, true);
      P(9, 14 + y0, 3, st === "long" ? 18 : 10, chev); P(28, 14 + y0, 3, st === "long" ? 18 : 10, chev);
      P(12, 13 + y0, 7, 2, chev); P(21, 13 + y0, 7, 1, chev); P(19, 6 + y0, 1, 8, cO);
      P(9, 5 + y0, 4, 9, cO); P(14, 6 + y0, 4, 1, cC); P(22, 6 + y0, 4, 1, cC);
    } else if (st === "queue") {
      bloc(10, 6 + y0, 20, 7, chev, cOO, true); P(10, 13 + y0, 3, 3, chev); P(27, 13 + y0, 3, 3, chev); P(13, 12 + y0, 5, 2, chev);
      P(10, 6 + y0, 4, 7, cO); P(17, 7 + y0, 6, 1, cC);
      bloc(30, 9 + y0, 4, 13, chev, cOO); P(30, 10 + y0, 3, 1, "#c0392b"); P(31, 12 + y0, 1, 8, cC);
    } else if (st === "chauve") {
      P(15, 9 + y0, 5, 2, pC); P(13, 11 + y0, 2, 1, pC);
    }
    // --- chapeaux ---
    const ch = cfg.chapeau;
    if (ch === "casquette") { bloc(10, 4 + y0, 20, 7, "#2a7fc1", "#174a73", true); P(10, 4 + y0, 4, 7, "#1f5e90"); P(17, 5 + y0, 6, 1, "#5aa8e0"); if (face) { bloc(16, 11 + y0, 15, 2, "#1f5e90", "#174a73"); } else bloc(9, 11 + y0, 15, 2, "#1f5e90", "#174a73"); P(19, 4 + y0, 2, 1, "#ffd966"); }
    if (ch === "bob") { bloc(11, 2 + y0, 18, 8, "#8a9a5b", "#4f5a2e", true); bloc(6, 10 + y0, 28, 2, "#6f7d48", "#4f5a2e"); P(11, 2 + y0, 4, 8, "#6f7d48"); P(15, 3 + y0, 4, 1, "#a7b878"); P(11, 8 + y0, 18, 1, "#4f5a2e"); }
    if (ch === "paille") { bloc(12, 0 + y0, 16, 8, "#e0bc55", "#9a7a28", true); bloc(3, 8 + y0, 34, 3, "#ecc964", "#9a7a28"); P(12, 6 + y0, 16, 2, "#b8382e"); P(12, 0 + y0, 4, 6, "#c9a442"); for (let k = 0; k < 6; k++) P(5 + k * 6, 9 + y0, 2, 1, "#c9a442"); }
    if (ch === "bonnet") { bloc(11, 2 + y0, 18, 8, "#c0392b", "#7a1f16", true); bloc(24, -1 + y0, 6, 5, "#c0392b", "#7a1f16"); bloc(29, -3 + y0, 4, 4, "#f4f1ea", "#b8b2a8"); bloc(9, 9 + y0, 22, 3, "#f4f1ea", "#b8b2a8"); P(11, 2 + y0, 4, 7, "#a02e22"); }
    if (ch === "casque") { bloc(9, 4 + y0, 22, 3, "#2b2b33", "#111116", true); bloc(6, 13 + y0, 4, 8, "#2b2b33", "#111116"); bloc(30, 13 + y0, 4, 8, "#2b2b33", "#111116"); P(7, 15 + y0, 2, 4, "#e66fa0"); P(31, 15 + y0, 2, 4, "#e66fa0"); P(7, 7 + y0, 2, 6, "#2b2b33"); P(31, 7 + y0, 2, 6, "#2b2b33"); if (face) { P(31, 21 + y0, 1, 4, "#2b2b33"); P(28, 24 + y0, 4, 1, "#2b2b33"); } }
    if (ch === "couronne") { bloc(11, 2 + y0, 18, 6, "#e8b42a", "#9a6f10"); [11, 16, 22, 27].forEach((x, k) => bloc(x + (k > 1 ? -1 : 0), -2 + y0 + (k % 3 ? 0 : 1), 3, 4, "#e8b42a", "#9a6f10")); P(18, 4 + y0, 4, 3, "#c0392b"); P(13, 4 + y0, 2, 2, "#3a8dde"); P(25, 4 + y0, 2, 2, "#3a8dde"); P(11, 2 + y0, 18, 1, "#fde68a"); }
    // --- le bras qui fait coucou, à côté de la tête ---
    if (coucou) {
      const yb = yT - 10 + (haut2 ? 0 : 1), xb = haut2 ? 33 : 32;
      bloc(xb, yb, 3, 11, haut, hOO); P(xb + 2, yb, 1, 11, hC);
      bloc(xb - (haut2 ? 0 : 1), yb - 4, 4, 4, peau, pL); P(xb + (haut2 ? 3 : -1), yb - 5, 1, 2, peau);
    }
  }

  // un canevas 40 × 64, agrandi sans flou
  const tampon = document.createElement("canvas");
  tampon.width = GW; tampon.height = GH;
  const gt = tampon.getContext("2d");
  function rendre(cfg, vue, t, salut) {
    gt.clearRect(0, 0, GW, GH);
    gt.save(); gt.translate(0, 4); peindre(gt, cfg || DEFAUT, vue || "face", t || 0, salut); gt.restore();
  }
  function dessiner(ctx, cfg, o) {
    o = o || {};
    rendre(cfg, o.vue, o.t, o.salut);
    const taille = o.taille || 3;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tampon, Math.round((o.x || 0) - (GW / 2) * taille), Math.round((o.y || 0) - GH * taille), GW * taille, GH * taille);
    ctx.restore();
  }
  // juste la tête (pour les classements) : un carré de 28 × 28
  function tete(ctx, cfg, x, y, taille) {
    rendre(cfg, "face", 0, false);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tampon, 6, 3, 28, 28, x, y, 28 * taille, 28 * taille);
    ctx.restore();
  }
  function canevas(cfg, o) {
    o = o || {};
    const c = document.createElement("canvas");
    const tl = o.taille || 3;
    c.width = (o.tete ? 28 : GW) * tl; c.height = (o.tete ? 28 : GH) * tl;
    c.className = o.classe || "avatar-canevas";
    const g = c.getContext("2d");
    if (o.tete) tete(g, cfg, 0, 0, tl);
    else if (!o.anime) dessiner(g, cfg, { x: (GW / 2) * tl, y: GH * tl, taille: tl });
    else {
      let t = 0, dernier = performance.now();
      const tour = (now) => {
        if (!c.isConnected && t > 0.5) return;
        t += Math.min(0.05, (now - dernier) / 1000); dernier = now;
        g.clearRect(0, 0, c.width, c.height);
        dessiner(g, cfg, { x: (GW / 2) * tl, y: GH * tl, taille: tl, t, salut: o.salut && t < (o.dureeSalut || 2.5) });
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

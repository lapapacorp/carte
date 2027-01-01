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
    { id: "queue", nom: "Queue de cheval" }, { id: "carre", nom: "Carré" }, { id: "chauve", nom: "Rasé" },
    { id: "chignon", nom: "Chignon" }, { id: "couettes", nom: "Couettes" }, { id: "tresses", nom: "Tresses" },
    { id: "afro", nom: "Afro" }, { id: "boucles", nom: "Boucles longues" }, { id: "meche", nom: "Mèche de côté" },
    { id: "crete", nom: "Crête" }, { id: "milong", nom: "Mi-longs" }
  ];
  const LUNETTES = [{ id: "", nom: "Aucune" }, { id: "rondes", nom: "Rondes" }, { id: "carrees", nom: "Carrées" }, { id: "soleil", nom: "De soleil" }];
  const BARBES = [{ id: "", nom: "Aucune" }, { id: "courte", nom: "Courte" }, { id: "longue", nom: "Longue" }, { id: "moustache", nom: "Moustache" }];
  const SILHOUETTES = [{ id: "droite", nom: "Droite" }, { id: "neutre", nom: "Entre-deux" }, { id: "cintree", nom: "Cintrée" }];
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
    { id: "couronnechampion", type: "chapeau", nom: "Couronne des champions", recompense: "top1" },
    { id: "sweat", type: "tenue", nom: "Sweat à capuche", prix: 200 },
    { id: "salopette", type: "tenue", nom: "Salopette", prix: 300 },
    { id: "gilet", type: "tenue", nom: "Gilet de pêche", prix: 500 },
    { id: "pullnoel", type: "tenue", nom: "Pull de Noël", prix: 450 },
    { id: "costume", type: "tenue", nom: "Costume chic", prix: 900 },
    { id: "echarpe", type: "accessoire", nom: "Écharpe", prix: 150 },
    { id: "noeud", type: "accessoire", nom: "Nœud papillon", prix: 200 },
    // --- la grande boutique (décembre 2026) ---
    { id: "bandana", type: "chapeau", nom: "Bandana", prix: 200 },
    { id: "chat", type: "chapeau", nom: "Oreilles de chat", prix: 350 },
    { id: "toque", type: "chapeau", nom: "Toque de chef", prix: 400 },
    { id: "cowboy", type: "chapeau", nom: "Chapeau de cowboy", prix: 500 },
    { id: "hautdeforme", type: "chapeau", nom: "Haut-de-forme", prix: 700 },
    { id: "pirate", type: "chapeau", nom: "Tricorne de pirate", prix: 800 },
    { id: "viking", type: "chapeau", nom: "Casque viking", prix: 900 },
    { id: "sorcier", type: "chapeau", nom: "Chapeau de sorcier", prix: 1200 },
    { id: "mariniere", type: "tenue", nom: "Marinière", prix: 250 },
    { id: "carreaux", type: "tenue", nom: "Chemise à carreaux", prix: 300 },
    { id: "maillot", type: "tenue", nom: "Maillot de foot n°10", prix: 350 },
    { id: "hawaienne", type: "tenue", nom: "Chemise hawaïenne", prix: 400 },
    { id: "doudoune", type: "tenue", nom: "Doudoune", prix: 500 },
    { id: "cuir", type: "tenue", nom: "Veste en cuir", prix: 700 },
    { id: "short", type: "jambes", nom: "Short", prix: 150 },
    { id: "jogging", type: "jambes", nom: "Jogging", prix: 200 },
    { id: "jean", type: "jambes", nom: "Jean", prix: 250 },
    { id: "cargo", type: "jambes", nom: "Pantalon cargo", prix: 300 },
    { id: "ski", type: "jambes", nom: "Pantalon de ski", prix: 400 },
    { id: "kilt", type: "jambes", nom: "Kilt écossais", prix: 500 },
    { id: "lutin", type: "complet", nom: "Tenue de lutin", prix: 900 },
    { id: "plongeur", type: "complet", nom: "Combinaison de plongée", prix: 1000 },
    { id: "perenoel", type: "complet", nom: "Costume de Père Noël", prix: 1200 },
    { id: "astronaute", type: "complet", nom: "Combinaison d'astronaute", prix: 1500 },
    { id: "chevalier", type: "complet", nom: "Armure de chevalier", prix: 1800 },
    { id: "magicien", type: "complet", nom: "Robe de magicien", prix: 2000 },
    { id: "montre", type: "main", nom: "Montre", prix: 200 },
    { id: "gants", type: "main", nom: "Gants en laine", prix: 200 },
    { id: "tasse", type: "main", nom: "Chocolat chaud", prix: 250 },
    { id: "sucredorge", type: "main", nom: "Sucre d'orge", prix: 250 },
    { id: "manette", type: "main", nom: "Manette", prix: 400 },
    { id: "lanterne", type: "main", nom: "Lanterne", prix: 500 },
    { id: "canne", type: "main", nom: "Canne à pêche", prix: 600 },
    { id: "epee", type: "main", nom: "Épée", prix: 900 },
    { id: "baguette", type: "main", nom: "Baguette magique", prix: 1200 },
    { id: "sacados", type: "dos", nom: "Sac à dos", prix: 300 },
    { id: "cape", type: "dos", nom: "Cape de héros", prix: 800 },
    { id: "ailes", type: "dos", nom: "Ailes de fée", prix: 1500 },
    { id: "collier", type: "accessoire", nom: "Collier de fleurs", prix: 250 },
    { id: "medaille", type: "accessoire", nom: "Médaille d'or", prix: 600 },
    // --- Noël 2026 : encore du stuff ! ---
    { id: "melon", type: "chapeau", nom: "Chapeau melon", prix: 600 },
    { id: "fleurs", type: "chapeau", nom: "Couronne de fleurs", prix: 400 },
    { id: "champi", type: "chapeau", nom: "Chapeau champignon", prix: 500 },
    { id: "antennes", type: "chapeau", nom: "Antennes d'alien", prix: 450 },
    { id: "ours", type: "chapeau", nom: "Bonnet oreilles d'ours", prix: 550 },
    { id: "tshirtpixel", type: "tenue", nom: "T-shirt cœur pixel", prix: 200 },
    { id: "kimono", type: "tenue", nom: "Kimono vagues", prix: 700 },
    { id: "tutu", type: "jambes", nom: "Tutu rose", prix: 350 },
    { id: "ninja", type: "complet", nom: "Tenue de ninja", prix: 1500 },
    { id: "pyjama", type: "complet", nom: "Pyjama étoilé", prix: 600 },
    { id: "ballon", type: "main", nom: "Ballon cœur", prix: 300 },
    { id: "parapluie", type: "main", nom: "Parapluie jaune", prix: 400 },
    { id: "bouquet", type: "main", nom: "Bouquet de fleurs", prix: 350 },
    { id: "pizza", type: "main", nom: "Part de pizza", prix: 200 },
    { id: "bouclier", type: "dos", nom: "Bouclier en bois", prix: 800 },
    { id: "bandanacou", type: "accessoire", nom: "Bandana au cou", prix: 200 },
    { id: "casquecou", type: "accessoire", nom: "Casque audio au cou", prix: 300 },
    // 💸 les EXCLUSIFS : uniquement en papamoula (la monnaie du bot StreamElements)
    // — les petits prix, pour les nouveaux du chat (1 h de live ≈ 60 PM)
    { id: "sucette", type: "main", nom: "Sucette arc-en-ciel", pm: 500 },
    { id: "noeudpap", type: "accessoire", nom: "Nœud papillon rouge", pm: 500 },
    { id: "helice", type: "chapeau", nom: "Casquette à hélice", pm: 500 },
    { id: "peluche", type: "main", nom: "Nounours en peluche", pm: 2000 },
    { id: "drapeau", type: "main", nom: "Drapeau Papajoue", pm: 2000 },
    { id: "lauriers", type: "chapeau", nom: "Couronne de lauriers", pm: 2000 },
    { id: "sabrelaser", type: "main", nom: "Sabre lumineux", pm: 5000 },
    { id: "echarpearc", type: "accessoire", nom: "Écharpe arc-en-ciel", pm: 5000 },
    { id: "bonnetpj", type: "chapeau", nom: "Bonnet Papajoue", pm: 5000 },
    // — les très rares
    { id: "aureole", type: "chapeau", nom: "Auréole dorée", pm: 150000 },
    { id: "dragon", type: "chapeau", nom: "Casque de dragon", pm: 300000 },
    { id: "diademe", type: "chapeau", nom: "Couronne de diamants", pm: 400000 },
    { id: "papajoue", type: "complet", nom: "Sweat officiel Papajoue", pm: 100000 },
    { id: "armuredor", type: "complet", nom: "Armure dorée légendaire", pm: 800000 },
    { id: "ange", type: "complet", nom: "Toge d'ange (avec ailes)", pm: 400000 },
    { id: "armuredemon", type: "complet", nom: "Armure démoniaque", pm: 200000 },
    { id: "armuredemonv", type: "complet", nom: "Armure démoniaque violette", pm: 200000 },
    { id: "armurerose", type: "complet", nom: "Armure rose paillettes", pm: 200000 },
    { id: "sceptre", type: "main", nom: "Sceptre royal", pm: 200000 },
    { id: "epeefeu", type: "main", nom: "Épée de feu", pm: 450000 },
    { id: "hermine", type: "dos", nom: "Cape royale d'hermine", pm: 250000 },
    { id: "angeailes", type: "dos", nom: "Ailes d'ange", pm: 350000 },
    { id: "dragonailes", type: "dos", nom: "Ailes de dragon", pm: 600000 },
    { id: "bebedragon", type: "compagnon", nom: "Bébé dragon", pm: 150000 },
    { id: "darwin", type: "compagnon", nom: "Darwin, le chien de Papa", pm: 200000 },
    { id: "casqueneon", type: "chapeau", nom: "Casque gamer néon", pm: 120000 },
    { id: "cornelicorne", type: "chapeau", nom: "Corne de licorne", pm: 200000 },
    { id: "cornesdiable", type: "chapeau", nom: "Cornes de diable", pm: 150000 },
    { id: "pulllicorne", type: "tenue", nom: "Pull licorne", pm: 120000 },
    { id: "paillettes", type: "tenue", nom: "Veste à paillettes dorées", pm: 180000 },
    { id: "pantpaillettes", type: "jambes", nom: "Pantalon à paillettes", pm: 150000 },
    { id: "princesse", type: "complet", nom: "Robe de princesse", pm: 300000 },
    { id: "dino", type: "complet", nom: "Pyjama dinosaure", pm: 350000 },
    { id: "smokingor", type: "complet", nom: "Smoking doré", pm: 500000 },
    { id: "guitare", type: "main", nom: "Guitare électrique", pm: 250000 },
    { id: "micro", type: "main", nom: "Micro doré", pm: 180000 },
    { id: "papillon", type: "dos", nom: "Ailes de papillon", pm: 400000 },
    { id: "jetpack", type: "dos", nom: "Jetpack", pm: 700000 },
    { id: "collieror", type: "accessoire", nom: "Grosse chaîne en or", pm: 200000 },
    { id: "chatroux", type: "compagnon", nom: "Petit chat roux", pm: 80000 },
    { id: "hibou", type: "compagnon", nom: "Hibou", pm: 60000 },
    { id: "minilicorne", type: "compagnon", nom: "Mini licorne", pm: 120000 },
    { id: "lapin", type: "compagnon", nom: "Petit lapin", pm: 25000 },
    { id: "cochondinde", type: "compagnon", nom: "Cochon d'Inde", pm: 25000 },
    { id: "perroquet", type: "compagnon", nom: "Perroquet (sur l'épaule)", pm: 40000 },
    { id: "argent", type: "teinture", nom: "Cheveux argent brillant", pm: 250000 },
    { id: "arcenciel", type: "teinture", nom: "Cheveux des fiertés", pm: 250000 },
    { id: "licorne", type: "teinture", nom: "Cheveux licorne pastel", pm: 300000 },
    { id: "neige", type: "teinture", nom: "Cheveux givrés", pm: 200000 },
    { id: "galaxie", type: "teinture", nom: "Cheveux galaxie", pm: 400000 },
    { id: "feu", type: "teinture", nom: "Cheveux de feu", pm: 450000 }
  ];
  // 💸 les articles normaux s'achètent aussi en papamoula : 1 pièce = 50 papamoula
  const TAUX_PM = 50;
  BOUTIQUE.forEach((x) => { if (x.recompense) { x.exclusif = false; x.prix = 0; x.pm = 0; return; } x.exclusif = !x.prix; if (!x.pm) x.pm = x.prix * TAUX_PM; });
  // les rayons de la boutique (un onglet chacun) ; « aucun » = le choix pour l'enlever
  const RAYONS = [
    { type: "chapeau", nom: "🎩 Chapeaux", aucun: "Sans chapeau" },
    { type: "tenue", nom: "👕 Hauts", aucun: "Haut de base" },
    { type: "jambes", nom: "👖 Bas", aucun: "Pantalon de base" },
    { type: "complet", nom: "🦸 Tenues complètes", aucun: "Aucune" },
    { type: "main", nom: "🪄 Dans la main", aucun: "Main libre" },
    { type: "dos", nom: "🎒 Dans le dos", aucun: "Rien" },
    { type: "accessoire", nom: "🧣 Au cou", aucun: "Aucun" },
    { type: "compagnon", nom: "🐾 Compagnon", aucun: "Personne" },
    { type: "teinture", nom: "✨ Teintures", aucun: "Couleur normale" }
  ];

  const DEFAUT = {
    peau: PEAUX[2], coiffure: "court", cheveux: CHEVEUX_COUL[1], yeux: YEUX[0], lunettes: "", barbe: "",
    haut: TENUES[1], bas: PANTALONS[0], morpho: "moyen", silhouette: "droite", bouche: "content", chapeau: "", tenue: "", accessoire: "", jambes: "", complet: "", main: "", dos: "", compagnon: "", teinture: ""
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
  // 🪄 l'objet en main est dessiné à part puis recopié penché, pixel par pixel (rotation « au plus proche » : ça reste net)
  let calque = null;
  function calqueObjet() {
    if (!calque) { const c = document.createElement("canvas"); c.width = GW; c.height = GH + 8; calque = c.getContext("2d", { willReadFrequently: true }); }
    calque.clearRect(0, 0, GW, GH + 8); return calque;
  }
  // l'objet penché a son propre calque, plus large que l'avatar : sinon le bout de l'épée sort du cadre et disparaît
  const MARGE = 12, tamponObjet = document.createElement("canvas");
  tamponObjet.width = GW + 2 * MARGE; tamponObjet.height = GH;
  const go = tamponObjet.getContext("2d");
  // et un calque derrière le perso, aussi large, pour les grandes ailes qui dépassent du cadre
  const tamponDos = document.createElement("canvas"); tamponDos.width = GW + 2 * MARGE; tamponDos.height = GH;
  const gd = tamponDos.getContext("2d"); gd.setTransform(1, 0, 0, 1, MARGE, 4);
  function pencherObjet(g, px, py, a) {
    const W2 = GW, H2 = GH + 8, d = calque.getImageData(0, 0, W2, H2).data, co = Math.cos(a), si = Math.sin(a);
    for (let y = 0; y < H2; y++) for (let x = -MARGE; x < W2; x++) {
      // pixel d'arrivée (x, y) : d'où vient-il avant la rotation ?
      const dx = x + 0.5 - px, dy = y + 0.5 - py, sx = Math.floor(px + dx * co + dy * si), sy = Math.floor(py - dx * si + dy * co);
      if (sx < 0 || sy < 0 || sx >= W2 || sy >= H2) continue;
      const i = (sy * W2 + sx) * 4; if (d[i + 3] < 20) continue;
      go.fillStyle = "rgba(" + d[i] + "," + d[i + 1] + "," + d[i + 2] + "," + (d[i + 3] / 255) + ")"; go.fillRect(x + MARGE, y + 4, 1, 1);
    }
  }
  function peindre(g, cfg, vue, t, salut) {
    let cible = g; // où l'on dessine (l'objet en main passe par un calque à part, pour être penché)
    const P = (x, y, w, h, c) => { if (w > 0 && h > 0) { cible.fillStyle = c; cible.fillRect(x, y, w, h); } };
    // un bloc avec un contour de la couleur sombre (pas du noir pur : plus doux, façon jeu de ferme)
    const bloc = (x, y, w, h, c, contour, arrondi) => {
      P(x - 1, y, w + 2, h, contour); P(x, y - 1, w, h + 2, contour);
      if (!arrondi) { P(x - 1, y - 1, 1, 1, contour); P(x + w, y - 1, 1, 1, contour); P(x - 1, y + h, 1, 1, contour); P(x + w, y + h, 1, 1, contour); }
      P(x, y, w, h, c);
    };
    const ovale = (cx, cy, rx, ry, c, contour) => {
      for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) {
        const v = (x * x) / ((rx + 0.5) * (rx + 0.5)) + (y * y) / ((ry + 0.5) * (ry + 0.5)), v2 = (x * x) / ((rx + 1.5) * (rx + 1.5)) + (y * y) / ((ry + 1.5) * (ry + 1.5));
        if (v <= 1) P(cx + x, cy + y, 1, 1, c); else if (v2 <= 1) P(cx + x, cy + y, 1, 1, contour);
      }
    };
    const face = vue !== "dos";
    const dy = cfg.morpho === "petit" ? 3 : cfg.morpho === "grand" ? -2 : 0;
    const jambe = cfg.morpho === "petit" ? 6 : cfg.morpho === "grand" ? 11 : 8;
    const respire = Math.sin((t || 0) * 2.2) > 0.6 ? 1 : 0;
    const y0 = dy + respire;
    const peau = cfg.peau, pO = teinte(peau, -0.16), pOO = teinte(peau, -0.32), pC = teinte(peau, 0.18), pL = teinte(peau, -0.45);
    const chev = cfg.cheveux, cO = teinte(chev, -0.28), cOO = teinte(chev, -0.5), cC = teinte(chev, 0.28);
    let haut = cfg.haut, bas = cfg.bas;
    // une tenue complète remplace le haut ET le bas
    const COMPLETS = { perenoel: ["#c0392b", "#c0392b"], lutin: ["#2e8b57", "#c0392b"], chevalier: ["#a8b0bc", "#8a929e"], magicien: ["#5a3d9a", "#5a3d9a"], astronaute: ["#e8ecf2", "#e8ecf2"], plongeur: ["#1d2530", "#1d2530"], papajoue: ["#7fc8f8", "#2d4a7a"], armuredor: ["#e8b42a", "#c9961a"], armuredemon: ["#1a1418", "#141014"], ange: ["#f8f6f0", "#f8f6f0"], armuredemonv: ["#1a1420", "#120e18"], armurerose: ["#f48fc0", "#e06aa8"], ninja: ["#1d1d24", "#1d1d24"], princesse: ["#f48fc0", "#f48fc0"], dino: ["#4caf50", "#4caf50"], smokingor: ["#d4a62a", "#1f1f26"], pyjama: ["#5a7fd8", "#5a7fd8"] };
    const CP = COMPLETS[cfg.complet] ? cfg.complet : "";
    // 👼 la toge d'ange vient avec ses grandes ailes blanches (sauf si on a choisi autre chose dans le dos)
    if (CP === "ange" && !cfg.dos) cfg = Object.assign({}, cfg, { dos: "angeailes" });
    const TN = CP ? "" : cfg.tenue, JB = CP ? "" : cfg.jambes;
    const HAUTS = { tshirtpixel: "#1f1f26", kimono: "#2a5fa8", pulllicorne: "#f7b8d8", paillettes: "#e8b42a", hawaienne: "#2f7fd0", mariniere: "#f4f1ea", cuir: "#23232b", doudoune: "#e8742a", carreaux: "#b8302a", maillot: "#2457c8" };
    if (HAUTS[TN]) haut = HAUTS[TN];
    const BAS = { tutu: "#3b4a6a", pantpaillettes: "#b8c2d0", jean: "#3b6aa8", kilt: "#2f6b3a", ski: "#e8c02a", jogging: "#7d8590", cargo: "#7a7a4a" };
    if (BAS[JB]) bas = BAS[JB];
    if (TN === "salopette") bas = "#3a6fb0";
    if (TN === "gilet") haut = "#6b7a3a";
    if (TN === "pullnoel") haut = "#c0392b";
    if (TN === "costume") { haut = "#2a3140"; bas = "#2a3140"; }
    if (CP) { haut = COMPLETS[CP][0]; bas = COMPLETS[CP][1]; }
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
    if (face && (st === "boucles" || st === "milong")) {
      const lg = st === "boucles" ? 21 : 13;
      bloc(8, 13 + y0, 24, lg, cO, cOO);
      if (st === "boucles") for (let r = 0; r < lg; r += 3) { P(7 - (r % 2), 14 + y0 + r, 2, 2, cO); P(31 + (r % 2), 14 + y0 + r, 2, 2, cO); }
    }
    if (face && st === "afro") ovale(20, 12 + y0, 13, 11, cO, cOO);
    // --- ce qu'on porte dans le dos, DERRIÈRE le corps (vu de face) ---
    // ailes d'ange et de dragon (exclusifs) : de grandes ailes derrière
    const grandesAiles = (c1, c2, c3) => [[1, 1], [31, -1]].forEach(([x, sens]) => {
      for (let r = 0; r < 22; r++) { const w = Math.min(9, r < 8 ? 2 + r : 25 - r); if (w <= 0) continue; P(sens > 0 ? x + 9 - w : x, yT - 14 + r, w, 1, r % 3 === 0 ? c2 : c1); }
      for (let k = 0; k < 4; k++) P(sens > 0 ? x + 7 - k * 2 : x + 1 + k * 2, yT - 12 + k * 4, 1, 10 - k * 2, c3);
    });
    // 🪽 grandes ailes à plumes : contour, rangées de plumes, longues rémiges en bas, battement doux
    // racine = x où l'aile part du dos ; sens = -1 vers la gauche, +1 vers la droite
    // dessinées sur le calque de derrière (surDos = le perso est vu de dos : l'aile passe aussi PAR-DESSUS le dos, et part plus bas, des omoplates)
    const ailesPlumes = (racines, C, C2, OMB, BORD, lueur, surDos) => { const avant = cible; cible = surDos || gd; const dy = surDos ? 6 : 0;
      racines.forEach(([x0, sens]) => {
        const bat = Math.round(Math.sin((t || 0) * 2.2) * 1.5);
        // chaque rangée : [début, fin] en pixels vers l'extérieur. Le haut de l'aile monte en pointe vers l'extérieur, comme une vraie aile d'ange
        const RANGS = [[14, 16], [12, 17], [10, 18], [8, 18], [6, 18], [4, 18], [2, 18], [0, 17], [0, 17], [0, 17], [0, 16], [0, 16], [0, 15], [0, 14], [0, 13], [0, 11]];
        const X = (k) => sens > 0 ? x0 + k : x0 - k; // k pixels vers l'extérieur
        const Y = (y, k) => y - Math.round(bat * k / 18); // le bout de l'aile bouge plus que la base
        RANGS.forEach(([a, b], r) => {
          const y = yT - 18 + r + dy;
          for (let k = a; k <= b; k++) P(X(k), Y(y, k), 1, 1, r > 9 ? C2 : C);
          P(X(a), Y(y, a), 1, 1, BORD); P(X(b + 1), Y(y, b + 1), 1, 1, BORD); // contours
          if (r === 0) for (let k = a; k <= b; k++) P(X(k), Y(y - 1, k), 1, 1, BORD);
          if (r > 5 && r % 3 === 0) for (let k = a + 2; k < b - 1; k += 2) P(X(k), Y(y, k), 1, 1, OMB); // les rangées de plumes
        });
        // les grandes rémiges du bas, qui pendent en éventail, de plus en plus longues vers l'extérieur
        for (let k = 0; k < 7; k++) { const xx = X(1 + k * 2), l = 2 + k, y = Y(yT - 2 + dy, 1 + k * 2);
          P(xx, y, 1, l, C); P(sens > 0 ? xx + 1 : xx - 1, y, 1, l - 1, C2); P(xx, y + l, 1, 1, BORD); P(sens > 0 ? xx + 1 : xx - 1, y + l - 1, 1, 1, BORD); }
        if (lueur && Math.sin((t || 0) * 3 + x0) > 0.3) { P(X(8), yT - 12 + dy, 1, 1, lueur); P(X(13), yT - 6 + dy, 1, 1, lueur); P(X(5), yT - 2 + dy, 1, 1, lueur); }
      });
      cible = avant; };
    const ANGE = ["#ffffff", "#e6eef9", "#c3d0e6", "#8ea0c0", "#fff6c8"];
    const gd6 = () => gd; // (le calque de derrière, pour la vue de dos)
    if (cfg.dos === "angeailes" && face) ailesPlumes([[10, -1], [29, 1]], ...ANGE);
    if (cfg.dos === "papillon" && face) grandesAiles("#ff9a3a", "#ffb347", "#2a1a10");
    if (cfg.dos === "jetpack" && face) { bloc(9, yT, 3, 10, "#9aa3b0", "#4a525e"); bloc(28, yT, 3, 10, "#9aa3b0", "#4a525e"); }
    if (cfg.dos === "bouclier" && face) bloc(6, yT + 1, 4, 10, "#8a5a2b", "#4a2a10");
    if (cfg.dos === "dragonailes" && face) grandesAiles("#c0392b", "#a02a20", "#4a0a08");
    if (cfg.dos === "hermine" && face) { bloc(9, yT + 2, 22, 11 + jambe, "#a01a20", "#5a0a10"); P(9, yT + 2, 2, 11 + jambe, "#7a1018"); }
    if (cfg.dos === "ailes") {
      [[2, 1], [31, -1]].forEach(([x, sens]) => {
        const xx = (k) => sens > 0 ? x + k : x + 7 - k;
        for (let r = 0; r < 18; r++) { const w = Math.min(9, r < 9 ? 3 + r : 21 - r); P(sens > 0 ? x + 8 - w : x - 1, yT - 10 + r, w, 1, r % 4 === 1 ? "#e9f6ff" : r % 4 === 3 ? "#a8d6fa" : "#bfe3ff"); }
        P(xx(2), yT - 4, 1, 1, "#ffffff"); P(xx(4), yT + 1, 1, 1, "#ffffff");
      });
    }
    if (cfg.dos === "cape" && face) { bloc(9, yT + 2, 22, 11 + jambe, "#b8302a", "#6a1410"); P(9, yT + 2, 2, 11 + jambe, "#8a2018"); }
    // --- jambes et chaussures ---
    bloc(13, yJ, 14, jambe, bas, bOO);
    P(13, yJ, 3, jambe, bO);
    P(19, yJ + 2, 2, jambe - 2, bOO);                 // l'écart entre les jambes
    P(24, yJ, 1, jambe - 1, teinte(bas, 0.15));
    let chaus = "#5a3b28", chausO = "#3a2618";
    if (CP === "perenoel") { chaus = "#1f1a1a"; chausO = "#000000"; }
    if (CP === "lutin") { chaus = "#2e8b57"; chausO = "#174a2e"; }
    if (CP === "astronaute") { chaus = "#c9ced6"; chausO = "#7a8290"; }
    if (CP === "chevalier") { chaus = "#8a929e"; chausO = "#4a525e"; }
    // le bas des jambes : short, kilt, rayures…
    if (JB === "short" || JB === "kilt") {
      const yk = yJ + (JB === "kilt" ? 6 : 4), hk = yJ + jambe - yk;
      g.clearRect(19, yk, 2, hk);
      P(13, yk, 6, hk, peau); P(21, yk, 6, hk, peau); P(12, yk, 1, hk, pL); P(18, yk, 1, hk, pL); P(21, yk, 1, hk, pL); P(27, yk, 1, hk, pL);
      if (JB === "kilt") { P(13, yJ + jambe - 3, 6, 3, "#f4f1ea"); P(21, yJ + jambe - 3, 6, 3, "#f4f1ea"); bloc(12, yJ - 1, 16, 7, bas, bOO); for (let k = 0; k < 4; k++) { P(13 + k * 4, yJ - 1, 1, 7, "#c0392b"); } P(12, yJ + 2, 16, 1, "#1f3a22"); }
    }
    if (JB === "jean") { P(14, yJ + Math.floor(jambe / 2), 3, 1, "#6a95cf"); P(23, yJ + Math.floor(jambe / 2), 3, 1, "#6a95cf"); P(16, yJ, 1, jambe, "#2d5590"); P(24, yJ, 1, jambe, "#2d5590"); }
    if (JB === "ski") { P(13, yJ, 1, jambe, "#1f2937"); P(26, yJ, 1, jambe, "#1f2937"); P(13, yJ + jambe - 2, 14, 1, "#1f2937"); }
    if (JB === "jogging") { P(13, yJ, 1, jambe, "#f4f1ea"); P(26, yJ, 1, jambe, "#f4f1ea"); P(13, yJ + jambe - 1, 6, 1, bOO); P(21, yJ + jambe - 1, 6, 1, bOO); }
    if (JB === "cargo") { P(13, yJ + 2, 3, 3, bO); P(24, yJ + 2, 3, 3, bO); P(13, yJ + 2, 3, 1, bOO); P(24, yJ + 2, 3, 1, bOO); }
    if (JB === "tutu") { bloc(10, yJ - 1, 20, 5, "#f7a8d0", "#c05a90"); for (let k = 0; k < 6; k++) P(11 + k * 3, yJ + 3, 2, 1, "#ffd0e8"); P(11, yJ, 18, 1, "#ffd0e8"); }
    if (JB === "pantpaillettes") for (let k = 0; k < 9; k++) P(13 + ((k * 5) % 13), yJ + ((k * 3 + Math.floor((t || 0) * 4)) % jambe), 1, 1, "#ffffff");
    if (CP === "pyjama") for (let k = 0; k < 4; k++) P(14 + k * 3, yJ + 1 + (k % 2) * 3, 1, 1, "#ffe066");
    if (CP === "ninja") { P(13, yJ + jambe - 2, 14, 1, "#3a3a46"); }
    if (CP === "lutin") for (let r = 1; r < jambe; r += 2) { P(13, yJ + r, 6, 1, "#f4f1ea"); P(21, yJ + r, 6, 1, "#f4f1ea"); }
    if (CP === "plongeur") { P(13, yJ, 1, jambe, "#2a8fd0"); P(26, yJ, 1, jambe, "#2a8fd0"); }
    if (CP === "chevalier") { P(13, yJ + 3, 14, 1, "#5a626e"); P(14, yJ + 4, 4, 1, "#d4dae2"); P(22, yJ + 4, 4, 1, "#d4dae2"); }
    bloc(12, yJ + jambe, 7, 3, chaus, chausO); bloc(21, yJ + jambe, 7, 3, chaus, chausO);
    P(13, yJ + jambe, 3, 1, teinte(chaus, 0.25)); P(22, yJ + jambe, 3, 1, teinte(chaus, 0.25));
    if (CP === "plongeur") { bloc(9, yJ + jambe + 1, 9, 2, "#e8c02a", "#9a7a10"); bloc(22, yJ + jambe + 1, 9, 2, "#e8c02a", "#9a7a10"); }
    if (CP === "lutin") { P(11, yJ + jambe, 1, 1, "#2e8b57"); P(28, yJ + jambe, 1, 1, "#2e8b57"); P(10, yJ + jambe - 1, 1, 1, "#ffd966"); P(29, yJ + jambe - 1, 1, 1, "#ffd966"); }
    // --- buste ---
    bloc(12, yT, 16, 13, haut, hOO);
    P(12, yT, 3, 13, hO); P(12, yT + 11, 16, 2, hO); P(25, yT + 1, 1, 9, hC);
    if (face) P(17, yT, 6, 1, pO); // le col
    if (TN === "salopette") { P(14, yT + 5, 12, 8, bas); P(14, yT, 2, 5, bas); P(24, yT, 2, 5, bas); P(15, yT + 2, 1, 1, "#ffd966"); P(24, yT + 2, 1, 1, "#ffd966"); P(17, yT + 7, 6, 3, bO); }
    if (TN === "gilet") { P(13, yT + 4, 5, 4, hOO); P(22, yT + 4, 5, 4, hOO); P(14, yT + 5, 3, 1, hC); P(23, yT + 5, 3, 1, hC); P(19, yT, 2, 13, hOO); }
    if (TN === "sweat") { P(14, yT - 1, 12, 2, hO); P(17, yT + 1, 1, 4, "#f4f1ea"); P(22, yT + 1, 1, 4, "#f4f1ea"); P(15, yT + 7, 10, 4, hO); P(16, yT + 8, 8, 1, hOO); }
    if (TN === "pullnoel") { for (let k = 0; k < 8; k++) P(12 + k * 2, yT + 3, 1, 1, "#f4f1ea"); for (let k = 0; k < 8; k++) P(13 + k * 2, yT + 9, 1, 1, "#f4f1ea"); P(18, yT + 5, 4, 3, "#2e8b57"); P(19, yT + 4, 2, 1, "#2e8b57"); P(19, yT + 8, 2, 1, "#7a4a26"); }
    if (TN === "costume" && face) { P(17, yT, 6, 9, "#f4f1ea"); P(19, yT + 1, 2, 7, "#b8382e"); P(16, yT, 1, 9, hOO); P(23, yT, 1, 9, hOO); }
    // nouveaux hauts
    if (TN === "hawaienne") { [[13, 2], [17, 6], [22, 3], [25, 8], [14, 9], [20, 10]].forEach(([x, y], k) => { P(x, yT + y, 2, 2, k % 2 ? "#ffd966" : "#f19aa7"); P(x, yT + y, 1, 1, "#ffffff"); }); if (face) { P(18, yT, 4, 3, peau); P(17, yT, 1, 3, hOO); P(22, yT, 1, 3, hOO); } }
    if (TN === "mariniere") for (let k = 0; k < 6; k++) P(12, yT + 1 + k * 2, 16, 1, "#2a4f9a");
    if (TN === "cuir") { if (face) { P(19, yT, 1, 13, "#c9c9c9"); P(15, yT, 3, 3, "#3a3a46"); P(22, yT, 3, 3, "#3a3a46"); } P(12, yT + 11, 16, 2, "#15151a"); }
    if (TN === "doudoune") { [3, 6, 9].forEach((y) => P(12, yT + y, 16, 1, hOO)); if (face) P(19, yT, 2, 13, hO); P(13, yT - 1, 14, 2, hO); }
    if (TN === "carreaux") { [15, 19, 23].forEach((x) => P(x, yT, 1, 13, "#2a0d0d")); [3, 7, 10].forEach((y) => P(12, yT + y, 16, 1, "#2a0d0d")); }
    if (TN === "maillot") { P(12, yT + 10, 16, 1, "#f4f1ea"); if (face) { P(14, yT + 3, 2, 2, "#f4f1ea"); P(17, yT, 6, 1, "#f4f1ea"); } else { P(15, yT + 2, 2, 7, "#f4f1ea"); P(19, yT + 2, 5, 7, "#f4f1ea"); P(20, yT + 3, 3, 5, haut); } }
    if (TN === "tshirtpixel" && face) { P(17, yT + 3, 2, 1, "#e74c3c"); P(21, yT + 3, 2, 1, "#e74c3c"); P(16, yT + 4, 8, 2, "#e74c3c"); P(17, yT + 6, 6, 1, "#e74c3c"); P(18, yT + 7, 4, 1, "#e74c3c"); P(19, yT + 8, 2, 1, "#e74c3c"); P(17, yT + 4, 1, 1, "#ff9a9a"); }
    if (TN === "kimono") { [[13, 3], [22, 5], [15, 9], [24, 10]].forEach(([x, y]) => { P(x, yT + y, 3, 1, "#cfe6ff"); P(x + 1, yT + y - 1, 1, 1, "#cfe6ff"); }); P(12, yT + 7, 16, 2, "#c0392b"); if (face) { P(17, yT, 1, 4, "#f4f1ea"); P(18, yT + 3, 1, 3, "#f4f1ea"); P(22, yT, 1, 4, "#f4f1ea"); P(21, yT + 3, 1, 3, "#f4f1ea"); } }
    if (TN === "pulllicorne") { [3, 7, 10].forEach((y) => P(12, yT + y, 16, 1, "#a8d8ff")); if (face) { P(19, yT + 4, 2, 2, "#ffffff"); P(20, yT + 2, 1, 2, "#ffe066"); } }
    if (TN === "paillettes") { for (let k = 0; k < 12; k++) P(12 + ((k * 7) % 16), yT + ((k * 5 + Math.floor((t || 0) * 5)) % 13), 1, 1, k % 3 ? "#fff3b0" : "#ffffff"); if (face) { P(18, yT, 4, 4, "#1f1f26"); } }
    // tenues complètes
    if (CP === "ninja") { P(12, yT + 7, 16, 2, "#c0392b"); if (face) { P(14, yT, 5, 2, "#2a2a34"); P(21, yT, 5, 2, "#2a2a34"); } }
    if (CP === "princesse") {
      bloc(10, yJ - 2, 20, jambe + 2, haut, hOO); P(10, yJ - 2, 3, jambe + 2, hO);
      P(12, yT + 7, 16, 1, "#ffd966"); P(10, yJ + jambe - 1, 20, 1, "#ffd966");
      for (let k = 0; k < 5; k++) P(13 + k * 3, yJ + 2 + (k % 2) * 2, 1, 1, "#ffe8f4");
      if (face) { P(18, yT + 1, 4, 3, "#ffd966"); P(19, yT + 2, 2, 1, "#e74c3c"); }
    }
    if (CP === "dino") { P(14, yT + 2, 12, 9, "#e8d87a"); for (let k = 0; k < 3; k++) P(14, yT + 4 + k * 3, 12, 1, "#cfc060"); if (!face) for (let k = 0; k < 5; k++) { P(19, yT - 1 + k * 3, 2, 2, "#2e7d32"); } P(27, yJ + 1, 4, 3, haut); P(30, yJ + 3, 3, 2, haut); P(32, yJ + 4, 2, 1, hO); }
    if (CP === "smokingor") { if (face) { P(17, yT, 6, 9, "#f4f1ea"); P(18, yT + 1, 4, 2, "#1f1f26"); P(19, yT + 3, 2, 6, "#e8e8f0"); P(15, yT, 2, 9, "#b88a1a"); P(23, yT, 2, 9, "#b88a1a"); } for (let k = 0; k < 5; k++) P(13 + ((k * 5) % 14), yT + 2 + ((k * 4 + Math.floor((t || 0) * 4)) % 9), 1, 1, "#fff3b0"); }
    if (CP === "pyjama") { for (let k = 0; k < 6; k++) P(13 + ((k * 5) % 14), yT + 1 + (k * 2) % 11, 1, 1, "#ffe066"); if (face) for (let k = 0; k < 4; k++) P(19, yT + 2 + k * 3, 2, 1, "#f4f1ea"); }
    if (CP === "perenoel") { P(12, yT + 7, 16, 2, "#1f1a1a"); P(18, yT + 7, 4, 2, "#e8b42a"); P(19, yT + 7, 2, 2, "#1f1a1a"); P(12, yT + 11, 16, 2, "#f4f1ea"); if (face) P(19, yT, 2, 7, "#f4f1ea"); }
    if (CP === "lutin") { for (let k = 0; k < 8; k++) P(12 + k * 2, yT + (k % 2), 2, 2, "#c0392b"); P(12, yT + 8, 16, 2, "#5a3b28"); P(18, yT + 8, 4, 2, "#ffd966"); for (let k = 0; k < 8; k++) P(12 + k * 2, yT + 11 + (k % 2), 2, 1, hOO); }
    if (CP === "chevalier") { [4, 8].forEach((y) => P(12, yT + y, 16, 1, hOO)); P(13, yT + 1, 14, 1, "#d4dae2"); if (face) { P(19, yT + 2, 2, 7, "#c0392b"); P(16, yT + 4, 8, 2, "#c0392b"); } }
    if (CP === "magicien") {
      bloc(11, yJ - 1, 18, jambe + 1, haut, hOO); P(11, yJ - 1, 3, jambe + 1, hO);
      [[14, yT + 3], [23, yT + 6], [17, yT + 9], [25, yJ + 2], [14, yJ + 4], [20, yJ + jambe - 3]].forEach(([x, y]) => { P(x, y, 1, 1, "#ffd966"); P(x - 1, y + 1, 3, 1, "#ffd966"); P(x, y + 2, 1, 1, "#ffd966"); });
      P(12, yT + 8, 16, 1, "#e8b42a");
    }
    if (CP === "astronaute") { P(12, yT + 9, 16, 2, "#9aa3b0"); P(13, yT - 1, 14, 2, "#9aa3b0"); if (face) { bloc(16, yT + 2, 8, 5, "#3a4a6a", "#1f2a40"); P(17, yT + 3, 1, 1, "#e74c3c"); P(19, yT + 3, 1, 1, "#2ecc71"); P(21, yT + 3, 1, 1, "#3a8dde"); P(17, yT + 5, 6, 1, "#9aa3b0"); } else bloc(14, yT + 1, 12, 9, "#c9ced6", "#7a8290"); }
    if (CP === "papajoue") { P(14, yT + 10, 12, 1, hO); if (face) { P(16, yT + 2, 2, 8, "#ffffff"); P(18, yT + 2, 4, 1, "#ffffff"); P(21, yT + 3, 1, 3, "#ffffff"); P(18, yT + 5, 4, 1, "#ffffff"); P(13, yT - 1, 14, 2, hO); } else { bloc(13, yT - 3, 14, 5, haut, hOO); P(16, yT + 3, 8, 6, "#ffffff"); P(17, yT + 4, 6, 4, haut); P(18, yT + 5, 3, 1, "#ffffff"); } }
    // 😈 armure démoniaque : noire, fissures rouges qui pulsent, épaulettes à piques
    if (CP === "armuredemon" || CP === "armuredemonv") { const tt = t || 0, lv = 0.55 + 0.45 * Math.sin(tt * 4), vio = CP === "armuredemonv";
      const R = vio ? "rgba(" + Math.round(150 + 60 * lv) + "," + Math.round(40 + 50 * lv) + ",255," + (0.6 + 0.4 * lv) + ")" : "rgba(255," + Math.round(40 + 60 * lv) + ",30," + (0.6 + 0.4 * lv) + ")";
      [4, 8].forEach((y) => P(12, yT + y, 16, 1, "#000000")); P(13, yT + 1, 14, 1, "#3a2a32");
      bloc(7, yT - 1, 6, 4, "#2a2026", "#000000"); bloc(27, yT - 1, 6, 4, "#2a2026", "#000000");
      [[7, -1], [9, -2], [11, -1], [28, -1], [30, -2], [32, -1]].forEach(([x, y]) => P(x, yT + y, 1, 1, "#8a8a96"));
      if (face) { P(17, yT + 2, 1, 3, R); P(18, yT + 4, 1, 2, R); P(22, yT + 3, 1, 3, R); P(21, yT + 5, 1, 2, R); bloc(18, yT + 6, 4, 3, vio ? "#1a0a2a" : "#2a0a0a", "#000000"); P(19, yT + 7, 2, 1, R); }
      P(14, yJ + 2, 1, 3, R); P(25, yJ + 1, 1, 3, R); P(15, yJ + 1, 3, 1, "#3a2a32"); P(22, yJ + 1, 3, 1, "#3a2a32");
      if (Math.sin(tt * 2.3) > 0.85) P(12, yT + 3, 1, 1, vio ? "#d08aff" : "#ff6a3a"); }
    // 💖 armure rose paillettes : rose bonbon, cœurs, et ça scintille
    // 👼 toge blanche : écharpe dorée en travers, ceinture dorée, ourlet doré, un reflet de lumière
    if (CP === "ange") { const O = "#e8b42a", OC = "#fff0a8", tt = t || 0;
      for (let k = 0; k < 9; k++) P(13 + k, yT + 1 + k, 2, 1, k % 3 === 1 ? OC : O);
      P(12, yT + 9, 16, 1, O); P(19, yT + 9, 2, 2, OC); P(12, yJ + 7, 16, 1, O); P(12, yT + 2, 1, 6, "#dfe4ee"); P(27, yT + 2, 1, 6, "#dfe4ee");
      P(13, yJ, 14, 7, "#f8f6f0"); P(16, yJ + 2, 1, 5, "#e4e8f0"); P(20, yJ + 1, 1, 6, "#e4e8f0"); P(23, yJ + 2, 1, 5, "#e4e8f0"); // une vraie robe : plus d'écart entre les jambes
      if (Math.sin(tt * 2.5) > 0.6) P(24, yT + 3, 1, 1, "#ffffff"); }
    if (CP === "armurerose") { const tt = t || 0;
      [4, 8].forEach((y) => P(12, yT + y, 16, 1, "#c24a8a")); P(13, yT + 1, 14, 1, "#ffd0ea");
      bloc(8, yT, 5, 3, "#ffb6d9", "#c24a8a"); bloc(27, yT, 5, 3, "#ffb6d9", "#c24a8a"); P(9, yT, 2, 1, "#ffffff"); P(28, yT, 2, 1, "#ffffff");
      if (face) { P(18, yT + 5, 1, 1, "#ff3a8a"); P(21, yT + 5, 1, 1, "#ff3a8a"); P(18, yT + 6, 4, 1, "#ff3a8a"); P(19, yT + 7, 2, 1, "#ff3a8a"); P(18, yT + 5, 1, 1, "#ffb0d0"); }
      P(14, yJ + 1, 4, 1, "#ffd0ea"); P(22, yJ + 1, 4, 1, "#ffd0ea");
      [[14, 2], [25, 6], [16, 10], [23, 1], [12, 6]].forEach(([x, y], k) => { if (Math.sin(tt * 3 + k * 1.7) > 0.55) P(x, yT + y, 1, 1, "#ffffff"); }); }
    if (CP === "armuredor") { [4, 8].forEach((y) => P(12, yT + y, 16, 1, "#9a6f10")); P(13, yT + 1, 14, 1, "#fff0a8"); P(14, yJ + 1, 4, 1, "#fff0a8"); P(22, yJ + 1, 4, 1, "#fff0a8"); bloc(8, yT, 5, 3, "#ffd966", "#9a6f10"); bloc(27, yT, 5, 3, "#ffd966", "#9a6f10"); if (face) { bloc(18, yT + 5, 4, 3, "#d0302a", "#7a1010"); P(18, yT + 5, 1, 1, "#ff9a9a"); } if (Math.sin((t || 0) * 3) > 0.7) P(15, yT + 2, 1, 1, "#ffffff"); }
    if (!face && cfg.dos === "hermine") { bloc(10, yT, 20, 12 + jambe, "#a01a20", "#5a0a10"); P(10, yT + 10 + jambe, 20, 2, "#f4f1ea"); for (let k = 0; k < 5; k++) P(12 + k * 4, yT + 10 + jambe, 1, 1, "#1a1a1a"); }
    if (cfg.dos === "hermine") { P(12, yT - 1, 16, 3, "#f4f1ea"); for (let k = 0; k < 4; k++) P(13 + k * 4, yT, 1, 1, "#1a1a1a"); }
    if (!face && cfg.dos === "papillon") grandesAiles("#ff9a3a", "#ffb347", "#2a1a10");
    // de dos, les ailes partent des omoplates, par-dessus le dos
    if (!face && cfg.dos === "dragonailes") { grandesAiles("#c0392b", "#a02a20", "#4a0a08"); P(16, yT, 8, 4, "#a02a20"); }
    if (!face && cfg.dos === "jetpack") { bloc(13, yT, 6, 11, "#9aa3b0", "#4a525e"); bloc(21, yT, 6, 11, "#9aa3b0", "#4a525e"); P(14, yT + 1, 1, 9, "#d4dae2"); P(22, yT + 1, 1, 9, "#d4dae2"); const fl = Math.floor((t || 0) * 12) % 2; P(14, yT + 11, 4, 2 + fl, "#ffb347"); P(22, yT + 11, 4, 2 + fl, "#ffb347"); P(15, yT + 12, 2, 2 + fl, "#ffe066"); P(23, yT + 12, 2, 2 + fl, "#ffe066"); }
    if (!face && cfg.dos === "bouclier") { bloc(13, yT, 14, 13, "#8a5a2b", "#4a2a10", true); P(19, yT, 2, 13, "#c0c6d0"); P(13, yT + 6, 14, 1, "#c0c6d0"); bloc(18, yT + 5, 4, 3, "#e8b42a", "#9a6f10"); }
    if (!face && (cfg.dos === "angeailes" || cfg.dos === "dragonailes")) grandesAiles(...(cfg.dos === "angeailes" ? ["#ffffff", "#e4ecf8", "#c8d4e8"] : ["#c0392b", "#a02a20", "#4a0a08"]));
    if (CP === "plongeur") { P(12, yT, 1, 13, "#2a8fd0"); P(27, yT, 1, 13, "#2a8fd0"); if (face) P(19, yT, 1, 10, "#7a8290"); else { bloc(15, yT, 10, 12, "#e8c02a", "#9a7a10"); P(16, yT + 1, 2, 10, "#f5d96a"); P(18, yT - 2, 4, 2, "#5a5a66"); } }
    // dans le dos, vu de dos : par-dessus le corps
    if (!face && cfg.dos === "cape") { bloc(10, yT, 20, 12 + jambe, "#b8302a", "#6a1410"); P(10, yT, 3, 12 + jambe, "#8a2018"); P(25, yT + 1, 1, 10 + jambe, "#d4483c"); }
    if (cfg.dos === "sacados") { if (face) { P(13, yT, 2, 10, "#6b3a1e"); P(25, yT, 2, 10, "#6b3a1e"); } else { bloc(13, yT + 1, 14, 11, "#c0392b", "#6a1410"); bloc(15, yT + 6, 10, 5, "#a02e22", "#6a1410"); P(19, yT + 7, 2, 1, "#ffd966"); } }
    if (!face && cfg.dos === "ailes") [[3, 1], [30, -1]].forEach(([x]) => { for (let r = 0; r < 12; r++) { const w = r < 6 ? 3 + r : 14 - r; P(x < 20 ? 12 - w : 28, yT - 5 + r, w, 1, r % 4 === 1 ? "#e9f6ff" : "#bfe3ff"); } });
    if (cfg.dos === "cape" && face) { P(17, yT, 2, 2, "#e8b42a"); P(21, yT, 2, 2, "#e8b42a"); }
    // --- bras et mains ---
    const coucou = salut && face, haut2 = coucou && Math.sin(t * 9) > 0;
    bloc(9, yT + 1, 3, 10, haut, hOO); P(9, yT + 1, 1, 10, hO); bloc(9, yT + 11, 3, 2, peau, pL);
    if (coucou) {
      // le bras levé est dessiné tout à la fin, par-dessus la tête (sinon la tête cache la main)
      bloc(28, yT + 1, 3, 3, haut, hOO);
    } else { bloc(28, yT + 1, 3, 10, haut, hOO); P(30, yT + 1, 1, 10, hC); bloc(28, yT + 11, 3, 2, peau, pL); }
    if (TN === "mariniere") { [3, 6, 9].forEach((y) => { P(9, yT + y, 3, 1, "#2a4f9a"); if (!coucou) P(28, yT + y, 3, 1, "#2a4f9a"); }); }
    const gant = cfg.main === "gants" ? "#c0392b" : CP === "armuredor" ? "#ffd966" : CP === "armuredemon" || CP === "armuredemonv" ? "#2a2026" : CP === "armurerose" ? "#ffb6d9" : CP === "astronaute" || CP === "chevalier" ? "#c9ced6" : null;
    if (gant) { bloc(9, yT + 11, 3, 2, gant, teinte(gant, -0.5)); if (!coucou) bloc(28, yT + 11, 3, 2, gant, teinte(gant, -0.5)); }
    // l'objet tenu dans la main (celle de gauche à l'écran : l'autre fait coucou)
    const m = cfg.main, xm = 10, ym = yT + 12;
    const penche = m && !["montre", "gants", "lanterne", "manette", "tasse", "pizza", "drapeau"].includes(m);
    if (penche) { cible = calqueObjet(); }
    if (m === "montre") { P(9, yT + 9, 3, 2, "#3a3a46"); P(10, yT + 9, 1, 2, "#ffd966"); }
    if (m === "baguette") { for (let k = 0; k < 9; k++) P(xm - 2 - k * 0.6 | 0, ym - 1 - k, 1, 1, "#3a2418"); P(xm - 9, ym - 12, 3, 3, "#ffd966"); P(xm - 8, ym - 13, 1, 5, "#ffd966"); P(xm - 10, ym - 11, 5, 1, "#ffd966"); P(xm - 8, ym - 11, 1, 1, "#ffffff"); }
    if (m === "epee") { P(xm - 4, ym - 15, 2, 13, "#d9dee6"); P(xm - 4, ym - 15, 1, 13, "#ffffff"); P(xm - 3, ym - 16, 1, 1, "#d9dee6"); P(xm - 6, ym - 2, 6, 1, "#8a6a2a"); P(xm - 4, ym - 1, 2, 2, "#5a3b28"); }
    if (m === "canne") { P(xm - 3, ym - 22, 1, 23, "#7a4a26"); P(xm - 3, ym - 22, 1, 6, "#b07a40"); for (let k = 0; k < 6; k++) P(xm - 4 - k, ym - 21 + k * 3, 1, 3, "rgba(240,240,240,0.7)"); P(xm - 2, ym - 4, 2, 2, "#5a5a66"); }
    if (m === "manette") { bloc(xm - 5, ym - 2, 8, 4, "#2b2b33", "#111116"); P(xm - 4, ym - 1, 1, 1, "#3a8dde"); P(xm + 1, ym - 1, 1, 1, "#e74c3c"); P(xm + 2, ym, 1, 1, "#2ecc71"); }
    if (m === "tasse") { bloc(xm - 6, ym - 4, 5, 5, "#f4f1ea", "#8a8a96"); P(xm - 6, ym - 4, 5, 1, "#6b3a1e"); P(xm - 5, ym - 4, 1, 1, "#ffffff"); P(xm - 5, ym - 7, 1, 2, "rgba(255,255,255,0.55)"); P(xm - 3, ym - 8, 1, 3, "rgba(255,255,255,0.45)"); }
    if (m === "sucredorge") { for (let k = 0; k < 12; k++) P(xm - 4, ym - 10 + k, 2, 1, (k >> 1) % 2 ? "#f4f1ea" : "#d0302a"); P(xm - 3, ym - 12, 3, 2, "#d0302a"); P(xm, ym - 11, 2, 2, "#f4f1ea"); P(xm + 1, ym - 9, 1, 1, "#d0302a"); }
    if (m === "lanterne") { P(xm, ym + 1, 1, 2, "#3a3a46"); bloc(xm - 2, ym + 3, 5, 6, "#ffd966", "#6a4a10"); P(xm - 1, ym + 4, 3, 4, "#fff3b0"); P(xm - 2, ym + 2, 5, 1, "#6a4a10"); }
    if (m === "sceptre") { P(xm - 3, ym - 13, 2, 15, "#e8b42a"); P(xm - 3, ym - 13, 1, 15, "#fff0a8"); bloc(xm - 5, ym - 18, 6, 5, "#e8b42a", "#9a6f10"); P(xm - 4, ym - 17, 4, 3, "#d0302a"); P(xm - 4, ym - 17, 1, 1, "#ff9a9a"); if (Math.sin((t || 0) * 4) > 0.5) { P(xm - 7, ym - 19, 1, 1, "#ffffff"); P(xm, ym - 20, 1, 1, "#fff3b0"); } }
    if (m === "epeefeu") {
      const f = Math.floor((t || 0) * 10) % 3;
      // un peu plus grande (≈ +10 %) : lame de 15, garde de 7
      P(xm - 4, ym - 17, 2, 15, "#ffb347"); P(xm - 4, ym - 17, 1, 15, "#fff3b0"); P(xm - 3, ym - 18, 1, 1, "#ffd23a"); P(xm - 7, ym - 2, 7, 1, "#5a3b28"); P(xm - 7, ym - 2, 1, 1, "#e8b42a"); P(xm - 1, ym - 2, 1, 1, "#e8b42a"); P(xm - 4, ym - 1, 2, 2, "#3a2418");
      for (let k = 0; k < 8; k++) { P(xm - 6 + ((k + f) % 3), ym - 18 + k * 2, 1, 2, k % 2 ? "#ff6b3a" : "#ffd23a"); P(xm - 1 - ((k + f) % 2), ym - 17 + k * 2, 1, 1, "#ff6b3a"); }
    }
    if (m === "ballon") { for (let k = 0; k < 14; k++) P(xm - 2 - (k > 7 ? 1 : 0), ym - 1 - k, 1, 1, "#e8e8f0"); bloc(xm - 8, ym - 24, 8, 7, "#e74c3c", "#8a1a10", true); P(xm - 7, ym - 23, 2, 2, "#ff9a9a"); P(xm - 5, ym - 17, 2, 1, "#8a1a10"); }
    if (m === "parapluie") { P(xm - 2, ym - 18, 1, 19, "#5a3b28"); P(xm - 1, ym, 2, 1, "#5a3b28"); for (let r = 0; r < 6; r++) { const w = 6 + r * 3; P(xm - 2 - Math.floor(w / 2), ym - 24 + r, w, 1, r % 2 ? "#ffd23a" : "#ffe066"); } for (let k = 0; k < 4; k++) P(xm - 10 + k * 5, ym - 18, 3, 1, "#c09a10"); P(xm - 2, ym - 25, 1, 1, "#5a3b28"); }
    if (m === "bouquet") { P(xm - 3, ym - 6, 3, 7, "#3f9a4a"); [["#e74c3c", -5, -10], ["#ffe066", -2, -11], ["#c39bff", -7, -8], ["#ff9ad0", -1, -8], ["#ffffff", -4, -7]].forEach(([c, dx, dy]) => { P(xm + dx, ym + dy, 3, 3, c); P(xm + dx + 1, ym + dy + 1, 1, 1, "#ffd23a"); }); P(xm - 4, ym - 2, 5, 2, "#f4ecd8"); }
    if (m === "pizza") { for (let r = 0; r < 7; r++) P(xm - 6 + (r >> 1), ym - 9 + r, 7 - r, 1, "#f2c14e"); P(xm - 6, ym - 10, 8, 2, "#c88a3a"); P(xm - 4, ym - 7, 1, 1, "#d0302a"); P(xm - 2, ym - 6, 1, 1, "#d0302a"); P(xm - 3, ym - 4, 1, 1, "#d0302a"); }
    if (m === "guitare") { for (let k = 0; k < 13; k++) P(xm + 1 + k, ym - 3 - Math.floor(k * 0.7), 1, 2, "#5a3b28"); P(xm + 13, ym - 13, 3, 3, "#1f1f26"); bloc(xm - 7, ym - 4, 9, 7, "#d0302a", "#7a1010", true); P(xm - 6, ym - 3, 3, 2, "#ff6a5a"); P(xm - 3, ym - 2, 2, 2, "#1f1f26"); P(xm - 6, ym + 1, 7, 1, "#f4f1ea"); }
    if (m === "micro") { P(xm - 2, ym - 5, 2, 6, "#2b2b33"); bloc(xm - 3, ym - 9, 4, 4, "#e8b42a", "#9a6f10", true); P(xm - 2, ym - 8, 1, 1, "#fff3b0"); }
    if (m === "sucette") { P(xm - 2, ym - 8, 1, 9, "#f4f1ea"); bloc(xm - 6, ym - 15, 8, 8, "#ff6ab0", "#8a1050", true); ["#ffe066", "#7dd3ff", "#9af0b0"].forEach((c, k) => { P(xm - 5 + k * 2, ym - 14 + k, 2, 6 - k * 2, c); }); P(xm - 5, ym - 14, 1, 1, "#ffffff"); }
    if (m === "peluche") { bloc(xm - 8, ym - 7, 7, 7, "#b07a40", "#5a3b1a", true); bloc(xm - 7, ym - 13, 5, 5, "#b07a40", "#5a3b1a", true); P(xm - 8, ym - 14, 2, 2, "#b07a40"); P(xm - 3, ym - 14, 2, 2, "#b07a40"); P(xm - 6, ym - 10, 3, 2, "#e8c89a"); P(xm - 6, ym - 12, 1, 1, "#241a24"); P(xm - 4, ym - 12, 1, 1, "#241a24"); P(xm - 5, ym - 10, 1, 1, "#241a24"); P(xm - 6, ym - 5, 3, 3, "#e8c89a"); P(xm - 7, ym - 7, 5, 1, "#d0302a"); }
    if (m === "drapeau") { const o = Math.sin((t || 0) * 5) > 0 ? 1 : 0, ond = (x) => ((x + o) % 4 > 1 ? 1 : 0); P(xm - 2, ym - 22, 1, 23, "#5a3b28"); P(xm - 2, ym - 23, 1, 1, "#ffd23a"); // le drapeau flotte vers l'extérieur (sinon la tête le cache)
      for (let x = 0; x < 8; x++) P(xm - 3 - x, ym - 22 + ond(x), 1, 7, "#7cc4f0");
      [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [2, 0], [2, 1], [1, 2], [5, 0], [5, 1], [5, 2], [5, 3], [4, 4], [3, 3]].forEach(([x, y]) => P(xm - 10 + x, ym - 21 + y + ond(7 - x), 1, 1, "#1a3a6a")); }
    if (m === "sabrelaser") { const c = ["#5affff", "#ff5ad0", "#8dff5a"][Math.floor((t || 0) * 0.5) % 3], v = Math.sin((t || 0) * 20) > 0 ? 0.35 : 0.22; P(xm - 3, ym - 3, 2, 4, "#5a5a66"); P(xm - 4, ym - 3, 4, 1, "#2b2b33"); P(xm - 5, ym - 21, 4, 18, "rgba(255,255,255," + v + ")"); P(xm - 4, ym - 21, 2, 18, c); P(xm - 4, ym - 21, 1, 18, "#ffffff"); }
    if (penche) { cible = g; pencherObjet(g, xm - 1, ym, -0.35); } // ≈ 20° vers l'extérieur, autour de la main
    if (cfg.accessoire === "bandanacou" && face) { P(14, yT, 12, 2, "#c0392b"); for (let r = 0; r < 4; r++) P(16 + r, yT + 2 + r, 8 - r * 2, 1, "#c0392b"); P(16, yT, 1, 1, "#f4f1ea"); P(21, yT + 1, 1, 1, "#f4f1ea"); P(19, yT + 3, 1, 1, "#f4f1ea"); }
    if (cfg.accessoire === "casquecou") { P(12, yT, 16, 1, "#2b2b33"); bloc(11, yT - 1, 3, 3, "#e74c3c", "#7a1010"); bloc(26, yT - 1, 3, 3, "#e74c3c", "#7a1010"); }
    if (cfg.accessoire === "noeudpap" && face) { P(15, yT, 4, 3, "#d0302a"); P(21, yT, 4, 3, "#d0302a"); P(19, yT, 2, 3, "#8a1010"); P(15, yT, 1, 1, "#ff6a5a"); P(24, yT + 2, 1, 1, "#8a1010"); }
    if (cfg.accessoire === "echarpearc") { const arc = ["#ff5a5a", "#ffb347", "#ffe066", "#7dde6a", "#5ab8ff", "#b48aff"]; for (let x = 12; x < 28; x++) P(x, yT - 1, 1, 3, arc[Math.floor((x - 12) / 3) % 6]); if (face) for (let y = 0; y < 8; y++) P(23, yT + 2 + y, 3, 1, arc[y % 6]); P(23, yT + 10, 1, 1, "#f4f1ea"); P(25, yT + 10, 1, 1, "#f4f1ea"); }
    if (cfg.accessoire === "collieror") { for (let k = 0; k < 9; k++) P(14 + k, yT + (k < 2 || k > 6 ? 1 : k < 4 || k > 4 ? 2 : 3), 2, 1, k % 2 ? "#ffe066" : "#c9961a"); bloc(18, yT + 3, 4, 4, "#ffd23a", "#9a6f10"); P(19, yT + 4, 1, 1, "#ffffff"); }
    // 🐾 le compagnon, assis à côté (à droite de l'écran)
    if (["chatroux", "hibou", "minilicorne", "lapin", "cochondinde"].includes(cfg.compagnon)) {
      const b = yJ + jambe + 3, cp = cfg.compagnon, bat = Math.sin((t || 0) * 6) > 0.85;
      if (cp === "chatroux") { P(31, b - 6 + (bat ? 1 : 0), 1, 4, "#e8842a"); bloc(32, b - 7, 6, 6, "#e8842a", "#9a4a10"); bloc(33, b - 12, 5, 5, "#e8842a", "#9a4a10"); P(33, b - 14, 1, 2, "#e8842a"); P(37, b - 14, 1, 2, "#e8842a"); P(33, b - 11, 1, 1, "#c96a1a");
        if (face) { P(35, b - 6, 2, 5, "#ffd8a8"); P(34, b - 10, 1, 1, bat ? "#9a4a10" : "#3a8d3a"); P(36, b - 10, 1, 1, bat ? "#9a4a10" : "#3a8d3a"); P(35, b - 9, 1, 1, "#f08aa0"); }
        else { P(34, b - 11, 3, 1, "#c96a1a"); P(34, b - 5, 3, 1, "#c96a1a"); } }
      if (cp === "hibou") { bloc(32, b - 10, 7, 10, "#8a5a3a", "#4a2a10", true); P(32, b - 11, 2, 1, "#6a4020"); P(37, b - 11, 2, 1, "#6a4020"); P(34, b, 1, 1, "#e8a02a"); P(36, b, 1, 1, "#e8a02a");
        if (face) { P(34, b - 6, 3, 4, "#d8b890"); P(33, b - 9, 2, 2, "#ffffff"); P(36, b - 9, 2, 2, "#ffffff"); P(33 + (bat ? 0 : 1), b - 8, 1, 1, "#1a1a1a"); P(36 + (bat ? 0 : 1), b - 8, 1, 1, "#1a1a1a"); P(35, b - 7, 1, 1, "#e8a02a"); }
        else { [b - 8, b - 5, b - 2].forEach((y) => P(34, y, 3, 1, "#6a4020")); } }
      if (cp === "minilicorne") {
        // 🦄 petite licorne debout : corps blanc, crinière et queue arc-en-ciel, corne dorée
        const bl = "#ffffff", ct = "#b9a8d8", arc = ["#ff8fc8", "#c39bff", "#8fd8ff", "#9af0b0"];
        bloc(31, b - 7, 6, 4, bl, ct);                                       // le corps
        [31, 33, 35, 36].forEach((x, k) => { P(x + (k > 1 ? 0 : 0), b - 3, 1, 3, bl); P(x, b, 1, 1, "#d8c0f0"); }); // pattes + sabots
        bloc(35, b - 12, 2, 5, bl, ct);                                     // l'encolure
        bloc(35, b - 14, 4, 3, bl, ct); P(38, b - 12, 2, 2, bl); P(39, b - 12, 1, 2, ct); if (face) P(39, b - 11, 1, 1, "#f6b8c8"); // tête + museau
        if (face) { P(37, b - 13, 1, 1, "#2a1a3a"); P(38, b - 12, 1, 1, "#ffc0d0"); } // un seul œil (on la voit de profil) et la joue
        P(37, b - 17, 1, 3, "#ffd23a"); P(37, b - 16, 1, 1, "#fff3a0");       // la corne
        P(36, b - 15, 1, 1, ct);                                            // l'oreille
        arc.forEach((c, k) => { P(34, b - 14 + k * 2, 1, 2, c); });          // la crinière
        P(35, b - 15, 2, 1, arc[0]);
        arc.forEach((c, k) => P(30 - (k === 3 ? 1 : 0) + (bat && k > 1 ? 1 : 0), b - 7 + k + (k > 1 ? 1 : 0), 1, 2, c)); // la queue
      }
      if (cp === "lapin") {
        const bl = "#ece8e0", ct = "#8a8478", d = bat ? 1 : 0;
        bloc(32, b - 6, 6, 6, bl, ct); P(31, b - 4, 2, 2, "#ffffff");       // corps + pompon
        bloc(34, b - 11, 5, 5, bl, ct);                                     // la tête
        P(35, b - 15 + d, 1, 4 - d, bl); P(37, b - 15, 1, 4, bl); if (face) { P(35, b - 14 + d, 1, 2, "#f6a8b8"); P(37, b - 14, 1, 2, "#f6a8b8"); } // les oreilles (l'intérieur rose seulement de face)
        if (face) { P(37, b - 9, 1, 1, "#2a1a1a"); P(38, b - 8, 1, 1, "#f08aa0"); } else P(32, b - 5, 2, 2, "#ffffff");
        P(33, b, 2, 1, bl); P(36, b, 2, 1, bl);
      }
      if (cp === "cochondinde") {
        const br = "#c98a4a", ct = "#6a3a1a", bl = "#f4ecd8";
        bloc(31, b - 6, 8, 6, br, ct); P(34, b - 5, 3, 5, bl); P(31, b - 5, 2, 2, "#3a2a1a"); // le corps, taches blanche et noire
        if (face) { P(37, b - 5, 1, 1, "#1a1a1a"); P(38, b - 3, 1, 1, "#f08aa0"); } P(35, b - 7, 2, 1, "#a86a3a"); P(37, b - 7, 1, 1, "#a86a3a"); // œil, nez (de face), oreilles
        P(33, b, 1, 1, "#f0b8a0"); P(37, b, 1, 1, "#f0b8a0"); if (bat) P(39, b - 3, 1, 1, "#ffffff");
      }
    }
    const cmp = cfg.compagnon;
    if (cmp === "darwin" || cmp === "bebedragon") {
      const b = yJ + jambe + 3, qu = Math.sin((t || 0) * 8) > 0 ? 0 : 1;
      const corps = cmp === "darwin" ? "#1a1a1a" : "#3f9a4a", ctr = cmp === "darwin" ? "#000000" : "#1f5a2a", ventre = cmp === "darwin" ? "#f4f1ea" : "#e8d87a";
      P(31 - qu, b - 5, 1, 3, corps); P(30 - qu, b - 3, 1, 1, cmp === "darwin" ? "#f4f1ea" : "#e8c02a");         // la queue qui remue
      bloc(32, b - 7, 6, 6, corps, ctr); P(35, b - 7, 3, 5, ventre);                                                // le corps
      P(35, b - 2, 1, 2, ventre); P(37, b - 2, 1, 2, ventre);                                                       // les pattes
      bloc(33, b - 12, 5, 4, corps, ctr); P(36, b - 10, 3, 2, ventre); P(38, b - 10, 1, 1, "#000000");           // la tête et le museau
      if (face) P(35, b - 11, 1, 1, cmp === "darwin" ? "#c07a2a" : "#ffe066");                                    // l'œil (pas de dos)
      if (cmp === "darwin") { P(33, b - 13, 2, 3, corps); if (face) { P(34, b - 12, 2, 1, "#f4f1ea"); P(37, b - 8, 1, 2, "#f08aa0"); } }
      else { P(33, b - 14, 1, 2, "#f4ecd8"); P(36, b - 14, 1, 2, "#f4ecd8"); bloc(30, b - 9, 2, 3, "#5ab86a", ctr); P(37, b - 8, 1, 1, "#ff9a5a"); }
    }
    // collier et médaille
    if (cfg.accessoire === "collier") { const cc = ["#f19aa7", "#ffd966", "#c39bff", "#8dff8a"]; for (let k = 0; k < 8; k++) P(13 + k * 2, yT + (k === 0 || k === 7 ? 0 : k === 1 || k === 6 ? 1 : 2), 2, 2, cc[k % 4]); }
    if (cfg.accessoire === "medaille" && face) { P(17, yT, 1, 4, "#3a8dde"); P(22, yT, 1, 4, "#3a8dde"); P(18, yT + 3, 4, 1, "#3a8dde"); bloc(18, yT + 4, 4, 4, "#e8b42a", "#9a6f10"); P(19, yT + 5, 1, 1, "#fff3b0"); }
    // de dos, les ailes d'ange se dessinent APRÈS les bras : elles les cachent
    if (!face && cfg.dos === "angeailes") {
      // de dos : on dessine l'aile deux fois, sur le calque de derrière (le bout qui dépasse du cadre)
      // et sur le perso, par-dessus le dos (la tête, dessinée après, passera devant)
      ailesPlumes([[15, -1], [24, 1]], ...ANGE, gd6()); ailesPlumes([[15, -1], [24, 1]], ...ANGE, g);
      // les attaches, bien collées aux omoplates
      [[15, 17], [24, 22]].forEach(([x, xi]) => { P(Math.min(x, xi), yT + 1, 3, 5, "#ffffff"); P(Math.min(x, xi), yT + 5, 3, 1, "#c3d0e6"); }); }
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
      const bouche = () => {
        if (cfg.bouche === "content") { P(17, 23 + y0, 6, 1, "#8a2f1a"); P(16, 22 + y0, 1, 1, "#8a2f1a"); P(23, 22 + y0, 1, 1, "#8a2f1a"); }
        else if (cfg.bouche === "emerveille") { P(17, 22 + y0, 6, 3, "#5a1f10"); P(18, 24 + y0, 4, 1, "#f19aa7"); P(17, 22 + y0, 6, 1, "#ffffff"); }
        else P(17, 23 + y0, 6, 1, "#6a3a2a");
      };
      bouche();
      const brb = teinte(chev, -0.1), brbO = teinte(chev, -0.4);
      if (cfg.barbe === "courte") { P(10, 20 + y0, 20, 7, brb); P(12, 27 + y0, 16, 1, brb); P(10, 20 + y0, 2, 7, brbO); P(15, 21 + y0, 10, 4, peau); bouche(); }
      if (cfg.barbe === "longue") { P(10, 20 + y0, 20, 8, brb); P(12, 28 + y0, 16, 3, brb); P(15, 31 + y0, 10, 2, brb); P(10, 20 + y0, 2, 8, brbO); P(15, 21 + y0, 10, 4, peau); bouche(); P(19, 27 + y0, 1, 4, brbO); }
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
      if (st !== "chauve" && st !== "crete") { bloc(10, 6 + y0, 20, 18, chev, cOO, true); P(10, 6 + y0, 4, 18, cO); P(22, 8 + y0, 3, 4, cC); P(16, 7 + y0, 2, 2, cC); }
      if (st === "long") { bloc(10, 20 + y0, 20, 16, chev, cOO); P(10, 20 + y0, 4, 16, cO); }
      if (st === "queue") { bloc(18, 22 + y0, 4, 10, chev, cOO); P(18, 22 + y0, 1, 10, cO); P(18, 21 + y0, 4, 1, "#c0392b"); }
      if (st === "carre") { bloc(10, 20 + y0, 20, 6, chev, cOO); }
      if (st === "bataille") { [[11, 3], [16, 2], [22, 3], [27, 5]].forEach(([x, y]) => { bloc(x, y + y0, 3, 4, chev, cOO); }); }
      if (st === "chignon") { bloc(15, 0 + y0, 10, 7, chev, cOO, true); P(17, 1 + y0, 3, 2, cC); P(15, 6 + y0, 10, 1, "#ff7ab0"); }
      if (st === "couettes") { [5, 31].forEach((x) => { bloc(x, 12 + y0, 4, 11, chev, cOO, true); P(x, 11 + y0, 4, 1, "#ff7ab0"); }); }
      if (st === "tresses") [13, 23].forEach((x) => { for (let k = 0; k < 7; k++) bloc(x + (k % 2), 22 + y0 + k * 3, 4, 3, k % 2 ? cO : chev, cOO); P(x, 43 + y0, 4, 2, "#ff7ab0"); });
      if (st === "afro") { ovale(20, 12 + y0, 13, 12, chev, cOO); for (let k = 0; k < 14; k++) P(8 + ((k * 7) % 24), 2 + y0 + ((k * 5) % 21), 2, 1, k % 2 ? cC : cO); }
      if (st === "boucles") { bloc(8, 18 + y0, 24, 18, chev, cOO); for (let r = 0; r < 18; r += 3) { P(7, 19 + y0 + r, 2, 2, chev); P(31, 19 + y0 + r, 2, 2, chev); P(12 + (r % 6), 20 + y0 + r, 3, 1, cC); } }
      if (st === "milong") bloc(9, 20 + y0, 22, 9, chev, cOO);
      if (st === "crete") { P(10, 9 + y0, 20, 15, cO); P(10, 8 + y0, 20, 1, cOO); bloc(17, 0 + y0, 6, 24, chev, cOO); P(18, 1 + y0, 1, 22, cC); }
    } else if (st === "chignon" || st === "couettes" || st === "crete") {
      if (st === "crete") {
        // côtés rasés : une ombre de cheveux très courts, et la crête au milieu
        for (let x = 10; x < 30; x++) if (x < 16 || x > 23) P(x, 8 + y0 + (x % 2), 1, 4, cO);
        bloc(16, 1 + y0, 8, 10, chev, cOO); [[16, -1], [19, -2], [22, -1]].forEach(([x, y]) => P(x, y + 1 + y0, 2, 2, chev)); P(18, 2 + y0, 2, 7, cC);
      } else {
        bloc(10, 6 + y0, 20, 7, chev, cOO, true); P(10, 13 + y0, 3, 3, chev); P(27, 13 + y0, 3, 3, chev);
        P(12, 12 + y0, 6, 2, chev); P(22, 12 + y0, 5, 1, chev); P(10, 6 + y0, 4, 7, cO); P(17, 7 + y0, 6, 1, cC);
        if (st === "chignon") { bloc(15, 0 + y0, 10, 6, chev, cOO, true); P(16, 1 + y0, 3, 2, cC); P(15, 5 + y0, 10, 1, "#ff7ab0"); }
        else [5, 31].forEach((x) => { bloc(x, 11 + y0, 4, 11, chev, cOO, true); P(x + 1, 13 + y0, 1, 7, cC); P(x, 10 + y0, 4, 2, "#ff7ab0"); P(x === 5 ? 9 : 30, 11 + y0, 1, 2, chev); });
      }
    } else if (st === "tresses") {
      bloc(9, 5 + y0, 22, 9, chev, cOO, true); P(19, 6 + y0, 1, 8, cOO); P(9, 5 + y0, 4, 9, cO); P(14, 6 + y0, 4, 1, cC); P(22, 6 + y0, 4, 1, cC);
      P(9, 14 + y0, 3, 4, chev); P(28, 14 + y0, 3, 4, chev);
      // deux tresses qui tombent devant les épaules
      [8, 28].forEach((x) => { for (let k = 0; k < 7; k++) bloc(x + (k % 2), 18 + y0 + k * 3, 3, 3, k % 2 ? cO : chev, cOO); P(x, 39 + y0, 4, 2, "#ff7ab0"); });
    } else if (st === "afro") {
      ovale(20, 7 + y0, 13, 8, chev, cOO); P(7, 12 + y0, 4, 10, chev); P(29, 12 + y0, 4, 10, chev); P(10, 13 + y0, 20, 1, chev);
      for (let k = 0; k < 12; k++) P(8 + ((k * 7) % 24), 1 + y0 + ((k * 5) % 11), 2, 1, k % 2 ? cC : cO);
    } else if (st === "boucles" || st === "milong" || st === "meche") {
      bloc(9, 5 + y0, 22, 9, chev, cOO, true); P(9, 5 + y0, 4, 9, cO); P(15, 6 + y0, 5, 1, cC);
      const lg = st === "boucles" ? 20 : st === "milong" ? 12 : 4;
      P(9, 14 + y0, 3, lg, chev); P(28, 14 + y0, 3, lg, chev);
      if (st === "boucles") for (let r = 0; r < lg; r += 3) { P(8 + (r % 2), 14 + y0 + r, 1, 2, cC); P(30 - (r % 2), 15 + y0 + r, 1, 2, cO); }
      if (st === "meche") { P(10, 11 + y0, 15, 3, chev); P(10, 14 + y0, 9, 1, chev); P(10, 15 + y0, 5, 1, chev); P(10, 16 + y0, 2, 1, chev); P(13, 12 + y0, 8, 1, cC); P(11, 14 + y0, 5, 1, cO); P(25, 12 + y0, 4, 1, chev); }
      else { P(12, 13 + y0, 6, 2, chev); P(21, 13 + y0, 7, 1, chev); P(19, 6 + y0, 1, 8, cO); }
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
    // 🦸 une tenue complète vient avec sa coiffe (capuche, tiare, casque…) quand on ne porte pas d'autre chapeau
    const COIFFES = { perenoel: "bonnet", magicien: "sorcier", smokingor: "hautdeforme", papajoue: "bonnetpj", lutin: "c_lutin", dino: "c_dino", princesse: "c_tiare", chevalier: "c_heaume", armuredor: "c_heaumeor", armuredemon: "c_heaumedemon", armuredemonv: "c_heaumedemonv", armurerose: "c_heaumerose", ange: "c_laurier", astronaute: "c_bulle", ninja: "c_ninja", pyjama: "c_nuit", plongeur: "c_masque" };
    const ch = cfg.chapeau || (CP && cfg.coiffe !== false ? COIFFES[CP] || "" : "");
    if (ch === "c_dino") { const G = "#4caf50", GO = "#2e7d32", J = "#ffe066";
      bloc(7, 2 + y0, 26, 12, G, GO, true); P(7, 14 + y0, 4, 12, G); P(29, 14 + y0, 4, 12, G); P(7, 14 + y0, 1, 12, GO); P(32, 14 + y0, 1, 12, GO); P(10, 4 + y0, 20, 1, "#6fcf6f");
      for (let k = 0; k < 5; k++) { P(11 + k * 4, 0 + y0, 2, 2, J); P(12 + k * 4, -1 + y0, 1, 1, J); }
      if (face) { [13, 24].forEach((x) => { P(x, 5 + y0, 3, 3, "#ffffff"); P(x + 1, 6 + y0, 2, 2, "#1a1a1a"); }); for (let x = 11; x < 29; x += 2) P(x, 14 + y0, 1, 1, "#ffffff"); }
      else for (let k = 0; k < 6; k++) P(19, 3 + y0 + k * 4, 2, 2, J); }
    if (ch === "c_tiare") { const O = "#e8b42a", OC = "#fff0a8";
      P(12, 6 + y0, 16, 1, O); P(13, 5 + y0, 1, 1, O); P(16, 4 + y0, 1, 2, O); P(19, 2 + y0, 2, 4, O); P(23, 4 + y0, 1, 2, O); P(26, 5 + y0, 1, 1, O);
      P(19, 3 + y0, 2, 2, "#ff5ab0"); P(16, 4 + y0, 1, 1, "#7dd3ff"); P(23, 4 + y0, 1, 1, "#7dd3ff"); P(19, 2 + y0, 1, 1, OC); if (Math.sin((t || 0) * 4) > 0.6) P(21, 1 + y0, 1, 1, "#ffffff"); }
    if (ch === "c_heaume" || ch === "c_heaumeor") { const or = ch === "c_heaumeor", M1 = or ? "#e8b42a" : "#a8b0bc", MO = or ? "#9a6f10" : "#5a626e", MC = or ? "#fff0a8" : "#d4dae2";
      bloc(8, 2 + y0, 24, 13, M1, MO, true); P(8, 15 + y0, 3, 10, M1); P(29, 15 + y0, 3, 10, M1); P(8, 15 + y0, 1, 10, MO); P(31, 15 + y0, 1, 10, MO); P(11, 4 + y0, 18, 1, MC);
      if (face) { P(19, 13 + y0, 2, 7, MO); P(19, 13 + y0, 1, 6, MC); for (let k = 0; k < 3; k++) { P(10, 6 + y0 + k * 3, 1, 1, MO); P(29, 6 + y0 + k * 3, 1, 1, MO); } }
      if (or) { bloc(17, -4 + y0, 6, 6, "#d0302a", "#7a1010", true); P(18, -3 + y0, 2, 3, "#ff8a8a"); P(16, -2 + y0, 1, 3, "#d0302a"); } else { P(18, -1 + y0, 4, 3, "#c0392b"); P(18, -1 + y0, 4, 1, "#e85a4a"); } }
    if (ch === "c_heaumedemon" || ch === "c_heaumedemonv") { const tt = t || 0, lv = 0.55 + 0.45 * Math.sin(tt * 4), vio = ch === "c_heaumedemonv";
      const R = vio ? "rgba(" + Math.round(160 + 60 * lv) + "," + Math.round(50 + 60 * lv) + ",255,1)" : "rgba(255," + Math.round(40 + 70 * lv) + ",30,1)";
      bloc(8, 2 + y0, 24, 13, "#1a1418", "#000000", true); P(8, 15 + y0, 3, 10, "#1a1418"); P(29, 15 + y0, 3, 10, "#1a1418"); P(11, 4 + y0, 18, 1, "#3a2a32");
      // les cornes
      // les cornes, larges à la base et recourbées vers le haut
      [[8, -1], [29, 1]].forEach(([x, d]) => { [[0, 3], [0, 3], [-1, 3], [-1, 2], [-2, 2], [-2, 1]].forEach(([o, w], r) => P(d < 0 ? x + o : x + 3 - o - w, 3 + y0 - r, w, 1, r > 3 ? (vio ? "#9a6ad0" : "#8a8a96") : "#2a2026"));
        // 🔥 version violette : des flammes violettes qui dansent au bout des cornes
        if (vio) { const f = Math.floor(tt * 10 + (d > 0 ? 1 : 0)) % 3, fx = d < 0 ? x - 2 : x + 4;
          // (le haut du cadre est à -4 : la flamme tient entre -4 et 0, en partant vers l'extérieur)
          P(fx - 1, -1 + y0, 3, 2, "#7a2ad0"); P(fx + (d > 0 ? 1 : -1) - (f === 1 ? 1 : 0), -3 + y0, 2, 2, "#b45aff"); P(fx + (d > 0 ? 2 : -2), -4 + y0, 1, 1 + (f === 2 ? 1 : 0), "#e0b0ff");
          if (f === 0) P(fx + d * 3, -4 + y0, 1, 1, "#ffffff"); if (f !== 1) P(fx + d * 2, -1 + y0, 1, 1, "#d08aff"); } });
      // visière fermée : on ne voit que deux fentes rouges qui brillent
      if (face) { P(11, 13 + y0, 18, 12, "#1a1418"); P(11, 13 + y0, 18, 1, "#000000"); P(12, 17 + y0, 6, 2, "#000000"); P(22, 17 + y0, 6, 2, "#000000"); P(13, 17 + y0, 4, 1, R); P(23, 17 + y0, 4, 1, R);
        if (lv > 0.8) { const h = vio ? "rgba(200,120,255,0.7)" : "rgba(255,120,60,0.7)"; P(12, 17 + y0, 1, 1, h); P(27, 17 + y0, 1, 1, h); }
        P(19, 19 + y0, 2, 6, "#000000"); for (let k = 0; k < 4; k++) P(14 + k * 4, 22 + y0, 1, 3, "#000000"); } }
    if (ch === "c_heaumerose") { const tt = t || 0;
      bloc(8, 2 + y0, 24, 13, "#f48fc0", "#c24a8a", true); P(8, 15 + y0, 3, 10, "#f48fc0"); P(29, 15 + y0, 3, 10, "#f48fc0"); P(11, 4 + y0, 18, 1, "#ffd0ea");
      if (face) { P(19, 13 + y0, 2, 7, "#c24a8a"); P(19, 13 + y0, 1, 6, "#ffd0ea"); }
      // un gros nœud et un petit cœur
      P(14, -1 + y0, 4, 3, "#ff5aa8"); P(22, -1 + y0, 4, 3, "#ff5aa8"); P(18, 0 + y0, 4, 2, "#d0306a"); P(15, -1 + y0, 1, 1, "#ffd0ea");
      P(12, 7 + y0, 1, 1, "#ff3a8a"); P(14, 7 + y0, 1, 1, "#ff3a8a"); P(12, 8 + y0, 3, 1, "#ff3a8a"); P(13, 9 + y0, 1, 1, "#ff3a8a");
      if (Math.sin(tt * 3) > 0.5) P(26, 5 + y0, 1, 1, "#ffffff"); if (Math.sin(tt * 2.2 + 1) > 0.6) P(17, 3 + y0, 1, 1, "#ffffff"); }
    if (ch === "c_laurier") { // couronne de feuilles vertes, comme sur les statues grecques
      [0, 1, 2, 3, 4].forEach((k) => { P(9 + k * 2, 9 + y0 - k, 2, 2, k % 2 ? "#3f9a4a" : "#5cbf5a"); P(29 - k * 2, 9 + y0 - k, 2, 2, k % 2 ? "#3f9a4a" : "#5cbf5a"); P(10 + k * 2, 8 + y0 - k, 1, 1, "#2a6a30"); P(29 - k * 2, 8 + y0 - k, 1, 1, "#2a6a30"); });
      P(18, 4 + y0, 4, 1, "#3f9a4a"); if (Math.sin((t || 0) * 3) > 0.7) P(13, 6 + y0, 1, 1, "#d8ffd0"); }
    if (ch === "c_bulle") { const V = "rgba(190,225,255,0.85)";
      P(9, 0 + y0, 22, 1, V); P(7, 1 + y0, 2, 2, V); P(31, 1 + y0, 2, 2, V); P(6, 3 + y0, 1, 22, V); P(33, 3 + y0, 1, 22, V); P(7, 25 + y0, 2, 1, V); P(31, 25 + y0, 2, 1, V);
      P(7, 3 + y0, 26, 22, "rgba(170,215,255,0.16)"); P(10, 3 + y0, 4, 1, "#ffffff"); P(9, 4 + y0, 1, 3, "#ffffff"); P(8, 26 + y0, 24, 2, "#c9ced6"); P(8, 27 + y0, 24, 1, "#9aa3b0"); }
    if (ch === "c_ninja") { const N = "#1d1d24", NO = "#0a0a10";
      bloc(8, 2 + y0, 24, 13, N, NO, true); P(8, 15 + y0, 3, 12, N); P(29, 15 + y0, 3, 12, N); if (face) P(11, 20 + y0, 18, 7, N);
      P(8, 12 + y0, 24, 2, "#c0392b"); const fl = Math.sin((t || 0) * 5) > 0 ? 1 : 0; P(32, 12 + y0, 3, 1, "#c0392b"); P(33, 13 + y0 + fl, 3, 1, "#c0392b"); P(35, 14 + y0, 2, 1, "#a02a20"); }
    if (ch === "c_nuit") { const B = "#5a7fd8", BO = "#2a4a9a";
      bloc(9, 3 + y0, 22, 7, B, BO, true); P(8, 9 + y0, 24, 3, "#f4f1ea"); P(25, 1 + y0, 6, 3, B); P(29, 3 + y0, 4, 4, B); P(31, 6 + y0, 3, 6, B); bloc(31, 11 + y0, 4, 4, "#ffe066", "#c9a020", true);
      for (let k = 0; k < 4; k++) P(11 + k * 5, 4 + y0 + (k % 2) * 3, 1, 1, "#ffe066"); }
    if (ch === "c_masque") { if (face) { bloc(10, 13 + y0, 20, 7, "#2a8fd0", "#14507a", true); P(12, 14 + y0, 7, 4, "rgba(190,235,255,0.4)"); P(21, 14 + y0, 7, 4, "rgba(190,235,255,0.4)"); P(13, 14 + y0, 2, 1, "#ffffff"); P(22, 14 + y0, 2, 1, "#ffffff"); }
      P(8, 15 + y0, 24, 2, "#14507a"); P(31, 6 + y0, 2, 14, "#e8c02a"); P(30, 6 + y0, 3, 2, "#e8c02a"); P(29, 19 + y0, 3, 2, "#e8c02a"); }
    if (ch === "c_lutin") { const V = "#2e8b57", VO = "#174a2e";
      bloc(9, 4 + y0, 22, 6, V, VO, true); P(8, 9 + y0, 24, 3, "#c0392b"); for (let x = 9; x < 31; x += 3) P(x, 10 + y0, 1, 1, "#ffd966");
      P(13, 1 + y0, 14, 3, V); P(17, -2 + y0, 10, 3, V); P(23, -4 + y0, 7, 2, V); P(28, -3 + y0, 3, 3, V); bloc(30, -2 + y0, 3, 3, "#ffd966", "#c9a020", true); }
    if (ch === "casquette") { bloc(10, 4 + y0, 20, 7, "#2a7fc1", "#174a73", true); P(10, 4 + y0, 4, 7, "#1f5e90"); P(17, 5 + y0, 6, 1, "#5aa8e0"); if (face) { bloc(16, 11 + y0, 15, 2, "#1f5e90", "#174a73"); } else bloc(9, 11 + y0, 15, 2, "#1f5e90", "#174a73"); P(19, 4 + y0, 2, 1, "#ffd966"); }
    if (ch === "bob") { bloc(11, 2 + y0, 18, 8, "#8a9a5b", "#4f5a2e", true); bloc(6, 10 + y0, 28, 2, "#6f7d48", "#4f5a2e"); P(11, 2 + y0, 4, 8, "#6f7d48"); P(15, 3 + y0, 4, 1, "#a7b878"); P(11, 8 + y0, 18, 1, "#4f5a2e"); }
    if (ch === "paille") { bloc(12, 0 + y0, 16, 8, "#e0bc55", "#9a7a28", true); bloc(3, 8 + y0, 34, 3, "#ecc964", "#9a7a28"); P(12, 6 + y0, 16, 2, "#b8382e"); P(12, 0 + y0, 4, 6, "#c9a442"); for (let k = 0; k < 6; k++) P(5 + k * 6, 9 + y0, 2, 1, "#c9a442"); }
    if (ch === "bonnet") { bloc(11, 2 + y0, 18, 8, "#c0392b", "#7a1f16", true); bloc(24, -1 + y0, 6, 5, "#c0392b", "#7a1f16"); bloc(29, -3 + y0, 4, 4, "#f4f1ea", "#b8b2a8"); bloc(9, 9 + y0, 22, 3, "#f4f1ea", "#b8b2a8"); P(11, 2 + y0, 4, 7, "#a02e22"); }
    if (ch === "casque") { bloc(9, 4 + y0, 22, 3, "#2b2b33", "#111116", true); bloc(6, 14 + y0, 4, 8, "#2b2b33", "#111116"); bloc(30, 14 + y0, 4, 8, "#2b2b33", "#111116"); P(7, 16 + y0, 2, 4, "#e66fa0"); P(31, 16 + y0, 2, 4, "#e66fa0"); P(7, 7 + y0, 2, 7, "#2b2b33"); P(31, 7 + y0, 2, 7, "#2b2b33"); if (face) { P(31, 22 + y0, 1, 3, "#2b2b33"); P(28, 24 + y0, 4, 1, "#2b2b33"); } }
    if (ch === "couronnechampion") {
      // 🏆 la couronne des champions : plus haute, pierres de toutes les couleurs, une étoile qui scintille
      bloc(10, 1 + y0, 20, 7, "#ffd23a", "#9a6f10");
      [[10, -4], [14, -2], [18, -6], [23, -2], [27, -4]].forEach(([x, y]) => { bloc(x, y + y0, 3, 6, "#ffd23a", "#9a6f10"); P(x + 1, y - 1 + y0, 1, 1, "#fff3b0"); });
      P(10, 1 + y0, 20, 1, "#fff3b0"); P(10, 6 + y0, 20, 1, "#c9961a");
      [[12, "#3a8dde"], [16, "#2ecc71"], [19, "#c0392b"], [23, "#9b59b6"], [26, "#3a8dde"]].forEach(([x, c]) => P(x, 3 + y0, 2, 2, c));
      P(19, -6 + y0, 1, 1, "#ffffff"); if (Math.sin((t || 0) * 4) > 0.3) { P(17, -7 + y0, 1, 1, "#ffffff"); P(21, -7 + y0, 1, 1, "#ffffff"); P(19, -8 + y0, 1, 1, "#ffffff"); }
    }
    if (ch === "couronne") { bloc(11, 2 + y0, 18, 6, "#e8b42a", "#9a6f10"); [11, 16, 22, 27].forEach((x, k) => bloc(x + (k > 1 ? -1 : 0), -2 + y0 + (k % 3 ? 0 : 1), 3, 4, "#e8b42a", "#9a6f10")); P(18, 4 + y0, 4, 3, "#c0392b"); P(13, 4 + y0, 2, 2, "#3a8dde"); P(25, 4 + y0, 2, 2, "#3a8dde"); P(11, 2 + y0, 18, 1, "#fde68a"); }
    // le bandana fait le tour de la tête : une bande sur le front, le nœud et les deux pans sur le côté
    if (ch === "bandana") {
      bloc(9, 7 + y0, 22, 4, "#c0392b", "#7a1f16"); P(10, 7 + y0, 20, 1, "#e0574a");
      [[12, 8], [16, 9], [20, 8], [24, 9], [28, 8]].forEach(([x, y]) => P(x, y + y0, 1, 1, "#f4f1ea"));
      if (face) { bloc(30, 7 + y0, 3, 3, "#c0392b", "#7a1f16"); P(32, 10 + y0, 2, 4, "#c0392b"); P(33, 13 + y0, 1, 2, "#a02a20"); P(31, 10 + y0, 1, 3, "#a02a20"); }
      else { bloc(18, 7 + y0, 4, 4, "#a02a20", "#7a1f16"); P(18, 11 + y0, 2, 4, "#c0392b"); P(21, 11 + y0, 2, 3, "#c0392b"); }
    }
    if (ch === "melon") { bloc(12, 1 + y0, 16, 8, "#22222a", "#0a0a10", true); bloc(8, 8 + y0, 24, 2, "#1a1a20", "#0a0a10"); P(12, 6 + y0, 16, 1, "#3a3a46"); P(14, 2 + y0, 3, 3, "#3a3a46"); }
    if (ch === "fleurs") { P(10, 8 + y0, 20, 1, "#3f9a4a"); [["#ff9ad0", 10], ["#ffe066", 14], ["#ffffff", 18], ["#c39bff", 22], ["#ff9a5a", 26]].forEach(([c, x], k) => { P(x, 6 + y0 + (k % 2), 3, 3, c); P(x + 1, 7 + y0 + (k % 2), 1, 1, "#e8a02a"); }); }
    if (ch === "champi") { bloc(7, 1 + y0, 26, 9, "#d0302a", "#7a1010", true); [[11, 3], [18, 2], [25, 4], [14, 6], [22, 6]].forEach(([x, y]) => P(x, y + y0, 3, 2, "#f4f1ea")); P(9, 9 + y0, 22, 1, "#f4ecd8"); }
    if (ch === "antennes") { P(10, 8 + y0, 20, 1, "#5ab86a"); [12, 26].forEach((x, k) => { P(x + (k ? 1 : 0), 1 + y0, 1, 7, "#5ab86a"); bloc(x - 1 + (k ? 1 : 0), -2 + y0, 3, 3, "#8dff8a", "#3a8a3a", true); }); }
    if (ch === "ours") { bloc(10, 2 + y0, 20, 9, "#8a5a3a", "#4a2a10", true); bloc(9, 0 + y0, 5, 5, "#8a5a3a", "#4a2a10", true); bloc(26, 0 + y0, 5, 5, "#8a5a3a", "#4a2a10", true); P(10, 1 + y0, 3, 3, "#d8a878"); P(27, 1 + y0, 3, 3, "#d8a878"); P(10, 9 + y0, 20, 2, "#6a4020"); }
    if (ch === "casqueneon") {
      // 🌈 RGB : cyan, violet, jaune, rouge, qui défilent, avec des clignotements au hasard
      const tt = t || 0, RGB = ["#3affff", "#b84aff", "#ffe03a", "#ff3a4a"], pas = Math.floor(tt * 3);
      const alea = (n) => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
      const flash = alea(Math.floor(tt * 9)) > 0.82, c1 = RGB[pas % 4], c2 = RGB[(pas + 2) % 4], g = flash ? "#ffffff" : c1;
      P(10, 3 + y0, 20, 2, "#2b2b33"); for (let x = 12; x < 28; x++) P(x, 2 + y0, 1, 1, RGB[(Math.floor(x / 3) + pas) % 4]);
      P(7, 5 + y0, 2, 8, "#2b2b33"); P(31, 5 + y0, 2, 8, "#2b2b33");
      bloc(6, 13 + y0, 5, 8, "#2b2b33", "#111116"); bloc(29, 13 + y0, 5, 8, "#2b2b33", "#111116");
      P(7, 14 + y0, 2, 6, g); P(31, 14 + y0, 2, 6, flash ? "#ffffff" : c2);
      if (flash || alea(pas) > 0.5) { P(5, 15 + y0, 1, 4, "rgba(255,255,255,0.35)"); P(34, 15 + y0, 1, 4, "rgba(255,255,255,0.35)"); }
      P(31, 21 + y0, 1, 3, "#2b2b33"); P(28, 23 + y0, 3, 1, "#2b2b33"); P(27, 23 + y0, 1, 1, g);
    }
    if (ch === "cornelicorne") { P(10, 8 + y0, 20, 1, "#ff9ad0");
      // les petites oreilles de licorne sur le serre-tête
      [[11, 1], [26, -1]].forEach(([x, d]) => { P(x, 5 + y0, 3, 3, "#ffffff"); P(x + (d > 0 ? 0 : 1), 3 + y0, 2, 2, "#ffffff"); P(x + (d > 0 ? 0 : 2), 2 + y0, 1, 1, "#ffffff"); P(x + 1, 5 + y0, 1, 2, "#ffb6d9"); P(x + (d > 0 ? 0 : 1), 4 + y0, 1, 1, "#ffb6d9"); P(x + (d > 0 ? -1 : 3), 4 + y0, 1, 4, "#d8c8e8"); }); for (let r = 0; r < 8; r++) P(19 + (r > 4 ? 0 : 0), 7 + y0 - r, r > 5 ? 1 : 2, 1, ["#ff9ad0", "#ffe066", "#a8e6ff", "#c39bff"][r % 4]); if (Math.sin((t || 0) * 5) > 0.6) P(22, -1 + y0, 1, 1, "#ffffff"); }
    if (ch === "cornesdiable") {
      // 😈 des cornes qui rougeoient, clignotent, avec des petites flammes qui dansent au bout
      const tt = t || 0, lum = Math.sin(tt * 6) > 0.2, f = Math.floor(tt * 10) % 3;
      const c1 = lum ? "#ff3a2a" : "#b01818", c2 = lum ? "#ff8a3a" : "#d0302a";
      P(10, 8 + y0, 20, 1, "#5a0a0a");
      [[11, -1], [26, 1]].forEach(([x, d]) => {
        // une vraie corne recourbée : large à la base, fine au bout, qui part vers l'extérieur
        [[0, 4], [0, 4], [0, 4], [-1, 3], [-1, 3], [-2, 3], [-2, 2], [-3, 2], [-3, 1]].forEach(([o, w], r) => {
          const xx = d < 0 ? x + o : x + 3 - o - w + 1; P(xx, 8 + y0 - r, w, 1, r % 3 === 1 ? c2 : c1); P(d < 0 ? xx : xx + w - 1, 8 + y0 - r, 1, 1, "#5a0a0a");
        });
        P(x + (d < 0 ? 1 : 2), 6 + y0, 1, 1, "#ffb0a0");
        // la petite flamme
        const fx = x + (d < 0 ? -3 : 5), fy = -1 + y0;
        P(fx - (f === 1 ? 1 : 0), fy - 1, 2, 2, "#ff8a1a"); P(fx, fy - 3 - (f === 2 ? 1 : 0), 1, 2, "#ffd23a"); if (f === 0) P(fx + d, fy - 4, 1, 1, "#fff3b0");
      });
      if (lum) { P(11, 1 + y0, 1, 1, "rgba(255,120,60,0.6)"); P(28, 1 + y0, 1, 1, "rgba(255,120,60,0.6)"); }
    }
    if (ch === "chat") { P(10, 8 + y0, 20, 1, "#e66fa0"); [11, 24].forEach((x) => { bloc(x, 3 + y0, 5, 5, "#e66fa0", "#9a3a6a"); P(x + 1, 1 + y0, 3, 2, "#e66fa0"); P(x + 2, 0 + y0, 1, 1, "#e66fa0"); P(x + 1, 4 + y0, 3, 3, "#f9c3d8"); }); }
    if (ch === "toque") { bloc(11, -3 + y0, 18, 10, "#f7f7fa", "#b8b8c4", true); bloc(9, -1 + y0, 6, 6, "#f7f7fa", "#b8b8c4", true); bloc(25, -1 + y0, 6, 6, "#f7f7fa", "#b8b8c4", true); bloc(12, 6 + y0, 16, 4, "#f7f7fa", "#b8b8c4"); P(12, 7 + y0, 16, 1, "#dcdce6"); P(14, -2 + y0, 3, 2, "#ffffff"); }
    if (ch === "cowboy") { bloc(12, 1 + y0, 16, 8, "#9a6a3a", "#4a2a10", true); P(18, 1 + y0, 4, 2, "#7a4a26"); bloc(4, 9 + y0, 32, 2, "#8a5a2b", "#4a2a10"); P(3, 7 + y0, 2, 2, "#8a5a2b"); P(35, 7 + y0, 2, 2, "#8a5a2b"); P(12, 7 + y0, 16, 1, "#3a2010"); P(13, 2 + y0, 3, 4, "#b07a48"); }
    if (ch === "hautdeforme") { bloc(12, -2 + y0, 16, 11, "#22222a", "#0a0a10"); bloc(7, 9 + y0, 26, 2, "#1a1a20", "#0a0a10"); P(12, 6 + y0, 16, 2, "#c0392b"); P(13, -1 + y0, 2, 7, "#3a3a46"); }
    if (ch === "pirate") { bloc(8, 4 + y0, 24, 6, "#1a1a20", "#000000"); bloc(5, 2 + y0, 5, 5, "#1a1a20", "#000000"); bloc(30, 2 + y0, 5, 5, "#1a1a20", "#000000"); P(8, 9 + y0, 24, 1, "#e8b42a"); P(18, 5 + y0, 4, 3, "#f4f1ea"); P(19, 6 + y0, 1, 1, "#000000"); P(21, 6 + y0, 1, 1, "#000000"); P(18, 8 + y0, 4, 1, "#f4f1ea"); }
    if (ch === "viking") { bloc(10, 3 + y0, 20, 8, "#a8b0bc", "#5a626e", true); P(10, 10 + y0, 20, 2, "#8a6a2a"); P(19, 3 + y0, 2, 8, "#8a929e"); P(12, 4 + y0, 3, 2, "#d4dae2"); [[6, -1], [31, 1]].forEach(([x, d]) => { bloc(x, 3 + y0, 3, 5, "#f4ecd8", "#9a8a60"); P(x + (d < 0 ? -1 : 1), 0 + y0, 2, 3, "#f4ecd8"); P(x + (d < 0 ? -2 : 3), -2 + y0, 1, 2, "#f4ecd8"); }); }
    if (ch === "sorcier") {
      for (let r = 0; r < 13; r++) { const w = Math.max(2, 18 - Math.round(r * 1.35)), x = 11 + Math.round(r * 0.67) + (r > 9 ? (r - 9) * 2 : 0); P(x - 1, -3 + y0 + (12 - r), w + 2, 1, "#2a1850"); P(x, -3 + y0 + (12 - r), w, 1, "#5a3d9a"); }
      bloc(5, 9 + y0, 30, 2, "#4a2f80", "#2a1850"); P(11, 6 + y0, 18, 2, "#e8b42a");
      [[15, 4], [21, 1], [19, 6]].forEach(([x, y]) => { P(x, y + y0, 1, 1, "#ffd966"); P(x - 1, y + 1 + y0, 3, 1, "#ffd966"); P(x, y + 2 + y0, 1, 1, "#ffd966"); });
    }
    if (ch === "helice") { const f = Math.floor((t || 0) * 14) % 3, w = [14, 7, 2][f]; bloc(11, 3 + y0, 18, 6, "#3a8dde", "#1a4a8a", true); P(12, 4 + y0, 4, 2, "#7cc4f0"); P(13, 3 + y0, 2, 6, "#ffd23a"); P(25, 3 + y0, 2, 6, "#e74c3c"); P(face ? 26 : 8, 8 + y0, 7, 2, "#1a4a8a"); P(19, 0 + y0, 2, 3, "#5a5a66"); P(20 - w / 2 | 0, -1 + y0, w, 1, f === 1 ? "#ffd23a" : "#e74c3c"); }
    if (ch === "lauriers") { [0, 1, 2, 3].forEach((k) => { P(10 + k * 2, 8 + y0 - k, 2, 2, k % 2 ? "#e8b42a" : "#ffd966"); P(28 - k * 2, 8 + y0 - k, 2, 2, k % 2 ? "#e8b42a" : "#ffd966"); P(11 + k * 2, 7 + y0 - k, 1, 1, "#9a6f10"); P(28 - k * 2, 7 + y0 - k, 1, 1, "#9a6f10"); }); if (Math.sin((t || 0) * 3) > 0.6) P(14, 4 + y0, 1, 1, "#ffffff"); }
    if (ch === "bonnetpj") { bloc(10, 1 + y0, 20, 8, "#7cc4f0", "#2a6a9a", true); P(9, 8 + y0, 22, 3, "#f4f1ea"); for (let x = 10; x < 30; x += 2) P(x, 9 + y0, 1, 1, "#d6e6f0"); bloc(18, -3 + y0, 4, 4, "#ffffff", "#b8c8d8", true);
      if (face) [[14, 3], [14, 4], [14, 5], [14, 6], [15, 3], [16, 3], [16, 4], [15, 5], [21, 3], [21, 4], [21, 5], [21, 6], [20, 6], [19, 5]].forEach(([x, y]) => P(x + 1, y + y0, 1, 1, "#1a3a6a")); }
    if (ch === "aureole") { const lum = Math.sin((t || 0) * 3) > 0 ? "#fff3b0" : "#ffe066"; P(13, -2 + y0, 14, 1, lum); P(12, -1 + y0, 1, 2, lum); P(27, -1 + y0, 1, 2, lum); P(13, 1 + y0, 14, 1, "#e8b42a"); P(14, -1 + y0, 12, 2, "rgba(255,240,160,0.25)"); }
    if (ch === "dragon") { bloc(9, 3 + y0, 22, 9, "#3f9a4a", "#1f5a2a", true); P(9, 3 + y0, 4, 9, "#2f7a3a"); P(12, 6 + y0, 2, 2, "#ffe066"); P(26, 6 + y0, 2, 2, "#ffe066"); P(12, 7 + y0, 1, 1, "#1a1a1a"); P(27, 7 + y0, 1, 1, "#1a1a1a"); [15, 19, 23].forEach((x, k) => P(x, 1 + y0 - (k === 1 ? 1 : 0), 2, 2 + (k === 1 ? 1 : 0), "#2a7a3a")); P(8, 0 + y0, 2, 4, "#f4ecd8"); P(30, 0 + y0, 2, 4, "#f4ecd8"); for (let k = 0; k < 10; k++) P(10 + k * 2, 12 + y0, 1, 1, "#f4f1ea"); }
    if (ch === "diademe") { bloc(11, 4 + y0, 18, 4, "#d8e4f0", "#7a8aa0"); [11, 15, 19, 23, 27].forEach((x, k) => { P(x, (k === 2 ? -1 : 1) + y0, 2, k === 2 ? 5 : 3, "#d8e4f0"); P(x, (k === 2 ? 0 : 2) + y0, 2, 1, "#5ab0ff"); }); P(18, 4 + y0, 4, 3, "#3a8dde"); P(18, 4 + y0, 1, 1, "#ffffff"); P(13, 5 + y0, 2, 2, "#5ab0ff"); P(25, 5 + y0, 2, 2, "#5ab0ff"); if (Math.sin((t || 0) * 5) > 0.6) P(24, 0 + y0, 1, 1, "#ffffff"); }
    // 🦜 le perroquet sur l'épaule (à droite de l'écran)
    if (cfg.compagnon === "perroquet") {
      // 🦜 posé sur l'épaule (à droite de l'écran), devant le bas du visage
      const yP = yT, h = Math.sin((t || 0) * 5) > 0.7 ? 1 : 0, x = 26;
      bloc(x, yP - 7 + h, 4, 6, "#e83a3a", "#7a1010");                        // le corps
      P(x + 1, yP - 4 + h, 2, 3, "#2a7ad8"); P(x + 1, yP - 2 + h, 2, 1, "#ffd23a"); // l'aile
      bloc(x, yP - 10 + h, 4, 3, "#e83a3a", "#7a1010");                       // la tête
      if (face) { P(x + 4, yP - 9 + h, 1, 2, "#f4e0a0"); P(x + 4, yP - 8 + h, 1, 1, "#3a3a3a"); P(x + 2, yP - 9 + h, 1, 1, "#ffffff"); P(x + 3, yP - 9 + h, 1, 1, "#1a1a1a"); }
      else P(x + 1, yP - 9 + h, 2, 1, "#b02020");
      P(x + 1, yP, 1, 1, "#3a3a3a"); P(x + 3, yP, 1, 1, "#3a3a3a");          // les pattes, sur l'épaule
    }
    // --- le bras qui fait coucou, à côté de la tête ---
    if (coucou) {
      const yb = yT - 10 + (haut2 ? 0 : 1), xb = haut2 ? 33 : 32;
      bloc(xb, yb, 3, 11, haut, hOO); P(xb + 2, yb, 1, 11, hC);
      const mainC = cfg.main === "gants" ? "#c0392b" : CP === "armuredor" ? "#ffd966" : CP === "armuredemon" || CP === "armuredemonv" ? "#2a2026" : CP === "armurerose" ? "#ffb6d9" : CP === "astronaute" || CP === "chevalier" ? "#c9ced6" : peau;
      bloc(xb - (haut2 ? 0 : 1), yb - 4, 4, 4, mainC, mainC === peau ? pL : teinte(mainC, -0.5)); P(xb + (haut2 ? 3 : -1), yb - 5, 1, 2, mainC);
    }
  }

  // un canevas 40 × 64, agrandi sans flou
  const tampon = document.createElement("canvas");
  tampon.width = GW; tampon.height = GH;
  const gt = tampon.getContext("2d");
  // ✨ les teintures : on peint les cheveux dans un gris « témoin », puis on remplace ce gris pixel par pixel
  const TEMOIN = "#827f81";
  const TEMOINS = [teinte(TEMOIN, -0.5), teinte(TEMOIN, -0.28), TEMOIN, teinte(TEMOIN, 0.28)].map((h) => parseInt(h.slice(1), 16));
  const FIERTE = ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"];
  const LICORNE = ["#ffb3de", "#d4b8ff", "#a8e6ff", "#b8ffd9", "#fff3a8"];
  function couleurTeinture(id, x, y, t) {
    const scint = (n) => ((x * 7 + y * 13 + Math.floor(t * 6)) % n) === 0;
    if (id === "argent") return scint(17) ? "#ffffff" : "#c3ccd8";
    if (id === "arcenciel") return FIERTE[Math.floor(y / 2) % 6];
    if (id === "licorne") return LICORNE[Math.floor((x + y) / 3) % 5];
    if (id === "galaxie") return scint(23) ? "#ffffff" : scint(19) ? "#d6b8ff" : ((x + y) % 9 < 4 ? "#2e1d66" : "#3c2a80");
    if (id === "feu") { const f = Math.sin(x * 1.3 + t * 9) > 0.3 ? 1 : 0; return y < 10 + f ? "#ffe066" : y < 15 + f ? "#ff9a2a" : "#e8401a"; }
    if (id === "neige") return scint(13) ? "#bfe3ff" : "#f0f6ff";
    return "#827f81";
  }
  function rendre(cfg, vue, t, salut) {
    cfg = cfg || DEFAUT;
    gt.clearRect(0, 0, GW, GH); go.clearRect(0, 0, GW + 2 * MARGE, GH); gd.clearRect(-MARGE, -4, GW + 2 * MARGE, GH);
    const tein = cfg.teinture;
    const c = tein ? Object.assign({}, cfg, { cheveux: TEMOIN }) : cfg;
    gt.save(); gt.translate(0, 4); peindre(gt, c, vue || "face", t || 0, salut); gt.restore();
    if (cfg.silhouette === "cintree" || cfg.silhouette === "neutre") silhouette(cfg, t || 0);
    if (tein) {
      const img = gt.getImageData(0, 0, GW, GH), d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], niv = TEMOINS.indexOf(v);
        if (niv < 0) continue;
        const x = (i / 4) % GW, y = Math.floor(i / 4 / GW);
        const col = teinte(couleurTeinture(tein, x, y, t || 0), [-0.45, -0.22, 0, 0.25][niv]);
        const n = parseInt(col.slice(1), 16);
        d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255;
      }
      gt.putImageData(img, 0, 0);
    }
  }
  // 👗 la silhouette se fait APRÈS le dessin : chaque ligne du buste est resserrée (ou élargie pour les hanches)
  // en retirant des colonnes sur les côtés. Comme ça, TOUS les hauts et toutes les tenues s'adaptent tout seuls.
  function silhouette(cfg, t) {
    const dy = cfg.morpho === "petit" ? 3 : cfg.morpho === "grand" ? -2 : 0;
    const jambe = cfg.morpho === "petit" ? 6 : cfg.morpho === "grand" ? 11 : 8;
    const y0 = dy + (Math.sin(t * 2.2) > 0.6 ? 1 : 0), yT = 29 + y0 + 4, yJ = 42 + y0 + 4;
    const profil = {};
    if (cfg.silhouette === "cintree") {
      for (let r = 4; r <= 12; r++) profil[yT + r] = r >= 6 && r <= 10 ? 2 : 1;
      for (let r = 0; r < Math.min(3, jambe); r++) profil[yJ + r] = -1;
    } else for (let r = 6; r <= 10; r++) profil[yT + r] = 1;
    const img = gt.getImageData(0, 0, GW, GH), d = img.data;
    Object.keys(profil).forEach((k) => {
      const y = +k, n = profil[k]; if (y < 0 || y >= GH) return;
      const ligne = d.slice(y * GW * 4, (y + 1) * GW * 4);
      const poser = (x, xs) => { const o = (y * GW + x) * 4; for (let c = 0; c < 4; c++) d[o + c] = xs < 0 ? 0 : ligne[xs * 4 + c]; };
      if (n > 0) {
        // la taille : le buste rentre entre les bras, et un vide apparaît entre le bras et le corps
        for (let x = 15 + n - 1; x >= 13; x--) poser(x, x - n >= 13 ? x - n : -1);
        for (let x = 24 - n + 1; x <= 26; x++) poser(x, x + n <= 26 ? x + n : -1);
        poser(13 + n - 1, 12); poser(26 - n + 1, 27); // le contour du buste suit
      } else {
        // les hanches : les jambes s'élargissent d'un pixel de chaque côté
        for (let x = 11; x < 15; x++) poser(x, x + 1);
        for (let x = 28; x > 24; x--) poser(x, x - 1);
      }
    });
    gt.putImageData(img, 0, 0);
  }
  function dessiner(ctx, cfg, o) {
    o = o || {};
    rendre(cfg, o.vue, o.t, o.salut);
    const taille = o.taille || 3;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tamponDos, Math.round((o.x || 0) - (GW / 2 + MARGE) * taille), Math.round((o.y || 0) - GH * taille), (GW + 2 * MARGE) * taille, GH * taille); // les grandes ailes, derrière
    ctx.drawImage(tampon, Math.round((o.x || 0) - (GW / 2) * taille), Math.round((o.y || 0) - GH * taille), GW * taille, GH * taille);
    ctx.drawImage(tamponObjet, Math.round((o.x || 0) - (GW / 2 + MARGE) * taille), Math.round((o.y || 0) - GH * taille), (GW + 2 * MARGE) * taille, GH * taille); // l'objet en main, par-dessus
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
    PEAUX, CHEVEUX_COUL, YEUX, TENUES, PANTALONS, COIFFURES, LUNETTES, BARBES, MORPHOS, SILHOUETTES, BOUCHES, BOUTIQUE, RAYONS, TAUX_PM, DEFAUT,
    charger, existe, enregistrer, recupererEnLigne, deCesJoueurs, nettoyer, dessiner, tete, canevas
  };
})();

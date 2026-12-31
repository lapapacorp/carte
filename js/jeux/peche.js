// 🎣 PAPAPÊCHE, LE JEU DE PÊCHE DE PAPAJOUE (prototype : les emojis seront remplacés par les vrais dessins)
// Au port : choisis ta zone, ta canne et ton appât, achète du matériel, consulte ton carnet.
// Puis une journée de pêche de 3 minutes : lance, attends la vraie touche, ferre, et combats le poisson
// en gérant la tension de la ligne et en tirant du côté opposé à sa fuite.
// Le score du classement = ta plus grosse prise de la journée (en kg).
JEUX.push({
  id: "peche",
  nom: "Papapêche",
  versionTest: true, // 🔒 réservé aux testeurs pour l'instant (voir config.js et la table carte_testeurs)
  emoji: "🎣",
  image: "img/peche/poissons/gardon.webp",
  desc: "Choisis ta zone, ta canne et ton appât, puis pêche pendant 3 minutes. Ferre au bon moment, tire du côté opposé au poisson, et surveille la tension : trop tendue, la ligne casse ! Revends tes prises pour acheter du meilleur matériel et débloquer de nouveaux coins de pêche.",
  commandes: "Rester appuyé (clic, doigt ou Espace) pour lancer et mouliner · ← → (ou appuyer à gauche / à droite) pour tirer d'un côté",
  sens: "desc",
  format: (s) => String(s).replace(".", ",") + " kg",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 320, p = M.partie(fin);
    const DUREE_JOURNEE = 180;

    // ===================== LES DONNÉES DU JEU =====================
    // rarete : commun / rare / epique / legendaire · poids en kg · prix par kg
    // force (0-1,6) = puissance au combat · viv = change souvent de côté · fen = temps pour ferrer (s)
    const RARETES = { commun: { poids: 60, coul: "#A9D6F5", nom: "Commun" }, rare: { poids: 25, coul: "#4FD1C5", nom: "Rare" },
      epique: { poids: 9, coul: "#9B7BFF", nom: "Épique" }, legendaire: { poids: 2.5, coul: "#FFD966", nom: "Légendaire" } };
    // F(id, nom, emoji, rareté, poids min, poids max (kg), prix au kg, force, vivacité, temps pour ferrer, appâts préférés)
    const F = (id, nom, e, rarete, pmin, pmax, prixKg, force, viv, fen, appats) => ({ id, nom, e, rarete, poids: [pmin, pmax], prixKg, force, viv, fen, appats });
    // Les trouvailles : elles mordent à n'importe quel appât. zones = où on peut les trouver (vide = partout)
    const T = (id, nom, e, rarete, pmin, pmax, prixKg, zones, force) => ({ id, nom, e, rarete, poids: [pmin, pmax], prixKg, force: force || 0.15, viv: 0.1, fen: 1.1, appats: [], zones: zones || [], dechet: true });
    const DECHETS = [
      T("botte", "Vieille botte trouée", "👢", "commun", 0.5, 1.2, 2),
      T("conserve", "Boîte de conserve rouillée", "🥫", "commun", 0.2, 0.4, 5),
      T("sacplastique", "Sac plastique (merci pour la nature 🌱)", "🛍️", "commun", 0.05, 0.1, 40),
      T("chaussette", "Chaussette sale", "🧦", "commun", 0.05, 0.1, 30),
      T("pneu", "Vieux pneu", "🛞", "commun", 5, 8, 0.5, [], 0.35),
      T("canard", "Canard en plastique", "🐤", "rare", 0.05, 0.08, 500, ["marais", "etang"]),
      T("bouteille", "Bouteille à la mer", "🍾", "rare", 0.3, 0.6, 60),
      T("casserole", "Casserole cabossée", "🍳", "rare", 0.6, 1, 30),
      T("parapluie", "Parapluie retourné", "☂️", "rare", 0.4, 0.7, 40),
      T("manette", "Manette perdue", "🎮", "epique", 0.2, 0.4, 600),
      T("telephone", "Téléphone tout mouillé", "📱", "epique", 0.15, 0.25, 1000),
      T("baril", "Baril radioactif", "☢️", "epique", 20, 40, 8, ["riviere", "lac", "large"], 0.45),
      T("poissonradioactif", "Poisson à trois yeux", "🐡", "legendaire", 0.5, 2, 600, ["riviere", "lac"], 0.7),
      T("tresor", "Coffre au trésor", "💰", "legendaire", 5, 10, 200, ["plage", "large"], 0.5),
      T("cle", "Clé de jeu mystère", "🔑", "legendaire", 0.01, 0.02, 60000)
    ];
    // 🌙 / 🌧️ Les poissons qu'on ne trouve que LA NUIT (avec la montre) ou SOUS LA PLUIE (avec le ciré)
    // zones vides = partout
    const DOUCE = ["marais", "etang", "jardin", "riviere", "lac"], MER = ["plage", "large"];
    const M_ = (f, meteo, zones) => Object.assign(f, { meteo, zones });
    const SPECIAUX = [
      M_(F("poissonlune", "Poisson-lune des marais", "🌕", "rare", 0.3, 1.5, 60, 0.4, 0.4, 0.6, ["ver", "pain", "asticot"]), "nuit", DOUCE),
      M_(F("siluremi", "Silure de minuit", "🐋", "epique", 8, 45, 7, 1.2, 0.35, 0.6, ["sardine", "ver"]), "nuit", DOUCE),
      M_(F("calmarlum", "Calmar luminescent", "🦑", "rare", 0.5, 3, 45, 0.5, 0.6, 0.5, ["crevette", "sardine"]), "nuit", MER),
      M_(F("anguillefantome", "Anguille fantôme", "👻", "epique", 0.8, 4, 80, 0.7, 0.85, 0.35, ["ver", "sardine"]), "nuit", []),
      M_(F("brochetargent", "Le Grand Brochet d'argent", "🌙", "legendaire", 8, 25, 40, 1.5, 0.8, 0.3, ["leurre"]), "nuit", DOUCE),
      M_(F("grenouilleflaque", "Grenouille des flaques", "🐸", "commun", 0.05, 0.3, 60, 0.2, 0.7, 0.7, ["ver", "asticot", "pain"]), "pluie", DOUCE),
      M_(F("truiteorage", "Truite d'orage", "⚡", "rare", 0.5, 4, 40, 0.6, 0.85, 0.4, ["ver", "leurre"]), "pluie", DOUCE),
      M_(F("carpearcenciel", "Carpe arc-en-ciel", "🌈", "epique", 3, 18, 12, 1.0, 0.3, 0.6, ["mais", "pain"]), "pluie", DOUCE),
      M_(F("bartempete", "Bar de tempête", "🌊", "rare", 1, 7, 25, 0.8, 0.75, 0.4, ["sardine", "leurre", "crevette"]), "pluie", MER),
      M_(F("roidespluies", "Le Roi des pluies", "👑", "legendaire", 10, 40, 30, 1.5, 0.6, 0.35, ["leurre", "sardine"]), "pluie", [])
    ];
    // ⌚ 🧥 L'équipement qui débloque de nouvelles sorties
    const EQUIPEMENTS = [
      { id: "montre", nom: "Montre lumineuse", e: "⌚", prix: 1500, meteo: "nuit", detail: "Débloque la pêche de nuit : d'autres poissons, et plus de rares" },
      { id: "cire", nom: "Ciré jaune", e: "🧥", prix: 1200, meteo: "pluie", detail: "Débloque les sorties sous la pluie : ça mord plus vite, et les poissons sont plus gros" }
    ];
    // 🎈 les bouchons : juste pour le style (dessins Gemini dans img/peche/bouchons/)
    const BOUCHONS = [
      { id: "classique", nom: "Bouchon classique", prix: 0 },
      { id: "fluo", nom: "Bouchon fluo à plume", prix: 250 },
      { id: "citrouille", nom: "Bouchon citrouille", prix: 250 },
      { id: "sucredorge", nom: "Bouchon sucre d'orge", prix: 300 },
      { id: "champignon", nom: "Bouchon champignon", prix: 300 },
      { id: "canard", nom: "Petit canard", prix: 350 },
      { id: "plumepaon", nom: "Bouchon plumes de paon", prix: 450 },
      { id: "etoile", nom: "Bouchon étoile de Noël", prix: 600 },
      { id: "cristal", nom: "Bouchon de cristal", prix: 900 },
      { id: "arcenciel", nom: "Bouchon arc-en-ciel", prix: 0, exclusif: true, pm: 50000 },
      { id: "diamant", nom: "Bouchon en diamant", prix: 0, exclusif: true, pm: 80000 },
      { id: "couronne", nom: "Bouchon couronné", prix: 0, exclusif: true, pm: 150000 },
      { id: "coeur", nom: "Bouchon cœur", prix: 0, exclusif: true, pm: 40000 },
      { id: "bulle", nom: "Bouchon bulle de savon", prix: 0, exclusif: true, pm: 60000 },
      { id: "lune", nom: "Bouchon lune", prix: 0, exclusif: true, pm: 100000 },
      { id: "fusee", nom: "Bouchon fusée", prix: 0, exclusif: true, pm: 200000 }
    ];
    // 🧵 les couleurs de ligne : pur style, uniquement en papamoula
    const LIGNES = [
      { id: "roseneon", nom: "Ligne rose néon", coul: "#ff4fd8", lueur: true, prix: 0, exclusif: true, pm: 40000 },
      { id: "or", nom: "Ligne en or", coul: "#ffd23a", prix: 0, exclusif: true, pm: 60000 },
      { id: "lumineuse", nom: "Ligne lumineuse", coul: "#7affff", lueur: true, prix: 0, exclusif: true, pm: 90000 },
      { id: "arcenciel", nom: "Ligne arc-en-ciel", coul: "#ff8c00", prix: 0, exclusif: true, pm: 120000 }
    ];
    // les poissons qui préfèrent la nuit (plus nombreux quand il fait noir)
    const NOCTURNES = ["silure", "anguille", "sandre", "poissonchat", "chategout", "lotte", "congre", "barbeau", "carpe", "brochet"];
    let meteo = "jour";
    const ZONES = [
      { id: "marais", nom: "Le petit marais", e: "🐸", prix: 0, eau: ["#3e5b3a", "#24361f"], ciel: ["#2a4a5e", "#5f7f74"], effet: null,
        poissons: [
          F("gardon", "Gardon", "🐟", "commun", 0.1, 0.4, 30, 0.2, 0.3, 0.8, ["pain", "ver", "asticot"]),
          F("epinoche", "Épinoche", "🐟", "commun", 0.01, 0.03, 400, 0.08, 0.8, 0.35, ["asticot", "ver"]),
          F("rotengle", "Rotengle", "🐠", "commun", 0.1, 0.5, 25, 0.22, 0.4, 0.7, ["pain", "mais"]),
          F("grenouille", "Grenouille", "🐸", "commun", 0.05, 0.2, 60, 0.15, 0.8, 0.5, ["ver", "asticot"]),
          F("tanche", "Tanche", "🐟", "rare", 0.5, 2, 25, 0.4, 0.3, 0.7, ["ver", "mais"]),
          F("ecrevisse", "Écrevisse", "🦞", "rare", 0.05, 0.15, 300, 0.3, 0.5, 0.5, ["ver", "sardine"]),
          F("poissonchat", "Poisson-chat", "🐟", "rare", 0.2, 1, 45, 0.45, 0.4, 0.6, ["ver", "sardine"]),
          F("anguille", "Anguille", "🐍", "epique", 0.5, 2.5, 60, 0.6, 0.85, 0.4, ["ver", "sardine"]),
          F("carassin", "Carassin doré", "🐠", "epique", 0.3, 1.5, 120, 0.45, 0.5, 0.5, ["mais", "pain"]),
          F("roigrenouille", "Le roi des grenouilles", "🐸", "legendaire", 0.5, 1.2, 900, 0.55, 0.9, 0.35, ["asticot"])
        ] },
      { id: "etang", nom: "L'étang", e: "🦆", prix: 250, eau: ["#2f6b6b", "#173a40"], ciel: ["#2c5d8a", "#8fb8d0"], effet: null,
        poissons: [
          F("ablette", "Ablette", "🐟", "commun", 0.05, 0.15, 120, 0.1, 0.6, 0.35, ["asticot", "pain"]),
          F("goujon", "Goujon", "🐟", "commun", 0.03, 0.1, 160, 0.1, 0.5, 0.45, ["ver", "asticot"]),
          F("breme", "Brème", "🐟", "commun", 0.5, 3, 10, 0.4, 0.2, 0.9, ["mais", "pain", "ver"]),
          F("carpe", "Carpe", "🐟", "commun", 1, 8, 8, 0.5, 0.2, 1, ["mais", "pain"]),
          F("perche", "Perche", "🐠", "rare", 0.2, 1.5, 40, 0.4, 0.6, 0.5, ["ver", "leurre"]),
          F("carpemiroir", "Carpe miroir", "🐟", "rare", 2, 12, 9, 0.65, 0.25, 0.8, ["mais"]),
          F("gardondore", "Gardon doré", "🐠", "rare", 0.2, 0.6, 120, 0.25, 0.5, 0.5, ["pain", "asticot"]),
          F("brochet", "Brochet", "🐊", "epique", 2, 10, 14, 0.8, 0.7, 0.4, ["leurre", "sardine"]),
          F("carpecuir", "Carpe cuir", "🐟", "epique", 4, 18, 9, 0.85, 0.3, 0.6, ["mais"]),
          F("koi", "Carpe koï", "🎏", "legendaire", 2, 6, 200, 0.6, 0.4, 0.6, ["mais"])
        ] },
      { id: "jardin", nom: "La mare du jardin de Papajoue", e: "🐶", prix: 500, eau: ["#3f6f4f", "#1e3a2a"], ciel: ["#6fa8dc", "#d9f0ff"], effet: "darwin",
        poissons: [
          F("poissonrouge", "Poisson rouge", "🐠", "commun", 0.02, 0.1, 300, 0.1, 0.6, 0.6, ["pain", "asticot", "mais"]),
          F("tetard", "Têtard", "🐸", "commun", 0.005, 0.02, 1500, 0.05, 0.9, 0.35, ["pain", "asticot"]),
          F("escargot", "Escargot d'eau", "🐌", "commun", 0.01, 0.03, 800, 0.05, 0.1, 1.2, ["pain", "mais"]),
          F("gardonvoisin", "Gardon du voisin", "🐟", "commun", 0.1, 0.3, 40, 0.2, 0.4, 0.7, ["pain", "ver"]),
          F("koivoisin", "Koï du voisin (chut !)", "🎏", "rare", 0.5, 2, 90, 0.45, 0.4, 0.6, ["mais", "pain"]),
          F("grenouillerieuse", "Grenouille rieuse", "🐸", "rare", 0.1, 0.4, 120, 0.3, 0.85, 0.45, ["ver", "asticot", "mouche"]),
          F("tortue", "Tortue d'eau", "🐢", "rare", 0.5, 3, 40, 0.5, 0.2, 0.9, ["ver", "sardine"]),
          F("balle", "Balle de tennis de Darwin", "🎾", "epique", 0.05, 0.06, 4000, 0.2, 0.3, 1, ["pain", "ver", "mais"]),
          F("poissonrougeobese", "Poisson rouge obèse", "🐡", "epique", 1, 3, 120, 0.5, 0.3, 0.7, ["pain", "mais"]),
          F("telecommande", "La télécommande perdue", "📺", "legendaire", 0.15, 0.25, 6000, 0.3, 0.2, 0.8, ["pain", "ver", "mais", "asticot"])
        ] },
      { id: "riviere", nom: "La rivière", e: "🏞️", prix: 800, eau: ["#2d5f8a", "#163452"], ciel: ["#3a6fa0", "#a9d6f5"], effet: "courant",
        poissons: [
          F("vairon", "Vairon", "🐟", "commun", 0.01, 0.04, 350, 0.08, 0.85, 0.3, ["asticot", "pain"]),
          F("chevesne", "Chevesne", "🐟", "commun", 0.3, 2, 15, 0.4, 0.5, 0.7, ["pain", "mais", "asticot"]),
          F("hotu", "Hotu", "🐟", "commun", 0.3, 1.5, 18, 0.35, 0.4, 0.7, ["ver", "pain"]),
          F("truite", "Truite fario", "🐟", "commun", 0.2, 2, 35, 0.45, 0.75, 0.45, ["ver", "asticot", "leurre"]),
          F("barbeau", "Barbeau", "🐟", "rare", 1, 5, 18, 0.65, 0.4, 0.6, ["ver", "mais"]),
          F("ombre", "Ombre commun", "🐠", "rare", 0.3, 1.2, 70, 0.4, 0.7, 0.4, ["asticot", "leurre"]),
          F("aspe", "Aspe", "🐟", "rare", 1, 6, 20, 0.7, 0.8, 0.4, ["leurre"]),
          F("saumon", "Saumon", "🐟", "epique", 3, 12, 25, 0.95, 0.65, 0.45, ["leurre", "crevette"]),
          F("truitemer", "Truite de mer", "🐟", "epique", 2, 8, 35, 0.85, 0.75, 0.4, ["leurre", "crevette"]),
          F("esturgeon", "Esturgeon", "🦈", "legendaire", 15, 60, 30, 1.3, 0.3, 0.6, ["ver", "sardine"])
        ] },
      { id: "lac", nom: "Le grand lac", e: "⛰️", prix: 2000, eau: ["#1f4e79", "#0d2540"], ciel: ["#22476e", "#9ec4e0"], effet: null,
        poissons: [
          F("gardon2", "Gros gardon", "🐟", "commun", 0.3, 1, 30, 0.3, 0.4, 0.7, ["pain", "asticot"]),
          F("perchesoleil", "Perche soleil", "🐠", "commun", 0.05, 0.25, 120, 0.15, 0.6, 0.5, ["ver", "asticot"]),
          F("lavaret", "Lavaret", "🐟", "commun", 0.3, 1.5, 35, 0.35, 0.5, 0.5, ["asticot", "ver"]),
          F("ecrevisse2", "Écrevisse américaine", "🦞", "commun", 0.05, 0.12, 250, 0.25, 0.4, 0.6, ["sardine", "ver"]),
          F("blackbass", "Black-bass", "🐠", "rare", 0.5, 3, 35, 0.65, 0.75, 0.45, ["leurre", "ver"]),
          F("sandre", "Sandre", "🐟", "rare", 1, 6, 25, 0.7, 0.5, 0.5, ["leurre", "sardine"]),
          F("truitelac", "Truite lacustre", "🐟", "rare", 1, 8, 25, 0.75, 0.65, 0.45, ["leurre", "ver"]),
          F("silure", "Silure", "🐋", "epique", 10, 60, 4, 1.05, 0.3, 0.8, ["sardine", "ver"]),
          F("carpegeante", "Carpe géante", "🐟", "epique", 15, 35, 6, 1.0, 0.25, 0.8, ["mais"]),
          F("omble", "Omble chevalier", "🐠", "legendaire", 0.5, 3, 250, 0.6, 0.8, 0.35, ["leurre"])
        ] },
      { id: "egouts", nom: "Les égouts de la ville", e: "🐀", prix: 3000, eau: ["#3b4a2e", "#1a2114"], ciel: ["#2b2622", "#4a3a2a"], effet: "sombre",
        poissons: [
          F("carpeegout", "Carpe grise des égouts", "🐟", "commun", 1, 6, 6, 0.5, 0.25, 0.8, ["pain", "mais"]),
          F("chategout", "Poisson-chat d'égout", "🐟", "commun", 0.3, 2, 18, 0.45, 0.4, 0.6, ["ver", "sardine"]),
          F("rat", "Rat nageur", "🐀", "commun", 0.2, 0.5, 50, 0.3, 0.9, 0.4, ["pain", "mais", "sardine"]),
          F("sardineboite", "Sardine en boîte (vivante !)", "🥫", "commun", 0.1, 0.2, 150, 0.2, 0.6, 0.5, ["pain", "crevette"]),
          F("anguilleelec", "Anguille électrique", "⚡", "rare", 1, 4, 45, 0.7, 0.8, 0.4, ["ver", "sardine"]),
          F("cravate", "Poisson à cravate", "👔", "rare", 0.5, 2, 70, 0.45, 0.5, 0.5, ["leurre", "pain"]),
          F("silureegout", "Silure des égouts", "🐋", "rare", 5, 25, 8, 0.9, 0.3, 0.7, ["sardine", "ver"]),
          F("crocodile", "Crocodile blanc des égouts", "🐊", "epique", 30, 120, 6, 1.4, 0.5, 0.4, ["sardine"]),
          F("medusefluo", "Méduse fluo", "🪼", "epique", 0.3, 1.5, 150, 0.35, 0.7, 0.5, ["crevette"]),
          F("poissonrougegeant", "Poisson rouge géant (relâché dans les toilettes)", "🐠", "legendaire", 5, 15, 120, 1.0, 0.5, 0.5, ["pain", "mais"])
        ] },
      { id: "plage", nom: "Le bord de mer", e: "🏖️", prix: 4000, eau: ["#1b6ca8", "#0c3a63"], ciel: ["#3f86c4", "#ffe2b3"], effet: "vagues",
        poissons: [
          F("sardinepoisson", "Sardine", "🐟", "commun", 0.03, 0.1, 200, 0.12, 0.7, 0.4, ["crevette", "pain"]),
          F("mulet", "Mulet", "🐟", "commun", 0.5, 3, 15, 0.5, 0.5, 0.6, ["pain", "crevette"]),
          F("maquereau", "Maquereau", "🐟", "commun", 0.2, 1, 40, 0.45, 0.7, 0.5, ["leurre", "sardine", "crevette"]),
          F("crabe", "Crabe vert", "🦀", "commun", 0.2, 1, 45, 0.35, 0.4, 0.7, ["sardine", "crevette"]),
          F("dorade", "Dorade royale", "🐠", "rare", 0.5, 3, 45, 0.65, 0.6, 0.45, ["crevette"]),
          F("bar", "Bar", "🐟", "rare", 1, 6, 40, 0.8, 0.65, 0.45, ["leurre", "crevette"]),
          F("sole", "Sole", "🐟", "rare", 0.3, 1.5, 90, 0.4, 0.3, 0.6, ["ver", "crevette"]),
          F("seiche", "Seiche", "🦑", "epique", 0.5, 3, 90, 0.55, 0.8, 0.4, ["crevette"]),
          F("congre", "Congre", "🐍", "epique", 3, 20, 15, 1.0, 0.6, 0.5, ["sardine"]),
          F("homard", "Homard bleu", "🦞", "legendaire", 1, 4, 300, 0.75, 0.4, 0.5, ["sardine"])
        ] },
      { id: "grotte", nom: "La grotte souterraine", e: "🦇", prix: 7000, eau: ["#0f2a3a", "#04101a"], ciel: ["#14121c", "#2a2438"], effet: "sombre", lueur: true,
        poissons: [
          F("aveugle", "Poisson aveugle des cavernes", "🐟", "commun", 0.05, 0.2, 150, 0.2, 0.4, 0.6, ["asticot", "ver"]),
          F("crevettefantome", "Crevette fantôme", "🦐", "commun", 0.01, 0.03, 900, 0.08, 0.8, 0.35, ["pain", "asticot"]),
          F("gobie", "Gobie des grottes", "🐟", "commun", 0.03, 0.1, 300, 0.12, 0.6, 0.45, ["ver"]),
          F("lanterne", "Poisson lanterne", "🏮", "commun", 0.1, 0.4, 120, 0.25, 0.5, 0.5, ["crevette", "asticot"]),
          F("cristal", "Poisson cristal", "💎", "rare", 0.2, 1, 200, 0.4, 0.6, 0.4, ["leurre", "crevette"]),
          F("anguillephospho", "Anguille phosphorescente", "🐍", "rare", 0.5, 2, 90, 0.6, 0.85, 0.35, ["ver", "sardine"]),
          F("ecrevissealbinos", "Écrevisse albinos", "🦞", "rare", 0.05, 0.2, 600, 0.3, 0.4, 0.55, ["sardine", "ver"]),
          F("champignon", "Poisson-champignon", "🍄", "epique", 0.5, 3, 150, 0.55, 0.4, 0.5, ["ver", "mais"]),
          F("raiepierre", "Raie de pierre", "🪨", "epique", 3, 15, 30, 1.0, 0.3, 0.5, ["sardine", "crevette"]),
          F("dragon", "Le dragon des profondeurs", "🐉", "legendaire", 40, 150, 30, 1.7, 0.7, 0.35, ["sardine", "leurre"])
        ] },
      { id: "large", nom: "La pleine mer (bateau)", e: "⛵", prix: 9000, eau: ["#0f3c66", "#061a33"], ciel: ["#204e80", "#cfe6f5"], effet: "houle",
        poissons: [
          F("merlan", "Merlan", "🐟", "commun", 0.3, 1.5, 30, 0.4, 0.5, 0.6, ["sardine", "crevette"]),
          F("lieu", "Lieu jaune", "🐟", "commun", 1, 6, 25, 0.7, 0.5, 0.6, ["leurre", "sardine"]),
          F("bonite", "Bonite", "🐟", "commun", 1, 5, 25, 0.75, 0.7, 0.45, ["leurre"]),
          F("chinchard", "Chinchard", "🐟", "commun", 0.2, 1, 40, 0.35, 0.6, 0.5, ["sardine", "leurre"]),
          F("poulpe", "Poulpe", "🐙", "rare", 1, 8, 30, 0.8, 0.4, 0.6, ["crevette", "sardine"]),
          F("thon", "Thon rouge", "🐟", "rare", 10, 80, 12, 1.2, 0.55, 0.45, ["sardine", "leurre"]),
          F("coryphene", "Coryphène", "🐠", "rare", 3, 15, 30, 0.95, 0.85, 0.4, ["leurre"]),
          F("espadon", "Espadon", "🐟", "epique", 30, 150, 10, 1.35, 0.85, 0.35, ["leurre"]),
          F("marlin", "Marlin bleu", "🐟", "epique", 50, 200, 8, 1.45, 0.9, 0.35, ["leurre", "sardine"]),
          F("requin", "Requin bleu", "🦈", "legendaire", 50, 250, 8, 1.6, 0.6, 0.4, ["sardine"]),
          F("calmar", "Calmar géant", "🦑", "legendaire", 80, 300, 7, 1.65, 0.5, 0.45, ["crevette", "sardine"])
        ] },
      { id: "glace", nom: "Le trou dans la glace", e: "🧊", prix: 15000, eau: ["#16324f", "#081626"], ciel: ["#6f8fae", "#e8f4fd"], effet: "froid",
        poissons: [
          F("eperlan", "Éperlan", "🐟", "commun", 0.02, 0.08, 400, 0.12, 0.7, 0.35, ["asticot"]),
          F("perchedesglaces", "Perche des glaces", "🐠", "commun", 0.2, 1, 60, 0.4, 0.6, 0.45, ["ver", "asticot"]),
          F("coregone", "Corégone", "🐟", "commun", 0.3, 2, 40, 0.45, 0.4, 0.45, ["asticot", "ver"]),
          F("omblearctique", "Omble arctique", "🐠", "commun", 0.5, 3, 50, 0.55, 0.6, 0.4, ["asticot", "leurre"]),
          F("lotte", "Lotte", "🐟", "rare", 1, 5, 45, 0.7, 0.3, 0.55, ["sardine", "ver"]),
          F("truitegrise", "Truite grise", "🐟", "rare", 2, 15, 25, 0.9, 0.55, 0.45, ["leurre", "sardine"]),
          F("ombrearctique", "Ombre arctique", "🐠", "rare", 0.3, 1.5, 120, 0.5, 0.75, 0.35, ["asticot", "leurre"]),
          F("brochetgivre", "Brochet givré", "🐊", "epique", 4, 12, 60, 1.0, 0.7, 0.35, ["leurre", "sardine"]),
          F("taimen", "Taïmen", "🐟", "epique", 10, 40, 25, 1.25, 0.65, 0.35, ["leurre"]),
          F("brochetgeant", "Brochet géant", "🐊", "legendaire", 8, 22, 60, 1.2, 0.75, 0.3, ["leurre", "sardine"])
        ] }
    ];
    const CANNES = [
      { id: "fil", nom: "Ligne à main (rien qu'un bout de bois)", e: "🧵", prix: 0, tension: 0.7, moulinet: 0.75 },
      { id: "branche", nom: "Branche d'arbre et ficelle", e: "🌿", prix: 60, tension: 0.85, moulinet: 0.88 },
      { id: "bambou", nom: "Canne en bambou", e: "🎋", prix: 200, tension: 1, moulinet: 1 },
      { id: "fibre", nom: "Canne en fibre", e: "🎣", prix: 600, tension: 1.3, moulinet: 1.15 },
      { id: "carbone", nom: "Canne carbone", e: "🎣", prix: 1800, tension: 1.7, moulinet: 1.3 },
      { id: "mer", nom: "Canne de mer", e: "🎣", prix: 5500, tension: 2.3, moulinet: 1.5 },
      { id: "legende", nom: "Canne légendaire", e: "✨", prix: 15000, tension: 3, moulinet: 1.8 },
      { id: "papajoue", nom: "Canne dorée de Papajoue", e: "👑", prix: 0, exclusif: true, pm: 1200000, tension: 3.6, moulinet: 2.1 }
    ];
    // Les fils : solidite = s'ajoute à la canne contre la casse · longueur = réserve de fil avant que le poisson vide la bobine
    // discretion > 1 = fil fin, presque invisible : les poissons mordent plus vite
    const FILS = [
      { id: "nylon12", nom: "Nylon fin 0,12 mm", e: "🧵", prix: 0, solidite: 0, longueur: 100, discretion: 1.15 },
      { id: "nylon18", nom: "Nylon 0,18 mm", e: "🧵", prix: 80, solidite: 0.15, longueur: 110, discretion: 1.05 },
      { id: "nylon25", nom: "Nylon 0,25 mm", e: "🧵", prix: 300, solidite: 0.3, longueur: 120, discretion: 1 },
      { id: "nylon35", nom: "Gros nylon 0,35 mm", e: "🧵", prix: 900, solidite: 0.5, longueur: 130, discretion: 0.92 },
      { id: "tresse", nom: "Tresse multibrins", e: "🪢", prix: 2500, solidite: 0.8, longueur: 150, discretion: 0.95 },
      { id: "acier", nom: "Fil d'acier", e: "⛓️", prix: 6000, solidite: 1, longueur: 140, discretion: 0.85 },
      { id: "legende", nom: "Fil légendaire", e: "✨", prix: 13000, solidite: 1.3, longueur: 170, discretion: 1.1 }
    ];
    // famille "leurre" : marche avec tous les poissons qui aiment les leurres ; preferes = ses poissons favoris (bonus)
    const APPATS = [
      { id: "pain", nom: "Mie de pain", e: "🍞", prix: 0, lot: 0 },
      { id: "ver", nom: "Vers de terre", e: "🪱", prix: 30, lot: 10 },
      { id: "asticot", nom: "Asticots", e: "🐛", prix: 40, lot: 10 },
      { id: "mais", nom: "Maïs doux", e: "🌽", prix: 40, lot: 10 },
      { id: "sardine", nom: "Sardines", e: "🐟", prix: 120, lot: 8 },
      { id: "crevette", nom: "Crevettes", e: "🦐", prix: 150, lot: 8 },
      { id: "mouche", nom: "Mouche artificielle", e: "🪰", prix: 100, lot: 5, famille: "leurre", detail: "truites, ombres, chevesnes",
        preferes: ["truite", "ombre", "ombrearctique", "chevesne", "vairon", "ablette", "hotu", "truitelac"] },
      { id: "cuiller", nom: "Cuiller tournante", e: "🥄", prix: 120, lot: 5, famille: "leurre", detail: "perches, truites, brochets",
        preferes: ["perche", "truite", "aspe", "brochet", "truitemer", "omble", "truitegrise", "perchedesglaces"] },
      { id: "leurresouple", nom: "Leurre souple", e: "🪱", prix: 140, lot: 5, famille: "leurre", detail: "sandres, black-bass, bars",
        preferes: ["sandre", "blackbass", "bar", "lieu", "maquereau", "lotte", "perche"] },
      { id: "popper", nom: "Popper de surface", e: "🎈", prix: 180, lot: 4, famille: "leurre", detail: "chasseurs de surface",
        preferes: ["blackbass", "bar", "coryphene", "aspe", "bonite", "chevesne"] },
      { id: "poissonnageur", nom: "Poisson nageur", e: "🐠", prix: 220, lot: 4, famille: "leurre", detail: "les gros carnassiers",
        preferes: ["brochet", "brochetgivre", "brochetgeant", "sandre", "silure", "thon", "espadon", "marlin", "taimen", "saumon"] },
      { id: "leurredore", nom: "Leurre doré", e: "✨", prix: 1500, lot: 2, famille: "leurre", detail: "attire les légendaires ×2,5",
        preferes: [], legendaire: 2.5 }
    ];
    // Les hameçons : fen = temps pour ferrer · mou = tolérance de la ligne molle (s) · taille = attire les plus gros
    const HAMECONS = [
      { id: "clou", nom: "Clou tordu", e: "🔩", prix: 0, fen: 0.8, mou: 1.7, taille: 0 },
      { id: "petit", nom: "Petit hameçon", e: "🪝", prix: 50, fen: 1.15, mou: 2.2, taille: -0.15 },
      { id: "moyen", nom: "Hameçon moyen", e: "🪝", prix: 150, fen: 1, mou: 2.4, taille: 0.05 },
      { id: "gros", nom: "Gros hameçon", e: "🪝", prix: 500, fen: 0.95, mou: 2.6, taille: 0.2 },
      { id: "triple", nom: "Hameçon triple", e: "⚓", prix: 1200, fen: 1.1, mou: 3.3, taille: 0.1 },
      { id: "mer", nom: "Hameçon de mer", e: "🪝", prix: 3000, fen: 1, mou: 2.9, taille: 0.35 },
      { id: "legende", nom: "Hameçon légendaire", e: "✨", prix: 12000, fen: 1.3, mou: 3.6, taille: 0.4 }
    ];
    // Les images (dessinées par Papajoue) ; en attendant le chargement, l'emoji sert de secours
    const IMG = (dossier, id) => "img/peche/" + dossier + "/" + id + ".webp";
    const imgPoisson = (f) => IMG(f.dechet ? "trouvailles" : "poissons", f.id);
    function icone(src, e, classe) {
      const s = M.el("span", "peche-ico " + (classe || ""));
      const im = M.el("img");
      im.src = src; im.alt = ""; im.draggable = false;
      im.onerror = () => { s.textContent = e; };
      s.append(im);
      return s;
    }
    const tousLesPoissons = () => ZONES.flatMap((z) => z.poissons).concat(SPECIAUX, DECHETS);

    // ===================== LA SAUVEGARDE =====================
    const CLE = "carte-peche";
    const DEFAUT = { pieces: 0, cannes: ["fil"], canne: "fil", appats: { pain: 0 }, appat: "pain", hamecons: ["clou"], hamecon: "clou", fils: ["nylon12"], fil: "nylon12", zones: ["marais"], zone: "marais", carnet: {}, gagne: 0, equipements: [] };
    function completer(d) {
      const x = Object.assign({}, DEFAUT, d);
      if (!x.hamecons) { x.hamecons = ["clou"]; x.hamecon = "clou"; }
      if (!x.fils) { x.fils = ["nylon12"]; x.fil = "nylon12"; }
      if (x.appats && x.appats.leurre) { x.appats.cuiller = (x.appats.cuiller || 0) + x.appats.leurre; delete x.appats.leurre; } // l'ancien leurre devient une cuiller
      if (x.appat === "leurre") x.appat = x.appats.cuiller ? "cuiller" : "pain";
      return x;
    }
    let save = completer((() => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } })());
    const session = window.CarteSession;
    // on n'écrit en ligne qu'après avoir lu la sauvegarde en ligne (sinon on risquerait de l'écraser)
    let enLigneOk = false;
    function sauver() {
      save.maj = Date.now();
      try { localStorage.setItem(CLE, JSON.stringify(save)); } catch (e) { /* tant pis */ }
      if (enLigneOk && session && session.sb && session.utilisateur()) {
        clearTimeout(sauver.minuteur);
        sauver.minuteur = setTimeout(() => {
          session.sb.from("carte_peche").upsert({ user_id: session.utilisateur().id, donnees: save, maj: new Date().toISOString() })
            .then(({ error }) => { if (error) console.warn("sauvegarde pêche", error); });
        }, 800);
      }
    }
    async function chargerEnLigne() {
      if (!session || !session.sb || !session.utilisateur()) return;
      const { data, error } = await session.sb.from("carte_peche").select("donnees").eq("user_id", session.utilisateur().id).maybeSingle();
      if (error) return; // pas de réseau : on n'écrit rien en ligne
      enLigneOk = true;
      // on garde la sauvegarde la plus avancée (celle qui a gagné le plus)
      if (data && data.donnees && (data.donnees.gagne || 0) >= (save.gagne || 0)) {
        save = completer(data.donnees);
        try { localStorage.setItem(CLE, JSON.stringify(save)); } catch (e) {}
        if (!enJournee) afficherPort();
      } else if ((save.gagne || 0) > 0) sauver();
    }

    // ===================== L'INTERFACE =====================
    const boite = M.el("div", "jeu-dom peche");
    const port = M.el("div", "peche-port");
    const scene = M.el("div", "peche-scene");
    boite.append(port, scene);
    zone.appendChild(boite);
    let enJournee = false;
    const $z = () => ZONES.find((z) => z.id === save.zone);
    const $c = () => CANNES.find((c) => c.id === save.canne);
    const $a = () => APPATS.find((a) => a.id === save.appat) || APPATS[0];
    const $h = () => HAMECONS.find((h) => h.id === save.hamecon) || HAMECONS[0];
    const $f = () => FILS.find((f) => f.id === save.fil) || FILS[0];
    const solidite = () => $c().tension + $f().solidite;
    const fmtKg = (kg) => (kg < 1 ? Math.round(kg * 1000) + " g" : String(Math.round(kg * 10) / 10).replace(".", ",") + " kg");

    // 💸 payer en papamoula (1 pièce = 50 papamoula ; les exclusifs n'existent qu'en papamoula)
    const TAUX_PM = 50;
    const prixPM = (x) => x.pm || x.prix * TAUX_PM;
    function boutonPM(rayon, x, succes) {
      if (!window.Papamoula || !Papamoula.connecte()) return x.exclusif ? M.el("small", "peche-detail", "Connecte-toi avec Twitch pour l'acheter") : M.el("span");
      const libelle = Papamoula.format(prixPM(x));
      const b = M.el("button", "bouton-pm peche-pm", libelle); b.type = "button";
      b.onclick = async (e) => {
        e.stopPropagation();
        if (b.dataset.sur !== "1") { b.dataset.sur = "1"; b.textContent = "Confirmer ?"; setTimeout(() => { b.dataset.sur = ""; b.textContent = libelle; }, 3000); return; }
        b.disabled = true; b.textContent = "…";
        const r = await Papamoula.acheter(rayon, x.id);
        if (!r.ok) { M.son("aie"); toastTxt = Papamoula.messageErreur(r); afficherPort(); return; }
        succes(); M.son("bonus"); toastTxt = x.nom + " payé en papamoula 💸 (il t'en reste " + Papamoula.format(r.solde) + ")"; sauver(); afficherPort();
        if (M.feter && x.exclusif) M.feter({ grand: prixPM(x) >= 500000 });
      };
      return b;
    }
    // ce qui a été acheté en papamoula est noté en ligne : on le remet dans la sauvegarde (nouvel appareil, cache vidé…)
    async function fusionPM() {
      if (!window.Papamoula || !Papamoula.connecte()) return;
      const liste = await Papamoula.achats();
      let change = false;
      const ajoute = (cle, id) => { save[cle] = save[cle] || []; if (!save[cle].includes(id)) { save[cle].push(id); change = true; } };
      liste.forEach((a) => {
        const cle = { "peche-canne": "cannes", "peche-fil": "fils", "peche-hamecon": "hamecons", "peche-equipement": "equipements", "peche-bouchon": "bouchons", "peche-zone": "zones", "peche-ligne": "lignes" }[a.rayon];
        if (cle) ajoute(cle, a.article);
      });
      if (change) { sauver(); if (!enJournee) afficherPort(); }
    }
    function bouton(txt, classe, action, desactive) {
      const b = M.el("button", classe || "bouton-secondaire", txt);
      b.type = "button";
      b.disabled = !!desactive;
      b.onclick = (e) => { e.stopPropagation(); M.son("clic"); action(); };
      return b;
    }
    let onglet = "zones", dernierePose = null, toastTxt = null;
    // Les 4 emplacements de la sacoche (comme casque / armure / bottes dans un jeu de rôle)
    const EMPLACEMENTS = [
      { type: "canne", nom: "Canne", liste: CANNES, dossier: "cannes", possede: (id) => save.cannes.includes(id), choisi: () => save.canne, equiper: (id) => (save.canne = id) },
      { type: "fil", nom: "Fil", liste: FILS, dossier: "fils", possede: (id) => save.fils.includes(id), choisi: () => save.fil, equiper: (id) => (save.fil = id) },
      { type: "hamecon", nom: "Hameçon", liste: HAMECONS, dossier: "hamecons", possede: (id) => save.hamecons.includes(id), choisi: () => save.hamecon, equiper: (id) => (save.hamecon = id) },
      { type: "appat", nom: "Appât", liste: APPATS, dossier: "appats", possede: (id) => id === "pain" || (save.appats[id] || 0) > 0, choisi: () => save.appat, equiper: (id) => (save.appat = id) }
    ];
    function detailObjet(type, x) {
      if (type === "canne") return "solidité ×" + x.tension + " · moulinet ×" + x.moulinet;
      if (type === "fil") return "solidité +" + x.solidite + " · " + x.longueur + " m" + (x.discretion > 1.05 ? " · discret" : x.discretion < 0.95 ? " · se voit" : "");
      if (type === "hamecon") {
        const e = [];
        if (x.fen !== 1) e.push(x.fen > 1 ? "ferrage facile" : "ferrage difficile");
        if (x.mou >= 3) e.push("se décroche moins");
        if (x.taille > 0.15) e.push("attire les gros");
        if (x.taille < 0) e.push("pour les petits");
        return e.join(" · ") || "basique";
      }
      return (x.detail ? x.detail + " · " : "") + "stock : " + (x.id === "pain" ? "∞" : (save.appats[x.id] || 0));
    }
    function equiper(E, x) {
      E.equiper(x.id);
      dernierePose = E.type;
      M.son("piece");
      sauver();
      afficherPort();
    }
    // Glisser-déposer (souris ou doigt). Un simple toucher équipe aussi l'objet.
    function rendreGlissable(el, E, x) {
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const depart = { x: e.clientX, y: e.clientY };
        let fantome = null, bouge = false;
        const cibles = port.querySelectorAll(".sac-slot");
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        const bouger = (ev) => {
          if (!bouge && Math.hypot(ev.clientX - depart.x, ev.clientY - depart.y) > 6) {
            bouge = true;
            fantome = el.cloneNode(true);
            fantome.classList.add("sac-fantome");
            (document.fullscreenElement || document.body).append(fantome);
            cibles.forEach((c) => c.classList.toggle("sac-cible", c.dataset.type === E.type));
            M.son("clic");
          }
          if (fantome) {
            fantome.style.left = ev.clientX + "px";
            fantome.style.top = ev.clientY + "px";
            const sous = document.elementFromPoint(ev.clientX, ev.clientY);
            cibles.forEach((c) => c.classList.toggle("sac-survol", !!sous && c.contains(sous)));
          }
        };
        const lacher = (ev) => {
          el.removeEventListener("pointermove", bouger);
          el.removeEventListener("pointerup", lacher);
          el.removeEventListener("pointercancel", lacher);
          cibles.forEach((c) => c.classList.remove("sac-cible", "sac-survol"));
          if (fantome) fantome.remove();
          if (!bouge) { equiper(E, x); return; }
          const sous = document.elementFromPoint(ev.clientX, ev.clientY);
          const slot = sous && sous.closest(".sac-slot");
          if (slot && slot.dataset.type === E.type) equiper(E, x);
          else if (slot) {
            M.son("aie");
            slot.classList.add("sac-refus");
            setTimeout(() => slot.classList.remove("sac-refus"), 450);
          }
        };
        el.addEventListener("pointermove", bouger);
        el.addEventListener("pointerup", lacher);
        el.addEventListener("pointercancel", lacher);
      });
    }
    function afficherSacoche(contenu) {
      contenu.append(M.el("div", "peche-detail sac-aide", "Glisse ton matériel sur les emplacements autour de Papajoue (ou touche-le pour l'équiper)."));
      const avatar = M.el("div", "sac-avatar");
      const perso = M.el("img", "sac-perso");
      perso.src = "img/emotes/yo.png";
      perso.alt = "";
      perso.draggable = false;
      avatar.append(perso);
      EMPLACEMENTS.forEach((E) => {
        const x = E.liste.find((o) => o.id === E.choisi()) || E.liste[0];
        const slot = M.el("div", "sac-slot sac-slot-" + E.type + (dernierePose === E.type ? " sac-pose" : ""));
        slot.dataset.type = E.type;
        slot.title = x.nom;
        slot.append(M.el("small", "sac-slot-nom", E.nom), icone(IMG(E.dossier, x.id), x.e), M.el("small", "sac-slot-objet", x.nom));
        avatar.append(slot);
      });
      dernierePose = null;
      contenu.append(avatar, M.el("div", "sac-titre", "🎒 Ma sacoche"));
      const sac = M.el("div", "sac-objets");
      EMPLACEMENTS.forEach((E) => E.liste.filter((x) => E.possede(x.id)).forEach((x) => {
        const o = M.el("div", "sac-objet sac-type-" + E.type + (E.choisi() === x.id ? " equipe" : ""));
        o.title = x.nom + " — " + detailObjet(E.type, x);
        o.append(icone(IMG(E.dossier, x.id), x.e));
        if (E.type === "appat") o.append(M.el("span", "sac-stock", x.id === "pain" ? "∞" : String(save.appats[x.id])));
        rendreGlissable(o, E, x);
        sac.append(o);
      }));
      contenu.append(sac);
    }
    function afficherBoutique(contenu) {
      contenu.append(M.el("div", "peche-carnet-zone", "🎒 Équipement : de nouvelles sorties"));
      EQUIPEMENTS.forEach((x) => {
        const ligne = M.el("div", "peche-ligne");
        ligne.append(M.el("span", "peche-ico", x.e), M.el("span", "peche-nom", x.nom), M.el("small", "peche-detail", x.detail));
        if ((save.equipements || []).includes(x.id)) ligne.append(bouton("✔ Acheté", "bouton-secondaire", () => {}, true));
        else ligne.append(bouton(x.prix + " 🪙", "bouton-principal", () => {
          save.pieces -= x.prix; (save.equipements = save.equipements || []).push(x.id);
          toastTxt = x.nom + " acheté ! Une nouvelle sortie t'attend en bas du port 🎉"; M.son("bonus"); sauver(); afficherPort();
        }, save.pieces < x.prix), boutonPM("peche-equipement", x, () => { (save.equipements = save.equipements || []).push(x.id); }));
        contenu.append(ligne);
      });
      contenu.append(M.el("div", "peche-carnet-zone", "🎈 Bouchons : pour pêcher avec style"));
      BOUCHONS.forEach((x) => {
        const ligne = M.el("div", "peche-ligne");
        ligne.append(icone("img/peche/bouchons/" + x.id + ".webp", "🎈"), M.el("span", "peche-nom", x.nom), M.el("small", "peche-detail", x.exclusif ? "✨ Exclusif papamoula · aucun effet sur les poissons" : x.prix ? "Change l'allure de ton bouchon (aucun effet sur les poissons)" : "Le bouchon de tous les débuts"));
        const possede = (!x.prix && !x.exclusif) || (save.bouchons || []).includes(x.id), actuel = (save.bouchon || "classique") === x.id;
        if (actuel) ligne.append(bouton("✔ Sur ta ligne", "bouton-secondaire", () => {}, true));
        else if (possede) ligne.append(bouton("Le mettre", "bouton-secondaire", () => { save.bouchon = x.id; M.son("clic"); sauver(); afficherPort(); }));
        else {
          if (!x.exclusif) ligne.append(bouton(x.prix + " 🪙", "bouton-principal", () => {
            save.pieces -= x.prix; (save.bouchons = save.bouchons || []).push(x.id); save.bouchon = x.id;
            toastTxt = x.nom + " accroché à ta ligne 🎈"; M.son("bonus"); sauver(); afficherPort();
          }, save.pieces < x.prix));
          ligne.append(boutonPM("peche-bouchon", x, () => { (save.bouchons = save.bouchons || []).push(x.id); save.bouchon = x.id; }));
        }
        if (x.exclusif) ligne.classList.add("peche-exclusif");
        contenu.append(ligne);
      });
      contenu.append(M.el("div", "peche-carnet-zone", "🧵 Couleurs de ligne (exclusif papamoula)"));
      LIGNES.forEach((x) => {
        const ligne = M.el("div", "peche-ligne peche-exclusif");
        const pastille = M.el("span", "peche-ico peche-pastille"); pastille.style.background = x.id === "arcenciel" ? "linear-gradient(90deg,#e40303,#ff8c00,#ffed00,#008026,#24408e,#732982)" : x.coul; if (x.lueur) pastille.style.boxShadow = "0 0 8px " + x.coul;
        ligne.append(pastille, M.el("span", "peche-nom", x.nom), M.el("small", "peche-detail", "✨ Exclusif papamoula · la ligne reste or puis rouge quand elle va casser"));
        const possede = (save.lignes || []).includes(x.id), actuel = save.ligne === x.id;
        if (actuel) ligne.append(bouton("✔ Sur ta canne", "bouton-secondaire", () => { save.ligne = ""; M.son("clic"); sauver(); afficherPort(); }));
        else if (possede) ligne.append(bouton("La mettre", "bouton-secondaire", () => { save.ligne = x.id; M.son("clic"); sauver(); afficherPort(); }));
        else ligne.append(boutonPM("peche-ligne", x, () => { (save.lignes = save.lignes || []).push(x.id); save.ligne = x.id; }));
        contenu.append(ligne);
      });
      EMPLACEMENTS.forEach((E) => {
        contenu.append(M.el("div", "peche-carnet-zone", { canne: "🎣 Cannes", fil: "🧵 Fils et bobines", hamecon: "🪝 Hameçons", appat: "🪱 Appâts et leurres" }[E.type]));
        E.liste.forEach((x) => {
          if (E.type === "appat" && x.id === "pain") return;
          const ligne = M.el("div", "peche-ligne");
          ligne.append(icone(IMG(E.dossier, x.id), x.e), M.el("span", "peche-nom", x.nom), M.el("small", "peche-detail", detailObjet(E.type, x)));
          if (E.type === "appat") {
            ligne.append(bouton("+" + x.lot + " · " + x.prix + " 🪙", "bouton-principal", () => {
              save.pieces -= x.prix; save.appats[x.id] = (save.appats[x.id] || 0) + x.lot;
              toastTxt = x.nom + " rangé dans ta sacoche 🎒"; M.son("piece"); sauver(); afficherPort();
            }, save.pieces < x.prix));
          } else if (E.possede(x.id)) {
            ligne.append(bouton("✔ Dans ta sacoche", "bouton-secondaire", () => {}, true));
          } else {
            const cle = E.type === "canne" ? "cannes" : E.type === "fil" ? "fils" : "hamecons";
            if (!x.exclusif) ligne.append(bouton(x.prix + " 🪙", "bouton-principal", () => {
              save.pieces -= x.prix; save[cle].push(x.id);
              toastTxt = x.nom + " rangé dans ta sacoche 🎒 (va l'équiper !)"; M.son("bonus"); sauver(); afficherPort();
            }, save.pieces < x.prix));
            if (x.prix || x.exclusif) ligne.append(boutonPM("peche-" + E.type, x, () => { if (!save[cle].includes(x.id)) save[cle].push(x.id); }));
          }
          if (x.exclusif) ligne.classList.add("peche-exclusif");
          contenu.append(ligne);
        });
      });
    }
    // 🎒 la sacoche ouverte depuis la pause, en pleine journée de pêche
    let sacPause = null;
    p.menuPause = () => enJournee ? [
      { texte: "🎒 Ma sacoche", fn: (ecran) => {
        if (sacPause) return;
        sacPause = M.el("div", "peche-contenu sac-contenu peche-sac-pause");
        ecran.classList.add("ecran-pause-sac");
        ecran.append(sacPause); afficherSacoche(sacPause);
      } },
      { texte: "⚓ Rentrer au port", fn: (ecran, fermer) => { sacPause = null; fermer(); finJournee(); } }
    ] : [];
    p.surReprise = () => { sacPause = null; };
    function afficherPort() {
      // si la sacoche est ouverte pendant la pause, on la redessine sans quitter la journée
      if (sacPause) { sacPause.innerHTML = ""; afficherSacoche(sacPause); sauver(); return; }
      scene.hidden = true;
      port.hidden = false;
      port.innerHTML = "";
      const tete = M.el("div", "peche-tete");
      tete.append(M.el("strong", null, "⚓ Le port de Papapêche"), M.el("span", "peche-pieces", "🪙 " + save.pieces));
      // le solde de papamoula (lu chez StreamElements, via Supabase)
      if (window.Papamoula && Papamoula.connecte()) {
        const pm = M.el("span", "peche-pieces bouton-pm-solde", Papamoula.dernierSolde === null ? "…" : Papamoula.format(Papamoula.dernierSolde));
        tete.append(pm);
        if (!afficherPort.lu) { afficherPort.lu = true; Papamoula.solde().then((n) => { pm.textContent = n === null ? "?" : Papamoula.format(n); if (n === null) pm.title = Papamoula.raison(); }); }
      }
      const onglets = M.el("div", "peche-onglets");
      [["zones", "🗺️ Zones"], ["sacoche", "🎒 Sacoche"], ["boutique", "🛒 Boutique"], ["carnet", "📖 Carnet"]].forEach(([id, txt]) => {
        onglets.append(bouton(txt, "peche-onglet" + (onglet === id ? " actif" : ""), () => { onglet = id; afficherPort(); }));
      });
      const contenu = M.el("div", "peche-contenu" + (onglet === "sacoche" ? " sac-contenu" : ""));
      if (toastTxt) { contenu.append(M.el("div", "peche-toast", toastTxt)); toastTxt = null; }
      if (onglet === "zones") ZONES.forEach((z) => {
        const a = save.zones.includes(z.id);
        const ligne = M.el("div", "peche-ligne" + (save.zone === z.id ? " choisi" : ""));
        ligne.append(icone(IMG("decors", z.id), z.e, "peche-ico-zone"), M.el("span", "peche-nom", z.nom));
        if (a) ligne.append(bouton(save.zone === z.id ? "✔ Choisie" : "Choisir", "bouton-secondaire", () => { save.zone = z.id; sauver(); afficherPort(); }, save.zone === z.id));
        else {
          // 🎁 récompense de l'explorateur : avoir attrapé assez d'espèces dans la zone d'avant
          const zi = ZONES.indexOf(z), avant = ZONES[zi - 1];
          const especes = avant ? avant.poissons.filter((f) => !f.dechet) : [], vus = especes.filter((f) => save.carnet[f.id]).length;
          const pct = especes.length ? vus / especes.length : 0;
          const prix = pct >= 0.85 ? 0 : pct >= 0.7 ? Math.round(z.prix / 2) : z.prix;
          const txt = prix === 0 ? "🎁 Offerte !" : "🔒 " + prix + " 🪙" + (prix < z.prix ? " (−50 %)" : "");
          ligne.append(bouton(txt, "bouton-principal", () => { save.pieces -= prix; save.zones.push(z.id); save.zone = z.id; M.son("bonus"); sauver(); afficherPort(); }, save.pieces < prix));
          if (prix) ligne.append(boutonPM("peche-zone", z, () => { if (!save.zones.includes(z.id)) save.zones.push(z.id); save.zone = z.id; }));
          if (avant) ligne.append(M.el("span", "peche-explo", "📖 " + vus + "/" + especes.length + " espèces de « " + avant.nom + " » · 70 % = −50 % · 85 % = offerte"));
        }
        contenu.append(ligne);
      });
      if (onglet === "sacoche") afficherSacoche(contenu);
      if (onglet === "boutique") afficherBoutique(contenu);
      if (onglet === "carnet") {
        const tous = tousLesPoissons();
        const vus = tous.filter((f) => save.carnet[f.id]).length;
        contenu.append(M.el("div", "peche-detail", vus + " / " + tous.length + " trouvés"));
        const grille = M.el("div", "peche-carnet");
        ZONES.forEach((z) => {
          grille.append(M.el("div", "peche-carnet-zone", z.e + " " + z.nom));
          z.poissons.forEach((f) => grille.append(fiche(f)));
        });
        grille.append(M.el("div", "peche-carnet-zone", "🌙 La nuit · 🌧️ Sous la pluie"));
        SPECIAUX.forEach((f) => grille.append(fiche(f)));
        grille.append(M.el("div", "peche-carnet-zone", "🗑️ Trouvailles"));
        DECHETS.forEach((f) => grille.append(fiche(f)));
        contenu.append(grille);
      }
      const z = $z();
      const resume = M.el("div", "peche-resume", z.e + " " + z.nom + " · " + $c().nom + " · " + $f().nom + " · " + $h().nom + " · " + $a().nom);
      port.append(tete, onglets, contenu, resume);
      const eq = save.equipements || [];
      if (!eq.length) port.append(bouton("⛵ Partir pêcher (3 min)", "bouton-principal peche-partir", () => demarrerJournee("jour")));
      else {
        const sorties = M.el("div", "peche-sorties");
        sorties.append(bouton("☀️ Pêcher de jour", "bouton-principal peche-partir", () => demarrerJournee("jour")));
        if (eq.includes("montre")) sorties.append(bouton("🌙 Pêcher de nuit", "bouton-principal peche-partir peche-nuit", () => demarrerJournee("nuit")));
        if (eq.includes("cire")) sorties.append(bouton("🌧️ Sous la pluie", "bouton-principal peche-partir peche-pluie", () => demarrerJournee("pluie")));
        port.append(sorties);
      }
    }
    function fiche(f) {
      const c = save.carnet[f.id];
      const d = M.el("div", "peche-fiche" + (c ? "" : " inconnu"));
      d.style.borderColor = RARETES[f.rarete].coul;
      const ico = icone(imgPoisson(f), f.e, c ? "" : "silhouette");
      d.append(ico, M.el("span", null, c ? f.nom : "???"), M.el("small", null, c ? "record " + fmtKg(c.record) + " · ×" + c.n : RARETES[f.rarete].nom));
      return d;
    }

    // ===================== LA JOURNÉE DE PÊCHE =====================
    const cv = M.canvas(scene, W, H), ctx = cv.ctx;
    let etat = "pret", temps = DUREE_JOURNEE, charge = 0, sensCharge = 1, distance = 0, minuteurEvt = 0, poisson = null;
    let fenetre = 0, plonge = 0, frisson = 0, combat = null, message = null, prises = [], appui = false, cote = 0, t = 0;
    let clavierG = false, clavierD = false;
    // 🐶 Darwin, dans la mare du jardin : il arrive, et si tu ne le caresses pas vite, il aboie et fait fuir le poisson
    let darwin = { phase: "absent", t: 8 };
    const DARWIN = { x: 132, y: 280 };

    function demarrerJournee(quand) {
      meteo = quand || "jour";
      enJournee = true;
      port.hidden = true;
      scene.hidden = false;
      temps = DUREE_JOURNEE;
      prises = [];
      etat = "pret";
      dire(meteo === "nuit" ? "🌙 Pêche de nuit : de drôles de poissons rôdent…" : meteo === "pluie" ? "🌧️ Il pleut : ça mord plus vite !" : "Choisis un spot, puis reste appuyé pour lancer !", 3);
    }
    // 🎯 Les spots où lancer : chacun a son petit avantage si on tombe pile dessus
    const EFFETS = {
      vite: { icone: "⚡", txt: "ça mord plus vite" },
      rare: { icone: "✨", txt: "plus de poissons rares" },
      gros: { icone: "💪", txt: "de plus gros poissons" }
    };
    const S = (type, nom, x, y, effet) => ({ type, nom, x, y, effet, icone: EFFETS[effet] ? EFFETS[effet].icone : "", d: 30 + (262 - y) / (262 - 118) * 75 });
    // chaque plan d'eau a ses propres coins (même place et même effet, mais pas le même décor)
    const SPOTS = {
      marais: [S("herbes", "Hautes herbes", 86, 236, "vite"), S("nenuphar", "Nénuphars", 372, 214, "rare"), S("souche", "Vieille souche", 150, 166, "gros"), S("large", "Au large", 318, 130, "rare")],
      etang: [S("ponton", "Le ponton", 86, 236, "vite"), S("nenuphar", "Nénuphars", 372, 214, "rare"), S("caillou", "Gros caillou", 150, 166, "gros"), S("large", "Au large", 318, 130, "rare")],
      jardin: [S("joncs", "Les joncs fleuris", 86, 236, "vite"), S("fontaine", "La petite fontaine", 372, 214, "rare"), S("canard", "Le colvert", 150, 166, "gros"), S("large", "Au milieu", 318, 130, "rare")],
      riviere: [S("gue", "Les pierres du gué", 86, 236, "vite"), S("tronc", "Tronc flottant", 372, 214, "rare"), S("rochermousse", "Rocher moussu", 150, 166, "gros"), S("large", "Au milieu du courant", 318, 130, "rare")],
      lac: [S("herbes", "Les roseaux", 86, 236, "vite"), S("barque", "Barque échouée", 372, 214, "rare"), S("rocher", "Rocher", 150, 166, "gros"), S("large", "Au large", 318, 130, "rare")],
      plage: [S("algues", "Algues", 92, 238, "vite"), S("rocher", "Rocher", 380, 196, "gros"), S("caisse", "Caisse à la dérive", 160, 156, "rare"), S("large", "Au large", 318, 128, "rare")],
      douce: [S("herbes", "Hautes herbes", 86, 236, "vite"), S("nenuphar", "Nénuphars", 372, 214, "rare"), S("caillou", "Gros caillou", 150, 166, "gros"), S("large", "Au large", 318, 130, "rare")],
      mer: [S("algues", "Algues", 92, 238, "vite"), S("rocher", "Rocher", 380, 196, "gros"), S("bouee", "Bouée", 160, 156, "rare"), S("large", "Au large", 318, 128, "rare")],
      egouts: [S("tuyau", "Tuyau", 104, 226, "vite"), S("caillou", "Tas de briques", 362, 190, "gros"), S("large", "Au fond", 240, 152, "rare")],
      grotte: [S("stalagmite", "Stalagmite", 120, 228, "gros"), S("lueur", "Eau qui brille", 350, 192, "rare"), S("large", "Au fond", 232, 158, "vite")],
      glace: [S("trou", "Le trou", 240, 212, null)]
    };
    const spotsZone = () => { const id = $z().id; return SPOTS[id] || SPOTS[id === "large" ? "mer" : "douce"]; };
    const choixSpot = {};
    const spotChoisi = () => { const l = spotsZone(); return l[Math.min(l.length - 1, choixSpot[$z().id] || 0)]; };
    function choisirSpot(sp) {
      choixSpot[$z().id] = spotsZone().indexOf(sp);
      M.son("clic");
      dire(sp.icone + " " + sp.nom + (sp.effet ? " : " + EFFETS[sp.effet].txt : ""), 1.8, C.or);
    }
    let spotPile = null; // le spot visé, si le lancer est tombé pile dessus
    function dire(txt, duree, coul) { message = { txt, t: duree || 2, coul: coul || C.blanc }; }

    function tirerPoisson() {
      const z = $z(), a = $a();
      const speciaux = SPECIAUX.filter((f) => f.meteo === meteo && (!f.zones.length || f.zones.includes(z.id)));
      const candidats = z.poissons.concat(speciaux, DECHETS.filter((d) => !d.zones.length || d.zones.includes(z.id))).map((f) => {
        let w = RARETES[f.rarete].poids;
        if (f.meteo) w *= 1.4;                                                   // les poissons de nuit / de pluie se montrent volontiers
        if (meteo === "nuit" && NOCTURNES.includes(f.id)) w *= 2.5;              // les nocturnes sortent
        if (meteo === "nuit" && f.rarete !== "commun" && !f.dechet) w *= 1.5;    // la nuit, plus de rares
        if (!f.dechet) {
          if (a.preferes && a.preferes.includes(f.id)) w *= 4;               // son poisson favori
          else if (f.appats.includes(a.id)) w *= 3;                           // un appât qu'il aime
          else if (a.famille === "leurre" && f.appats.includes("leurre")) w *= 2; // un leurre, pour un carnassier
          else w *= 0.25;
          if (a.legendaire && f.rarete === "legendaire") w *= a.legendaire;
        } else w *= 0.3; // les trouvailles
        if (f.rarete !== "commun") w *= 0.6 + distance / 100; // lancer loin = plus de chances de rare
        if (f.rarete !== "commun" && !f.dechet && spotPile && spotPile.effet === "rare") w *= 1.5;
        return { f, w };
      });
      let r = Math.random() * candidats.reduce((s, c) => s + c.w, 0);
      for (const c of candidats) { if ((r -= c.w) < 0) return c.f; }
      return candidats[0].f;
    }
    function nouvelleAttente(longue) {
      etat = "attente";
      const appatBon = $a().id !== "pain" ? 0.75 : 1;
      minuteurEvt = M.hasard(1.6, 4.5) * appatBon * (longue ? 1.6 : 1) / $f().discretion * (spotPile && spotPile.effet === "vite" ? 0.6 : 1) * (meteo === "pluie" ? 0.7 : 1);
    }
    function commencerCombat() {
      const f = poisson;
      M.image(imgPoisson(f)); // on précharge son image pour la fin du combat
      let k = Math.pow(Math.random(), Math.max(0.9, 2.2 - $h().taille * 2.5)); // surtout des petits, parfois un monstre (gros hameçon = plus gros)
      if (spotPile && spotPile.effet === "gros") k = Math.pow(k, 0.6); // près du caillou, ils sont plus gros
      if (meteo === "pluie") k = Math.pow(k, 0.8);                      // sous la pluie aussi
      const poids = f.poids[0] + (f.poids[1] - f.poids[0]) * k;
      const force = f.force * (0.65 + 0.5 * k);
      combat = { f, poids, force, tension: 0.35, endurance: 1, dir: Math.random() < 0.5 ? -1 : 1, changeDir: 1, rush: 0, saut: 0, casse: 0, mou: 0, x: 0 };
      etat = "combat";
      M.son("saut");
      // une botte ou un téléphone ne nage pas : c'est juste un peu lourd
      if (f.dechet) { combat.dir = 0; combat.force = 0.05; combat.tension = 0.3; dire("Hmm… c'est lourd, mais ça ne bouge pas. Remonte-le !", 2, C.clair); }
      else dire("Ça mord ! Tire du côté opposé au poisson", 2, C.or);
    }
    function finCombat(gagne, raison) {
      const c = combat;
      combat = null;
      if (gagne) {
        const valeur = Math.max(1, Math.round(c.poids * c.f.prixKg));
        prises.push({ f: c.f, poids: c.poids, valeur });
        const n = save.carnet[c.f.id] || { n: 0, record: 0 };
        const nouveau = !save.carnet[c.f.id];
        const ancienRecord = n.record;
        // 🏆 la taille du spécimen : où se place ce poids entre le plus petit et le plus gros possible pour l'espèce
        const ratio = (c.poids - c.f.poids[0]) / Math.max(0.0001, c.f.poids[1] - c.f.poids[0]);
        n.n++;
        n.record = Math.max(n.record, c.poids);
        save.carnet[c.f.id] = n;
        save.pieces += valeur;
        save.gagne = (save.gagne || 0) + valeur;
        M.son(c.f.rarete === "commun" ? "piece" : "bonus");
        etat = "prise";
        afficherPrise = { f: c.f, poids: c.poids, valeur, nouveau, ratio, ancienRecord: nouveau ? 0 : ancienRecord, depuis: t };
        if (!c.f.dechet && ratio >= 0.9) M.son("record");
      } else {
        M.son("aie");
        dire(raison, 2.4, "#ff8a7a");
        etat = "pret";
      }
      // un appât consommé (sauf le pain, gratuit)
      if (save.appat !== "pain") {
        save.appats[save.appat] = Math.max(0, (save.appats[save.appat] || 0) - 1);
        if (!save.appats[save.appat]) { save.appat = "pain"; dire("Plus d'appât : retour à la mie de pain", 2.4, C.clair); }
      }
      sauver();
    }
    let afficherPrise = null;

    function finJournee() {
      enJournee = false;
      etat = "fini";
      const total = prises.reduce((s, x) => s + x.valeur, 0);
      const vrais = prises.filter((x) => !x.f.dechet);
      const record = vrais.reduce((m, x) => Math.max(m, x.poids), 0);
      port.hidden = false;
      scene.hidden = true;
      port.innerHTML = "";
      port.append(M.el("strong", "peche-titre-fin", "🌅 Fin de la journée !"));
      const liste = M.el("div", "peche-bilan");
      if (!prises.length) liste.append(M.el("div", null, "Bredouille… ça arrive aux meilleurs !"));
      prises.forEach((x) => liste.append(M.el("div", null, x.f.e + " " + x.f.nom + " · " + fmtKg(x.poids) + " · +" + x.valeur + " 🪙")));
      port.append(liste, M.el("div", "peche-resume", "Gagné aujourd'hui : " + total + " 🪙 · Plus grosse prise : " + fmtKg(record)));
      // le bouton ne marche qu'au bout d'1,5 s : sinon on le déclenchait sans le vouloir (en relâchant Espace, en cliquant encore)
      const debut = performance.now();
      const valider = bouton("Continuer ➜ valider ma journée", "bouton-principal peche-partir", () => { if (performance.now() - debut < 1500) return; p.terminer(Math.round(record * 100) / 100); });
      port.append(valider);
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
      sauver();
    }

    // ---------- Les commandes ----------
    function presser(x, y) {
      if (darwin.phase === "la" && x !== undefined && Math.hypot(x - DARWIN.x, y - DARWIN.y) < 42) {
        darwin = { phase: "calme", t: 1.2 };
        M.son("bonus");
        dire("Gentil chien ! 🐶 Darwin se recouche", 1.6, C.or);
        return;
      }
      if (etat === "prise") {
        // on ferme la fiche seulement en touchant la boîte (et pas dans la demi-seconde où elle apparaît,
        // pour ne pas la fermer par erreur en continuant de mouliner)
        if (!afficherPrise || t - afficherPrise.depuis < 0.6) return;
        if (x !== undefined && (x < 64 || x > 416 || y < 34 || y > 286)) return;
        afficherPrise = null; etat = "pret"; M.son("clic"); return;
      }
      if (etat === "pret" && x !== undefined) {
        const touche = spotsZone().find((sp) => Math.hypot(x - sp.x, (y - sp.y) * 1.6) < 40);
        if (touche) { choisirSpot(touche); return; }
      }
      appui = true;
      if (x !== undefined) cote = x < W / 2 ? -1 : 1;
      if (etat === "pret") { etat = "charge"; charge = 0; sensCharge = 1; }
      else if (etat === "attente") {
        if (frisson > 0) { dire("Trop tôt ! Le poisson s'est méfié…", 1.8, "#ff8a7a"); M.son("aie"); frisson = 0; nouvelleAttente(true); }
        else { dire("Rien ne mord encore… patience !", 1.2, C.clair); }
      } else if (etat === "touche") commencerCombat();
      else if (etat === "combat" && combat) { // chaque clic donne un petit coup de moulinet en plus
        distance = Math.max(0, distance - 1.6 * $c().moulinet);
        combat.tension += 0.035 / solidite();
      }
    }
    function relacher() {
      appui = false;
      if (etat === "charge") {
        distance = 30 + charge * 75;
        const sp = spotChoisi();
        spotPile = sp.type === "trou" || Math.abs(distance - sp.d) <= 9 ? sp : null;
        if (spotPile && sp.effet) dire("🎯 Pile sur le spot ! " + EFFETS[sp.effet].txt, 1.8, C.or);
        etat = "lance";
        plonge = 0.5;
        M.son("battement");
        nouvelleAttente(false);
      }
    }
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); const pt = M.point(cv, e); presser(pt.x, pt.y); });
    p.on(cv.c, "pointermove", (e) => { if (appui) cote = M.point(cv, e).x < W / 2 ? -1 : 1; });
    p.on(window, "pointerup", () => { relacher(); if (!clavierG && !clavierD) cote = 0; });
    p.on(window, "keydown", (e) => {
      if (!enJournee) return;
      if (e.key === " " && !e.repeat) { e.preventDefault(); presser(); }
      if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && etat === "pret") { // au clavier : changer de spot
        e.preventDefault();
        const l = spotsZone(), k = l.indexOf(spotChoisi());
        choisirSpot(l[(k + (e.key === "ArrowLeft" ? l.length - 1 : 1)) % l.length]);
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "q") { e.preventDefault(); clavierG = true; cote = -1; }
      if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); clavierD = true; cote = 1; }
    });
    p.on(window, "keyup", (e) => {
      if (e.key === " ") relacher();
      if (e.key === "ArrowLeft" || e.key === "q") { clavierG = false; cote = clavierD ? 1 : 0; }
      if (e.key === "ArrowRight" || e.key === "d") { clavierD = false; cote = clavierG ? -1 : 0; }
    });

    // ---------- La boucle ----------
    p.boucle((dt) => {
      if (!enJournee) return;
      t += dt;
      if (etat !== "combat" && etat !== "prise") temps -= dt;
      if (temps <= 0 && etat !== "combat" && etat !== "prise") { finJournee(); return; }
      if (message) { message.t -= dt; if (message.t <= 0) message = null; }
      const z = $z(), canne = $c();

      // 🐶 Darwin (seulement dans la mare du jardin)
      if (z.effet === "darwin" && etat !== "prise") {
        darwin.t -= dt;
        if (darwin.phase === "absent" && darwin.t <= 0) { darwin = { phase: "la", t: 2 }; M.son("clic"); }
        else if (darwin.phase === "la" && darwin.t <= 0) {
          darwin = { phase: "ouaf", t: 1 };
          M.son("aie");
          if (etat === "attente" || etat === "touche") { dire("OUAF ! Darwin a fait fuir le poisson !", 2, "#ff8a7a"); nouvelleAttente(true); }
          else if (etat === "combat" && combat) { combat.rush = 0.9; dire("OUAF ! Le poisson panique !", 1.5, "#ff8a7a"); }
        } else if ((darwin.phase === "ouaf" || darwin.phase === "calme") && darwin.t <= 0) darwin = { phase: "absent", t: M.hasard(8, 15) };
      }
      if (etat === "charge") {
        // la jauge monte et redescend : il faut relâcher au bon moment
        charge += sensCharge * dt / 1.1;
        if (charge >= 1) { charge = 1; sensCharge = -1; }
        if (charge <= 0) { charge = 0; sensCharge = 1; }
      }
      if (etat === "lance") { plonge -= dt; if (plonge <= 0) etat = "attente"; }
      if (etat === "attente") {
        if (frisson > 0) frisson -= dt;
        minuteurEvt -= dt;
        if (minuteurEvt <= 0) {
          if (Math.random() < 0.42) { frisson = 0.45; M.son("clic"); minuteurEvt = M.hasard(0.8, 2.2); } // fausse touche
          else {
            poisson = tirerPoisson();
            fenetre = poisson.fen * (z.effet === "froid" ? 0.75 : 1) * ($a().id === "pain" ? 0.9 : 1.1) * $h().fen;
            etat = "touche";
            M.son("rebond");
          }
        }
      }
      if (etat === "touche") {
        fenetre -= dt;
        if (fenetre <= 0) { dire("Trop tard, il a filé avec le bout d'appât !", 1.8, C.clair); nouvelleAttente(false); }
      }
      if (etat === "combat" && combat) {
        const c = combat;
        const objet = c.f.dechet; // un objet : pas de fuite à gauche/droite, pas de rush ni de saut
        // le poisson change de côté
        if (!objet) {
          c.changeDir -= dt * (z.effet === "courant" ? 1.4 : 1);
          if (c.changeDir <= 0) { c.dir = -c.dir; c.changeDir = M.hasard(0.8, 2.6) * (1.25 - c.f.viv); }
        }
        c.x += (c.dir * 40 - c.x) * dt * 2;
        // rush soudain
        if (!objet && c.rush <= 0 && Math.random() < dt * (0.08 + c.f.viv * 0.25) * c.endurance) { c.rush = 0.9; dire("⚡ RUSH ! Relâche !", 0.9, C.or); }
        if (c.rush > 0) c.rush -= dt;
        // saut hors de l'eau (gros poissons vifs, mer)
        if (!objet && c.saut <= 0 && c.f.viv > 0.6 && c.poids > 1 && Math.random() < dt * 0.12) { c.saut = 0.8; dire("🐬 Il saute ! Ne tire pas !", 0.8, C.or); }
        if (c.saut > 0) c.saut -= dt;

        const bonCote = objet || cote === -c.dir, mauvaisCote = !objet && cote === c.dir;
        const traction = (objet ? 2.5 : (6 + c.force * 16) * (0.35 + 0.65 * c.endurance) * (c.rush > 0 ? 2.4 : 1)) * (z.effet === "courant" ? 1.2 : 1);
        if (appui) {
          const efficacite = bonCote ? 1 : mauvaisCote ? 0.3 : 0.6;
          distance += (traction * 0.45 - 15 * canne.moulinet * efficacite) * dt;
          let montee = (0.16 + c.force * 0.5) * (bonCote ? 1 : mauvaisCote ? 2 : 1.3);
          if (c.rush > 0) montee += 0.9;
          if (c.saut > 0) montee += 1.2;
          if (z.effet === "froid") montee *= 1.1;
          c.tension += montee / solidite() * dt;
        } else {
          distance += traction * dt;
          c.tension -= 0.5 * dt;
        }
        if (z.effet === "vagues" || z.effet === "houle") c.tension += Math.sin(t * (z.effet === "houle" ? 0.9 : 1.4)) * (z.effet === "houle" ? 0.12 : 0.07) * dt * 3;
        c.tension = Math.max(0, Math.min(1.08, c.tension));
        c.endurance = Math.max(0.15, c.endurance - (0.03 + c.tension * 0.1) / (0.6 + c.force) * dt);

        if (c.tension >= 1) c.casse += dt; else c.casse = Math.max(0, c.casse - dt * 2);
        if (objet) c.tension = Math.max(c.tension, 0.18); // le poids de l'objet garde la ligne un peu tendue
        if (c.tension < 0.06) c.mou += dt; else c.mou = 0;
        if (c.casse > 0.5) finCombat(false, "CRAC ! La ligne a cassé…");
        else if (c.mou > $h().mou) finCombat(false, "Ligne trop molle : il s'est décroché !");
        else if (distance > $f().longueur) finCombat(false, "Il a vidé ta bobine et s'est enfui !");
        else if (distance <= 0) finCombat(true);
      }
      dessiner(z);
    });

    // ---------- Le dessin ----------
    // 🎈 le bouchon, posé sur l'eau : « enfonce » = la part du bouchon sous l'eau (0,3 au repos, 0,76 quand ça tire)
    function dessinerBouchon(bx, by, kb, enfonce) {
      const id = save.bouchon || "classique", im = M.image("img/peche/bouchons/" + id + ".webp");
      const t = 46 * kb;
      // les bouchons ronds (canard, citrouille…) flottent plus haut que les bouchons à quille
      enfonce = Math.max(0.05, enfonce - (0.3 - ({ canard: 0.16, citrouille: 0.2, champignon: 0.1, etoile: 0.22, diamant: 0.25, arcenciel: 0.2, couronne: 0.22, coeur: 0.22, bulle: 0.15, lune: 0.2, fusee: 0.3 }[id] ?? 0.3)));
      if (!im.complete || !im.naturalWidth) {     // secours : le vieux bouchon rouge et blanc
        if (enfonce < 0.6) M.rond(ctx, bx, by, 6 * kb, "#e74c3c");
        M.rond(ctx, bx, by - 5 * kb, 4 * kb, C.blanc);
        return;
      }
      const haut = by - t * (1 - enfonce);             // le dessin occupe [haut, haut + t] ; la surface de l'eau est à by
      ctx.save();
      ctx.globalAlpha = 0.22;                            // la partie sous l'eau, à peine visible
      ctx.drawImage(im, bx - t / 2, haut, t, t);
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.rect(bx - t, haut - t, t * 2, by - haut + t); ctx.clip();
      ctx.drawImage(im, bx - t / 2, haut, t, t);
      ctx.restore();
      // le petit rond d'eau autour du bouchon
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(bx, by, 9 * kb, 2.5 * kb, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Vue en perspective : le pêcheur est au premier plan, en bas ; plus on lance loin, plus le bouchon monte vers l'horizon.
    const HORIZON = 104, Y_PRES = 262, Y_LOIN = 118, PECHEUR = { x: 240, y: 280 };
    const yDe = (d) => Y_PRES - (d - 30) / 75 * (Y_PRES - Y_LOIN);
    const echelle = (y) => 0.45 + (y - HORIZON) / (H - HORIZON) * 0.75;
    // Le bouchon reste toujours dans l'eau : quand on remonte la ligne, il revient tout droit
    // vers le bord de l'eau, juste devant le pêcheur (y = BORD_EAU), sans jamais passer de l'autre côté.
    const BORD_EAU = 258, ARRIVEE_X = 312; // le poisson arrive au bord de l'eau, à droite du pêcheur (côté canne)
    function positionBouchon() {
      const sp = spotChoisi(), y = Math.min(BORD_EAU, yDe(distance));
      const f = Math.max(0, Math.min(1.25, (BORD_EAU - y) / Math.max(1, BORD_EAU - sp.y)));
      let x = ARRIVEE_X + (sp.x - ARRIVEE_X) * f;
      if (combat) x += combat.x * echelle(y) * Math.min(1, f * 2);
      return { x: Math.max(18, Math.min(W - 18, x)), y };
    }
    const SPRITE_SPOT = { herbes: "roseaux", nenuphar: "nenuphar", caillou: "caillou", rocher: "rocher", algues: "algues", bouee: "bouee", tuyau: "tuyau", stalagmite: "stalagmite",
      souche: "souche", ponton: "ponton", joncs: "joncs", fontaine: "fontaine", canard: "canard", gue: "gue", tronc: "tronc", rochermousse: "rochermousse", barque: "barque", caisse: "caisse" };
    const TAILLE_SPOT = { herbes: 62, nenuphar: 76, caillou: 70, rocher: 92, algues: 58, bouee: 46, tuyau: 70, stalagmite: 60,
      souche: 66, ponton: 84, joncs: 60, fontaine: 70, canard: 50, gue: 80, tronc: 80, rochermousse: 82, barque: 92, caisse: 52 };
    function dessinerSpot(sp, actif) {
      const k = echelle(sp.y), x = sp.x, y = sp.y;
      ctx.save();
      const nomSprite = SPRITE_SPOT[sp.type], imSpot = nomSprite && M.image("img/peche/spots/" + nomSprite + ".webp");
      if (imSpot && imSpot.complete && imSpot.naturalWidth) {
        // le sprite est posé sur l'eau : son bas touche la surface au point du spot
        const l = TAILLE_SPOT[sp.type] * k * 1.25, h = l * imSpot.naturalHeight / imSpot.naturalWidth;
        const flotte = sp.type === "bouee" || sp.type === "canard" || sp.type === "caisse" || sp.type === "tronc" ? Math.sin(t * 2 + sp.x) * 2 : 0;
        ctx.drawImage(imSpot, x - l / 2, y - h * 0.82 + flotte, l, h);
      } else if (sp.type === "herbes") {
        ctx.strokeStyle = "#5f8a3a"; ctx.lineWidth = 2;
        for (let n = -3; n <= 3; n++) { ctx.beginPath(); ctx.moveTo(x + n * 7 * k, y + 6 * k); ctx.quadraticCurveTo(x + n * 9 * k, y - 18 * k, x + n * 11 * k + Math.sin(t * 2 + n) * 3, y - 34 * k); ctx.stroke(); }
        ctx.fillStyle = "#c9a24a"; [[-10, -34], [12, -30], [-2, -38]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.ellipse(x + dx * k, y + dy * k, 2.5 * k, 7 * k, 0.2, 0, Math.PI * 2); ctx.fill(); });
      } else if (sp.type === "nenuphar") {
        ctx.fillStyle = "#4f9a4a";
        ctx.beginPath(); ctx.ellipse(x, y, 26 * k, 10 * k, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(x, y); ctx.fill();
        ctx.fillStyle = "#3f7f3a";
        ctx.beginPath(); ctx.ellipse(x - 30 * k, y + 8 * k, 16 * k, 6 * k, 0, 0.4, Math.PI * 2 - 0.4); ctx.lineTo(x - 30 * k, y + 8 * k); ctx.fill();
        ctx.fillStyle = "#ffb3d1"; M.rond(ctx, x + 6 * k, y - 4 * k, 6 * k, "#ffb3d1"); M.rond(ctx, x + 6 * k, y - 4 * k, 2.5 * k, "#ffe68a");
      } else if (sp.type === "caillou" || sp.type === "rocher" || sp.type === "stalagmite") {
        const big = sp.type === "rocher" ? 1.4 : 1;
        ctx.fillStyle = sp.type === "stalagmite" ? "#3a3448" : "#7d8790";
        ctx.beginPath();
        if (sp.type === "stalagmite") { ctx.moveTo(x - 16 * k, y + 4 * k); ctx.lineTo(x - 3 * k, y - 46 * k); ctx.lineTo(x + 16 * k, y + 4 * k); }
        else ctx.ellipse(x, y - 4 * k, 26 * k * big, 14 * k * big, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath(); ctx.ellipse(x - 7 * k, y - 10 * k * big, 8 * k, 3 * k, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x, y, 30 * k * big, 6 * k, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (sp.type === "algues") {
        ctx.strokeStyle = "#2f8a5a"; ctx.lineWidth = 3;
        for (let n = -2; n <= 2; n++) { ctx.beginPath(); ctx.moveTo(x + n * 8 * k, y + 4 * k); ctx.quadraticCurveTo(x + n * 8 * k + Math.sin(t * 1.5 + n) * 8, y - 14 * k, x + n * 9 * k, y - 26 * k); ctx.stroke(); }
      } else if (sp.type === "bouee") {
        ctx.lineWidth = 6 * k;
        [["#e74c3c", 0], ["#ffffff", Math.PI / 2], ["#e74c3c", Math.PI], ["#ffffff", Math.PI * 1.5]].forEach(([c, a]) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(x, y - 4 * k + Math.sin(t * 2) * 2, 14 * k, 7 * k, 0, a, a + Math.PI / 2); ctx.stroke(); });
      } else if (sp.type === "tuyau") {
        ctx.fillStyle = "#6b6b6b"; ctx.fillRect(x - 22 * k, y - 26 * k, 44 * k, 16 * k);
        ctx.fillStyle = "#2a2a2a"; ctx.beginPath(); ctx.ellipse(x + 22 * k, y - 18 * k, 5 * k, 8 * k, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(150,190,120,0.6)"; ctx.fillRect(x + 20 * k, y - 12 * k, 5 * k, 14 * k);
      } else if (sp.type === "lueur") {
        for (let n = 0; n < 7; n++) M.rond(ctx, x + Math.cos(n * 2.1 + t) * 18 * k, y - 6 * k + Math.sin(n * 1.7 + t) * 8 * k, 2.4, "rgba(120,255,230," + (0.5 + 0.4 * Math.sin(t * 3 + n)) + ")");
      } else if (sp.type === "large") {
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x, y, 22 * k + Math.sin(t * 2) * 3, 6 * k, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // le spot choisi
      if (actif && (etat === "pret" || etat === "charge")) {
        ctx.strokeStyle = "rgba(255,217,102," + (0.6 + 0.3 * Math.sin(t * 5)) + ")"; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.ellipse(x, y, 34 * k, 12 * k, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      if (etat === "pret") {
        const txt = sp.icone + " " + sp.nom, ly = y + 18 * k + 6;
        ctx.font = "600 11px Quicksand, sans-serif";
        const l = ctx.measureText(txt).width + 12;
        ctx.fillStyle = "rgba(11,30,58,0.5)"; ctx.beginPath(); ctx.roundRect(x - l / 2, ly - 8, l, 16, 8); ctx.fill();
        M.texte(ctx, txt, x, ly, 11, actif ? C.or : "rgba(232,244,253,0.85)");
      }
      ctx.restore();
    }
    // un texte lisible sur tous les décors (petite bulle sombre derrière)
    function bulle(txt, y, taille, coul) {
      ctx.font = "600 " + taille + "px Quicksand, sans-serif";
      const l = ctx.measureText(txt).width + 18;
      ctx.fillStyle = "rgba(11,30,58,0.62)";
      ctx.beginPath(); ctx.roundRect(240 - l / 2, y - taille * 0.85, l, taille * 1.7, taille * 0.85); ctx.fill();
      M.texte(ctx, txt, 240, y, taille, coul);
    }
    function dessiner(z) {
      // 🖼️ Le décor dessiné (pixel art) s'il est chargé, sinon le décor « fait main » d'avant
      const imFond = M.image("img/peche/decors/" + z.id + ".webp");
      const avecFond = imFond.complete && imFond.naturalWidth > 0;
      if (avecFond) {
        ctx.drawImage(imFond, 0, 0, W, H);
        // de petits reflets qui bougent sur l'eau
        ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1.5;
        for (let k = 0; k < 7; k++) {
          const y = HORIZON + 30 + k * 20, x = ((t * (z.effet === "courant" ? 40 : 8) + k * 97) % (W + 120)) - 60, e = echelle(y);
          if (z.id !== "glace") { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 * e, y); ctx.stroke(); }
        }
      } else {
        const ciel = ctx.createLinearGradient(0, 0, 0, HORIZON);
        ciel.addColorStop(0, z.ciel[0]); ciel.addColorStop(1, z.ciel[1]);
        ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, HORIZON);
        const eau = ctx.createLinearGradient(0, HORIZON, 0, H);
        eau.addColorStop(0, z.eau[0]); eau.addColorStop(1, z.eau[1]);
        ctx.fillStyle = eau; ctx.fillRect(0, HORIZON, W, H - HORIZON);
        // reflets / courant / vagues (plus serrés vers l'horizon)
        ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 2;
        for (let k = 0; k < 9; k++) {
          const y = HORIZON + 8 + k * k * 2.2 + k * 4, dx = z.effet === "courant" ? (t * 60) % 80 : Math.sin(t + k) * 10, e = echelle(y);
          ctx.beginPath();
          for (let x = -80; x < W + 80; x += 80 * e) { ctx.moveTo(x + dx, y); ctx.quadraticCurveTo(x + dx + 20 * e, y - (z.effet ? 5 : 2) * e, x + dx + 40 * e, y); }
          ctx.stroke();
        }
        // la rive d'en face, à l'horizon
        if (z.id === "egouts") {
          ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1;
          for (let y = 8; y < HORIZON; y += 14) for (let x = (y / 14) % 2 ? 0 : 14; x < W; x += 28) ctx.strokeRect(x, y, 28, 14);
        } else if (z.id === "grotte") {
          ctx.fillStyle = "#1e1a28";
          for (let k = 0; k < 12; k++) { const x = k * 42 + 10; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 14, 18 + (k * 37) % 40); ctx.lineTo(x + 28, 0); ctx.fill(); }
        } else if (z.id !== "large" && z.id !== "plage" && z.id !== "glace") {
          ctx.fillStyle = "#2f4a2a";
          ctx.beginPath(); ctx.moveTo(0, HORIZON + 2);
          for (let x = 0; x <= W; x += 24) ctx.lineTo(x, HORIZON - 6 - ((x * 7) % 13));
          ctx.lineTo(W, HORIZON + 2); ctx.fill();
          if (z.id === "lac") { ctx.fillStyle = "#5a6f86"; ctx.beginPath(); ctx.moveTo(250, HORIZON - 4); ctx.lineTo(330, HORIZON - 56); ctx.lineTo(420, HORIZON - 4); ctx.fill(); ctx.fillStyle = "#e8f4fd"; ctx.beginPath(); ctx.moveTo(316, HORIZON - 44); ctx.lineTo(330, HORIZON - 56); ctx.lineTo(344, HORIZON - 44); ctx.fill(); }
        } else if (z.id === "plage") {
          ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fillRect(0, HORIZON, W, 2);
        }
        // 🧊 la glace : tout est gelé, sauf le trou
        if (z.id === "glace") {
          ctx.fillStyle = "#d3e8f7"; ctx.fillRect(0, HORIZON - 4, W, H);
          ctx.fillStyle = "#e8f4fd"; for (let k = 0; k < 6; k++) ctx.fillRect((k * 97) % W, HORIZON + 20 + k * 30, 60, 3);
          const sp = spotChoisi();
          ctx.fillStyle = z.eau[1]; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 70, 24, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
        }
      }
      // les spots (du plus loin au plus près)
      const sp = spotChoisi();
      spotsZone().slice().sort((a, b) => a.y - b.y).forEach((s) => { if (s.type !== "trou") dessinerSpot(s, s === sp); });

      // le bouchon / le poisson
      const bp = positionBouchon(), bx = bp.x, by = bp.y + Math.sin(t * 2) * 2, kb = echelle(by);
      const enLigne = ["attente", "touche", "combat", "lance"].includes(etat);

      if (!avecFond) {
        // la rive au premier plan (ou le pont du bateau)
        const rive = { plage: "#e9d3a1", egouts: "#5a5a5a", grotte: "#2a2433", glace: "#e8f4fd", large: "#7a5236" }[z.id] || "#3d5c33";
        ctx.fillStyle = rive;
        ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 282);
        if (z.id === "large") { ctx.lineTo(W, 282); } else for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 276 + Math.sin(x * 0.05) * 4);
        ctx.lineTo(W, H); ctx.fill();
        if (z.id === "large") { ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1; for (let x = 0; x < W; x += 34) { ctx.beginPath(); ctx.moveTo(x, 282); ctx.lineTo(x, H); ctx.stroke(); } ctx.fillStyle = "#e8f4fd"; ctx.fillRect(0, 278, W, 5); }
        

      }
      // le pêcheur (Papajoue !) au premier plan, et sa canne
      const px = PECHEUR.x, py = PECHEUR.y;
      // 🧑‍🎨 le pêcheur = l'avatar du joueur, vu de dos (sinon l'emote de Papajoue)
      if (window.Avatar) window.Avatar.dessiner(ctx, window.Avatar.charger(), { x: px, y: py + 50, taille: 2, vue: "dos", t });
      else if (!M.dessinerImage(ctx, M.image("img/emotes/stonks.png"), px, py + 8, 92)) M.emoji(ctx, "🧑", px, py, 60);
      const canne = $c(), imCanne = M.image(IMG("cannes", canne.id));
      const mains = { x: px + 19, y: py + 10 };
      const cible = enLigne ? { x: bx, y: by } : sp;
      const taillesCanne = { fil: 42, branche: 105, bambou: 114, fibre: 117, carbone: 120, mer: 126, legende: 132 };
      const lc = taillesCanne[canne.id] || 130;
      let bout;
      if (imCanne.complete && imCanne.naturalWidth) {
        const hc = lc * imCanne.naturalHeight / imCanne.naturalWidth;
        const bx0 = canne.id === "fil" ? lc * 0.5 : lc * 0.97, by0 = canne.id === "fil" ? -hc * 0.15 : -hc * 0.96;
        const a0 = Math.atan2(by0, bx0);
        const versCible = Math.atan2(cible.y - mains.y, cible.x - mains.x);
        let vise = -Math.PI / 2 + (versCible + Math.PI / 2) * 0.55; // la canne reste plutôt dressée
        if (combat) vise += (versCible - vise) * Math.min(1, combat.tension) * 0.35; // elle plie vers le poisson
        const rot = vise - a0;
        ctx.save(); ctx.translate(mains.x, mains.y); ctx.rotate(rot); ctx.drawImage(imCanne, 0, -hc, lc, hc); ctx.restore();
        bout = { x: mains.x + bx0 * Math.cos(rot) - by0 * Math.sin(rot), y: mains.y + bx0 * Math.sin(rot) + by0 * Math.cos(rot) };
      } else {
        bout = { x: mains.x + 30, y: mains.y - 100 };
        ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(mains.x, mains.y); ctx.lineTo(bout.x, bout.y); ctx.stroke();
      }

      if (enLigne) {
        const tension = combat ? Math.min(1, combat.tension) : 0.1;
        // la couleur de ligne achetée (papamoula) ; l'alerte de tension (or puis rouge) reste prioritaire
        const lg = LIGNES.find((l) => l.id === save.ligne);
        let coulLigne = "rgba(255,255,255,0.85)";
        if (lg && lg.id === "arcenciel") { const gr = ctx.createLinearGradient(bout.x, bout.y, bx, by); ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"].forEach((c, k) => gr.addColorStop(k / 5, c)); coulLigne = gr; }
        else if (lg) coulLigne = lg.coul;
        ctx.strokeStyle = tension > 0.85 ? "#ff6b6b" : tension > 0.6 ? C.or : coulLigne;
        if (lg && lg.lueur && tension <= 0.6) { ctx.shadowColor = lg.coul; ctx.shadowBlur = 8; }
        ctx.lineWidth = 1 + tension * 1.5 + (lg ? 0.5 : 0);
        ctx.beginPath(); ctx.moveTo(bout.x, bout.y);
        ctx.quadraticCurveTo((bout.x + bx) / 2, Math.max(bout.y, by) + (1 - tension) * 30, bx, by); ctx.stroke();
        ctx.shadowBlur = 0;
        if (etat === "combat" && combat) {
          // l'ombre du poisson sous l'eau (+ la flèche de sa fuite, sauf pour les objets)
          const fy = by + 16 * kb + Math.sin(t * 6) * 2 * (combat.f.dechet ? 0.2 : 1);
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.beginPath(); ctx.ellipse(bx, fy, (16 + combat.force * 14) * kb, (7 + combat.force * 4) * kb, 0, 0, Math.PI * 2); ctx.fill();
          if (combat.saut > 0) {
            const ys = by - 30 - Math.sin(combat.saut / 0.8 * Math.PI) * 30;
            if (!M.dessinerImage(ctx, M.image(imgPoisson(combat.f)), bx, ys, 60 * kb)) M.emoji(ctx, combat.f.e, bx, ys, 34 * kb);
          }
          if (!combat.f.dechet) M.texte(ctx, combat.dir < 0 ? "◀◀" : "▶▶", bx + combat.dir * 34 * kb, fy, 16, "#ff8a7a");
          // le poisson tire : le bouchon est enfoncé, on n'en voit plus que la pointe qui s'agite
          dessinerBouchon(bx + Math.sin(t * 30) * 1.5 * kb, by, kb, 0.76);
        } else if (etat !== "lance" || plonge < 0.25) {
          const enfonce = etat === "touche" ? 0.64 : frisson > 0 ? 0.3 + 0.1 * Math.sin(t * 40) : 0.3;
          dessinerBouchon(bx, by, kb, enfonce);
          if (etat === "touche") {
            ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(bx, by, (10 + (1 - fenetre / poisson.fen) * 22) * kb * 1.4, (10 + (1 - fenetre / poisson.fen) * 22) * kb * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
            M.texte(ctx, "FERRE !", bx, by - 24, 18, C.or);
          }
        }
      }
      // 🌑 L'obscurité (égouts, grotte) : on ne voit bien qu'autour du bouchon et de la lampe du pêcheur
      if (z.effet === "sombre") {
        const lx = enLigne ? bx : sp.x, ly = enLigne ? by : sp.y;
        const nuit = ctx.createRadialGradient(lx, ly, 18, lx, ly, 150);
        nuit.addColorStop(0, "rgba(0,0,10,0)");
        nuit.addColorStop(1, "rgba(0,0,10,0.85)");
        ctx.fillStyle = nuit;
        ctx.fillRect(0, 0, W, H);
        const lampe = ctx.createRadialGradient(px, py - 20, 5, px, py - 20, 110);
        lampe.addColorStop(0, "rgba(255,220,150,0.3)");
        lampe.addColorStop(1, "rgba(255,220,150,0)");
        ctx.fillStyle = lampe;
        ctx.fillRect(0, 0, W, H);
        if (z.lueur) for (let k = 0; k < 22; k++) {
          const x = (k * 113 + t * 8) % W, y = HORIZON + 20 + (k * 71) % (H - HORIZON - 60);
          M.rond(ctx, x, y + Math.sin(t * 2 + k) * 4, 1.8, "rgba(120,255,230," + (0.35 + 0.35 * Math.sin(t * 3 + k)) + ")");
        }
      }
      // 🐶 Darwin sur la rive, à côté du pêcheur
      if (z.effet === "darwin" && darwin.phase !== "absent") {
        const imD = M.image("img/darwin-assis.png");
        if (!M.dessinerImage(ctx, imD, DARWIN.x, DARWIN.y, 58)) M.emoji(ctx, "🐕", DARWIN.x, DARWIN.y, 36);
        if (darwin.phase === "la") { M.texte(ctx, "❗", DARWIN.x + 22, DARWIN.y - 34, 18, C.or); M.texte(ctx, "Caresse-le !", DARWIN.x, DARWIN.y - 44, 11, C.blanc); }
        if (darwin.phase === "ouaf") M.texte(ctx, "OUAF !", DARWIN.x + 30, DARWIN.y - 34, 18, "#ff8a7a");
        if (darwin.phase === "calme") M.texte(ctx, "💤", DARWIN.x + 22, DARWIN.y - 30, 16, C.blanc);
      }
      // 🌙 La nuit / 🌧️ la pluie
      if (meteo === "nuit" && z.effet !== "sombre") {
        ctx.fillStyle = "rgba(8,12,45,0.58)"; ctx.fillRect(0, 0, W, H);
        for (let k = 0; k < 40; k++) { // les étoiles
          const sx = (k * 97) % W, sy = (k * 53) % (HORIZON - 8);
          M.rond(ctx, sx, sy, k % 5 ? 0.9 : 1.5, "rgba(255,255,230," + (0.4 + 0.5 * Math.abs(Math.sin(t * 1.3 + k))) + ")");
        }
        M.rond(ctx, 400, 40, 16, "#fff6d0"); M.rond(ctx, 407, 36, 14, "rgba(8,12,45,0.9)"); // la lune
      }
      if (meteo === "pluie") {
        ctx.fillStyle = "rgba(55,65,85,0.38)"; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(200,220,255,0.45)"; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < 90; k++) {
          const rx = ((k * 61 + t * 60) % (W + 40)) - 20, ry = ((k * 37 + t * 420) % (H + 20)) - 20;
          ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 11);
        }
        ctx.stroke();
        ctx.strokeStyle = "rgba(220,235,255,0.35)";
        for (let k = 0; k < 8; k++) { // les ronds dans l'eau
          const ph = (t * 1.5 + k * 0.37) % 1, rx = (k * 131) % W, ry = HORIZON + 30 + (k * 47) % 130;
          ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(rx, ry, 3 + ph * 12, 1 + ph * 4, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // la nuit, le bouchon s'allume pour qu'on le voie
      if (meteo === "nuit" && enLigne && etat !== "combat") {
        const lum = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        lum.addColorStop(0, "rgba(255,240,150,0.9)"); lum.addColorStop(1, "rgba(255,240,150,0)");
        ctx.fillStyle = lum; ctx.fillRect(bx - 18, by - 18, 36, 36);
      }
      // HUD
      M.badge(ctx, "⏱ " + Math.max(0, Math.ceil(temps)) + " s" + (meteo === "nuit" ? " 🌙" : meteo === "pluie" ? " 🌧️" : ""), 10, 18);
      M.textePiece(ctx, save.pieces + " 🪙", W - 12, 18, 15, C.blanc, "right");
      const imAppat = M.image(IMG("appats", $a().id));
      M.texte(ctx, (save.appat === "pain" ? "∞" : String(save.appats[save.appat])), W - 12, 40, 12, C.clair, "right");
      if (!M.dessinerImage(ctx, imAppat, W - 44, 40, 22)) M.emoji(ctx, $a().e, W - 40, 40, 14);
      if (etat === "charge") {
        ctx.fillStyle = "rgba(11,30,58,0.7)"; ctx.fillRect(140, 84, 200, 14);
        const g = ctx.createLinearGradient(140, 0, 340, 0);
        g.addColorStop(0, C.clair); g.addColorStop(1, C.or);
        ctx.fillStyle = g; ctx.fillRect(140, 84, 200 * charge, 14);
        // le trait doré : la bonne puissance pour atteindre le spot
        const ideal = Math.max(0, Math.min(1, (sp.d - 30) / 75));
        ctx.fillStyle = "#ffffff"; ctx.fillRect(140 + 200 * ideal - 2, 80, 4, 22);
        bulle("Relâche sur le trait blanc pour viser " + sp.nom.toLowerCase(), 114, 11, C.blanc);
      }
      if (etat === "combat" && combat) {
        // la jauge de tension (zone rouge en haut)
        const x = W - 26, y0 = 70, h = 170, v = Math.min(1, combat.tension);
        ctx.fillStyle = "rgba(11,30,58,0.7)"; ctx.fillRect(x, y0, 14, h);
        ctx.fillStyle = "rgba(224,90,74,0.45)"; ctx.fillRect(x, y0, 14, h * 0.15);
        ctx.fillStyle = v > 0.85 ? "#ff6b6b" : v > 0.6 ? C.or : "#4FD1C5";
        ctx.fillRect(x, y0 + h * (1 - v), 14, h * v);
        M.texte(ctx, "TENSION", x + 7, y0 + h + 12, 9, C.blanc);
        // la distance qui reste
        ctx.fillStyle = "rgba(11,30,58,0.7)"; ctx.fillRect(140, 98, 200, 8);
        ctx.fillStyle = C.vif; ctx.fillRect(140, 98, 200 * Math.max(0, 1 - distance / $f().longueur), 8);
        if (combat.f.dechet) bulle("⬆ Remonte-le tranquillement", 84, 14, C.blanc);
        else {
          const ou = -combat.dir;
          bulle(ou < 0 ? "⬅ TIRE À GAUCHE" : "TIRE À DROITE ➡", 84, 14, cote === ou ? "#6bff9e" : C.blanc);
        }
      }
      if (etat === "pret") bulle("Touche un spot pour viser · reste appuyé ailleurs pour lancer", 92, 12, C.clair);
      if (message) {
        ctx.globalAlpha = Math.min(1, message.t * 2);
        bulle(message.txt, 62, 15, message.coul);
        ctx.globalAlpha = 1;
      }
      // 🐟 la prise : une grande fenêtre qui reste jusqu'au clic
      if (afficherPrise) {
        const a = afficherPrise, R = RARETES[a.f.rarete];
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(11,30,58,0.94)";
        ctx.beginPath(); ctx.roundRect(64, 34, 352, 252, 18); ctx.fill();
        ctx.strokeStyle = R.coul; ctx.lineWidth = 4; ctx.stroke();
        const halo = ctx.createRadialGradient(240, 122, 10, 240, 122, 90);
        halo.addColorStop(0, "rgba(255,255,255,0.18)"); halo.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = halo; ctx.fillRect(140, 40, 200, 170);
        const rebond = Math.sin(t * 3) * 3;
        if (!M.dessinerImage(ctx, M.image(imgPoisson(a.f)), 240, 112 + rebond, 130)) M.emoji(ctx, a.f.e, 240, 112 + rebond, 72);
        if (a.nouveau) M.texte(ctx, "✨ NOUVEAU dans le carnet !", 240, 50, 13, C.or);
        else if (!a.f.dechet && a.poids > a.ancienRecord) M.texte(ctx, "📈 Record perso battu ! (avant : " + fmtKg(a.ancienRecord) + ")", 240, 50, 13, "#6bff9e");
        // la taille du spécimen
        if (!a.f.dechet) {
          const tag = a.ratio >= 0.9 ? ["🏆 SPÉCIMEN MONSTRE !", C.or] : a.ratio >= 0.7 ? ["💪 Très beau spécimen", "#6bff9e"] : a.ratio <= 0.1 ? ["🐣 Un tout petit…", C.clair] : null;
          if (tag) { ctx.save(); ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 6); M.texte(ctx, tag[0], 240, 186 - 6, 15, tag[1]); ctx.restore(); }
        }
        M.texte(ctx, a.f.nom, 240, 208, 20, C.blanc);
        if (!a.f.dechet) M.texte(ctx, "(de " + fmtKg(a.f.poids[0]) + " à " + fmtKg(a.f.poids[1]) + " pour cette espèce)", 240, 252, 10, "rgba(232,244,253,0.7)");
        M.textePiece(ctx, R.nom + " · " + fmtKg(a.poids) + " · +" + a.valeur + " 🪙", 240, 236, 15, R.coul);
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
        M.texte(ctx, "Touche la fiche pour continuer", 240, 272, 12, C.clair);
        ctx.globalAlpha = 1;
      }
    }

    afficherPort();
    chargerEnLigne().then(fusionPM);
    return p.arreter;
  }
});

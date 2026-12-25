// 🧑‍🎨 L'ÉDITEUR « Mon avatar » : les choix gratuits + la boutique (pièces 🪙)
window.EditeurAvatar = function (zone) {
  const M = Moteur, A = Avatar;
  let cfg = A.charger(), vue = "face", onglet = "corps", rayon = "chapeau", achats = [], arrete = false, minuteur = null;
  const boite = M.el("div", "jeu-dom ava");
  zone.appendChild(boite);

  // --- l'aperçu animé ---
  const gauche = M.el("div", "ava-gauche");
  const cv = document.createElement("canvas");
  cv.width = 40 * 5; cv.height = 64 * 5;
  cv.className = "ava-apercu";
  const g = cv.getContext("2d");
  let t = 0, salutJusqua = 2, dernier = performance.now(), essayage = null;
  function anime(now) {
    if (arrete) return;
    t += Math.min(0.05, (now - dernier) / 1000); dernier = now;
    g.clearRect(0, 0, cv.width, cv.height);
    A.dessiner(g, essayage || cfg, { x: cv.width / 2, y: cv.height, taille: 5, t, vue, salut: t < salutJusqua && vue === "face" });
    requestAnimationFrame(anime);
  }
  requestAnimationFrame(anime);
  const tourner = M.el("button", "av-mini-bouton", "🔄 Voir de dos");
  tourner.type = "button";
  tourner.onclick = () => { vue = vue === "face" ? "dos" : "face"; tourner.textContent = vue === "face" ? "🔄 Voir de dos" : "🔄 Voir de face"; M.son("clic"); };
  const etat = M.el("div", "ava-etat", "");
  const bourse = M.el("div", "ava-bourse", "");
  gauche.append(cv, tourner, bourse, etat);

  // --- les réglages ---
  const droite = M.el("div", "ava-droite");
  const onglets = M.el("div", "ava-onglets");
  const contenu = M.el("div", "ava-contenu");
  droite.append(onglets, contenu);
  boite.append(gauche, droite);

  function changer(cle, val) {
    cfg[cle] = val;
    salutJusqua = t + 1.6; // il fait coucou quand on le change
    M.son("clic");
    clearTimeout(minuteur);
    etat.textContent = "…";
    minuteur = setTimeout(async () => { await A.enregistrer(cfg); etat.textContent = "✓ Enregistré"; }, 700);
    afficher();
  }
  function titre(txt) { contenu.append(M.el("div", "ava-titre", txt)); }
  function pastilles(cle, couleurs) {
    const l = M.el("div", "ava-pastilles");
    couleurs.forEach((c) => {
      const b = M.el("button", "ava-pastille" + (cfg[cle] === c ? " actif" : ""));
      b.type = "button"; b.style.background = c; b.title = c;
      b.onclick = () => changer(cle, c);
      l.append(b);
    });
    // et une couleur libre
    const libre = M.el("label", "ava-pastille ava-libre", "🎨");
    const inp = M.el("input"); inp.type = "color"; inp.value = cfg[cle];
    inp.oninput = () => changer(cle, inp.value);
    libre.append(inp);
    l.append(libre);
    contenu.append(l);
  }
  function choix(cle, liste) {
    const l = M.el("div", "ava-choix");
    liste.forEach((o) => {
      const b = M.el("button", "ava-option" + (cfg[cle] === o.id ? " actif" : ""), o.nom);
      b.type = "button";
      b.onclick = () => changer(cle, o.id);
      l.append(b);
    });
    contenu.append(l);
  }
  const possede = (id) => achats.includes(id);
  function equipement(type, aucun) {
    const objets = A.BOUTIQUE.filter((x) => x.type === type && possede(x.id));
    if (!objets.length) { contenu.append(M.el("div", "ava-vide", "Rien pour l'instant : va voir la boutique 🛍️")); return; }
    choix(type, [{ id: "", nom: aucun }].concat(objets.map((x) => ({ id: x.id, nom: x.nom }))));
  }

  function afficher() {
    onglets.innerHTML = "";
    [["corps", "🧍 Corps"], ["tete", "🙂 Tête"], ["tenue", "👕 Tenue"], ["boutique", "🛍️ Boutique"]].forEach(([id, nom]) => {
      const b = M.el("button", "ava-onglet" + (onglet === id ? " actif" : ""), nom);
      b.type = "button";
      b.onclick = () => { onglet = id; M.son("clic"); afficher(); };
      onglets.append(b);
    });
    contenu.innerHTML = "";
    if (onglet === "corps") {
      titre("Morphologie"); choix("morpho", A.MORPHOS);
      titre("Couleur de peau"); pastilles("peau", A.PEAUX);
    } else if (onglet === "tete") {
      titre("Coiffure"); choix("coiffure", A.COIFFURES);
      titre("Couleur des cheveux (et de la barbe)"); pastilles("cheveux", A.CHEVEUX_COUL);
      titre("Couleur des yeux"); pastilles("yeux", A.YEUX);
      titre("Sourire"); choix("bouche", A.BOUCHES);
      titre("Barbe"); choix("barbe", A.BARBES);
      titre("Lunettes"); choix("lunettes", A.LUNETTES);
    } else if (onglet === "tenue") {
      titre("Couleur du haut"); pastilles("haut", A.TENUES);
      titre("Couleur du bas"); pastilles("bas", A.PANTALONS);
      // ce qu'on a acheté, rayon par rayon (on ne montre que les rayons où on a quelque chose)
      A.RAYONS.forEach((R) => { if (A.BOUTIQUE.some((x) => x.type === R.type && possede(x.id))) { titre(R.nom); equipement(R.type, R.aucun); } });
      if (!A.BOUTIQUE.some((x) => possede(x.id))) contenu.append(M.el("div", "ava-vide", "Rien pour l'instant : va voir la boutique 🛍️"));
      if (cfg.complet) contenu.append(M.el("div", "ava-info", "🦸 Ta tenue complète remplace le haut et le bas."));
    } else {
      contenu.append(M.el("div", "ava-info", "Les pièces 🪙 se gagnent dans les jeux (Papa-doku, l'Aventure, Papapêche…). Bientôt : payer aussi en papamoula !"));
      // les rayons de la boutique
      const rayons = M.el("div", "ava-rayons");
      A.RAYONS.forEach((R) => {
        const n = A.BOUTIQUE.filter((x) => x.type === R.type).length, eu = A.BOUTIQUE.filter((x) => x.type === R.type && possede(x.id)).length;
        const b = M.el("button", "ava-rayon" + (rayon === R.type ? " actif" : ""), R.nom + " ");
        b.append(M.el("small", null, eu + "/" + n));
        b.type = "button";
        b.onclick = () => { rayon = R.type; M.son("clic"); afficher(); };
        rayons.append(b);
      });
      contenu.append(rayons);
      const grille = M.el("div", "ava-boutique");
      A.BOUTIQUE.filter((x) => x.type === rayon).sort((a, b) => a.prix - b.prix).forEach((x) => {
        const carte = M.el("div", "ava-article");
        const essai = Object.assign({}, cfg, { [x.type]: x.id });
        // l'icône dessinée (Gemini) ; si elle manque, on montre l'avatar qui porte l'article
        const icone = M.el("img", "ava-article-icone"); icone.alt = x.nom; icone.src = "img/avatar/boutique/" + x.id + ".webp";
        icone.onerror = () => icone.replaceWith(A.canevas(essai, { tete: x.type === "chapeau", taille: x.type === "chapeau" ? 3 : 2, classe: "ava-article-img" }));
        // survoler un article = l'essayer sur l'aperçu
        carte.onpointerenter = () => { essayage = essai; };
        carte.onpointerleave = () => { essayage = null; };
        carte.append(icone, M.el("strong", null, x.nom));
        const b = M.el("button", possede(x.id) ? "bouton-secondaire" : "bouton-principal");
        b.type = "button";
        if (possede(x.id)) {
          b.textContent = cfg[x.type] === x.id ? "✓ Porté" : "Porter";
          b.onclick = () => changer(x.type, cfg[x.type] === x.id ? "" : x.id);
        } else {
          b.textContent = x.prix + " 🪙";
          b.onclick = async () => {
            b.disabled = true;
            const r = window.Bourse ? await Bourse.acheter("avatar", x.id, x.prix) : false;
            if (!r) { M.son("aie"); etat.textContent = "Pas assez de pièces pour " + x.nom + " !"; b.disabled = false; return; }
            achats = (r.achats && r.achats.avatar) || achats.concat(x.id);
            M.son("bonus");
            majBourse(r.pieces);
            changer(x.type, x.id);
          };
        }
        carte.append(b);
        grille.append(carte);
      });
      contenu.append(grille);
    }
  }
  function majBourse(n) { bourse.textContent = "Tes pièces : " + n + " 🪙"; }

  (async () => {
    if (!A.existe()) { const enLigne = await A.recupererEnLigne(); if (enLigne) cfg = enLigne; else A.enregistrer(cfg); }
    if (window.Bourse) {
      const d = await Bourse.donnees();
      achats = (d.achats && d.achats.avatar) || [];
      majBourse(d.pieces || 0);
    }
    afficher();
  })();
  afficher();
  return () => { arrete = true; clearTimeout(minuteur); A.enregistrer(cfg); };
};

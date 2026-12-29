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
  const boursePM = M.el("div", "ava-bourse ava-bourse-pm", "");
  gauche.append(cv, tourner, bourse, boursePM, etat);
  let soldePM = null;

  // --- les réglages ---
  const droite = M.el("div", "ava-droite");
  const onglets = M.el("div", "ava-onglets");
  const contenu = M.el("div", "ava-contenu");
  droite.append(onglets, contenu);
  boite.append(gauche, droite);

  function changer(cle, val, sansRedessin) {
    cfg[cle] = val;
    salutJusqua = t + 1.6; // il fait coucou quand on le change
    if (!sansRedessin) M.son("clic");
    clearTimeout(minuteur);
    etat.textContent = "…";
    minuteur = setTimeout(async () => { await A.enregistrer(cfg); etat.textContent = "✓ Enregistré"; }, 700);
    if (!sansRedessin) afficher();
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
    // pendant qu'on glisse dans la palette : on change juste la couleur (sans tout redessiner, sinon la palette se ferme)
    inp.oninput = () => changer(cle, inp.value, true);
    inp.onchange = () => changer(cle, inp.value);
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
  // 🏆 la couronne des champions : offerte à ceux qui tiennent au moins SEUIL_TOP1 premières places en même temps
  const SEUIL_TOP1 = 5;
  let nbTop1 = null;
  try { nbTop1 = (JSON.parse(localStorage.getItem("carte-top1")) || {}).nb; } catch (e) {}
  const champion = () => nbTop1 != null && nbTop1 >= SEUIL_TOP1;
  async function compterTop1() {
    const S = window.CarteSession, u = S && S.utilisateur && S.utilisateur();
    if (!S || !S.sb || !u) return;
    try {
      const sb = S.sb, ed = window.CONFIG.edition;
      const { data } = await sb.from("carte_records").select("jeu, score").eq("edition", ed).eq("user_id", u.id);
      let n = 0;
      for (const r of data || []) {
        const jeu = (window.JEUX || []).find((j) => j.id === r.jeu); if (!jeu) continue;
        const q = sb.from("carte_records").select("user_id", { count: "exact", head: true }).eq("edition", ed).eq("jeu", r.jeu);
        const { count } = await (jeu.sens === "asc" ? q.lt("score", r.score) : q.gt("score", r.score));
        if (!count) n++;
      }
      nbTop1 = n; localStorage.setItem("carte-top1", JSON.stringify({ nb: n, quand: Date.now() }));
      if (!champion() && cfg.chapeau === "couronnechampion") changer("chapeau", "");
      afficher();
    } catch (e) { /* hors ligne */ }
  }
  setTimeout(compterTop1, 300);
  const possede = (id) => (id === "couronnechampion" ? champion() : achats.includes(id) || (window.Papamoula && Papamoula.possede("avatar", id)));
  function equipement(type, aucun) {
    const objets = A.BOUTIQUE.filter((x) => x.type === type && possede(x.id));
    if (!objets.length) { contenu.append(M.el("div", "ava-vide", "Rien pour l'instant : va voir la boutique 🛍️")); return; }
    choix(type, [{ id: "", nom: aucun }].concat(objets.map((x) => ({ id: x.id, nom: x.nom }))));
  }

  function afficher() {
    onglets.innerHTML = "";
    [["corps", "🧍 Corps"], ["tete", "🙂 Tête"], ["tenue", "👕 Tenue"], ["boutique", "🛍️ Boutique"], ["borne", "🕹️ Borne"]].forEach(([id, nom]) => {
      const b = M.el("button", "ava-onglet" + (onglet === id ? " actif" : ""), nom);
      b.type = "button";
      b.onclick = () => { onglet = id; M.son("clic"); afficher(); };
      onglets.append(b);
    });
    contenu.innerHTML = "";
    if (onglet === "corps") {
      titre("Morphologie"); choix("morpho", A.MORPHOS); titre("Silhouette"); choix("silhouette", A.SILHOUETTES);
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
    } else if (onglet === "borne") {
      // 🕹️ les skins de la borne d'arcade (papamoula)
      const SB = window.SkinsBorne;
      contenu.append(M.el("div", "ava-info", "Habille ta borne d'arcade ! Elle change dans tous les jeux, sur cet appareil. Les skins ✨ s'achètent en papamoula."));
      const liste = M.el("div", "skin-liste");
      SB.SKINS.forEach((sk) => {
        const carte = M.el("div", "skin-carte" + (sk.pm ? " ava-exclusif" : ""));
        const mini = M.el("div", "borne skin-mini" + (sk.id ? " skin-" + sk.id : ""));
        const fr = M.el("div", "borne-fronton", "PAP'ARCADE"); const ec = M.el("div", "borne-ecran"); mini.append(fr, ec);
        carte.append(mini, M.el("strong", null, sk.nom));
        const a = !sk.pm || (window.Papamoula && Papamoula.possede("borne", sk.id));
        const actions = M.el("div", "ava-prix");
        if (a) {
          const b = M.el("button", "bouton-secondaire", SB.actuel() === sk.id ? "✓ Ta borne" : "La choisir"); b.type = "button";
          b.onclick = () => { SB.choisir(sk.id); M.son("clic"); afficher(); };
          actions.append(b);
        } else if (window.Papamoula && Papamoula.connecte()) {
          const lib = Papamoula.format(sk.pm);
          const b = M.el("button", "bouton-pm", lib); b.type = "button";
          b.onclick = async () => {
            if (b.dataset.sur !== "1") { b.dataset.sur = "1"; b.textContent = "Confirmer ?"; setTimeout(() => { b.dataset.sur = ""; b.textContent = lib; }, 3000); return; }
            b.disabled = true; b.textContent = "…";
            const r = await Papamoula.acheter("borne", sk.id);
            if (!r.ok) { M.son("aie"); etat.textContent = Papamoula.messageErreur(r); b.disabled = false; b.dataset.sur = ""; b.textContent = lib; return; }
            M.son("bonus"); majPM(r.solde); SB.choisir(sk.id); afficher();
            if (M.feter) M.feter({ grand: sk.pm >= 300000 });
          };
          actions.append(b);
        } else actions.append(M.el("small", "ava-info", "Connecte-toi avec Twitch"));
        carte.append(actions);
        liste.append(carte);
      });
      contenu.append(liste);
    } else {
      contenu.append(M.el("div", "ava-info", "Les pièces 🪙 se gagnent dans les jeux. Les papamoula (PM) se gagnent en regardant les lives de Papajoue : 60 par heure ! Les articles ✨ exclusifs ne s'achètent qu'en papamoula."));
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
        if (x.exclusif) { carte.classList.add("ava-exclusif"); carte.append(M.el("div", "ava-badge-pm", "✨ Exclusif papamoula")); }
        if (x.recompense) {
          carte.classList.add("ava-exclusif"); carte.append(M.el("div", "ava-badge-pm", "🏆 Récompense des champions"));
          const actions = M.el("div", "ava-prix");
          if (possede(x.id)) { const b = M.el("button", "bouton-secondaire", cfg[x.type] === x.id ? "✓ Porté" : "Porter"); b.type = "button"; b.onclick = () => changer(x.type, cfg[x.type] === x.id ? "" : x.id); actions.append(b); }
          else actions.append(M.el("small", "ava-info", "Offerte si tu es 1er dans au moins " + SEUIL_TOP1 + " jeux en même temps" + (nbTop1 != null ? " (toi : " + nbTop1 + ")" : " · connecte-toi avec Twitch")));
          carte.append(actions); grille.append(carte); return;
        }
        const actions = M.el("div", "ava-prix");
        if (possede(x.id)) {
          const b = M.el("button", "bouton-secondaire", cfg[x.type] === x.id ? "✓ Porté" : "Porter"); b.type = "button";
          b.onclick = () => changer(x.type, cfg[x.type] === x.id ? "" : x.id);
          actions.append(b);
        } else {
          // en pièces (sauf les exclusifs)
          if (!x.exclusif) {
            const b = M.el("button", "bouton-principal", x.prix + " 🪙"); b.type = "button";
            b.onclick = async () => {
              b.disabled = true;
              const r = window.Bourse ? await Bourse.acheter("avatar", x.id, x.prix) : false;
              if (!r) { M.son("aie"); etat.textContent = "Pas assez de pièces pour " + x.nom + " !"; b.disabled = false; return; }
              achats = (r.achats && r.achats.avatar) || achats.concat(x.id);
              M.son("bonus"); majBourse(r.pieces); changer(x.type, x.id);
            };
            actions.append(b);
          }
          // en papamoula (si on est connecté avec Twitch)
          if (window.Papamoula && Papamoula.connecte()) {
            const b = M.el("button", "bouton-pm", Papamoula.format(x.pm)); b.type = "button";
            b.title = Papamoula.format(x.pm) + " papamoula";
            b.onclick = async () => {
              if (b.dataset.sur !== "1") { b.dataset.sur = "1"; b.textContent = "Confirmer ?"; setTimeout(() => { b.dataset.sur = ""; b.textContent = Papamoula.format(x.pm); }, 3000); return; }
              b.disabled = true; b.textContent = "…";
              const r = await Papamoula.acheter("avatar", x.id);
              if (!r.ok) { M.son("aie"); etat.textContent = Papamoula.messageErreur(r); b.disabled = false; b.dataset.sur = ""; b.textContent = Papamoula.format(x.pm); return; }
              M.son("bonus"); majPM(r.solde); changer(x.type, x.id);
              if (M.feter && x.exclusif) M.feter({ grand: x.pm >= 500000 });
            };
            actions.append(b);
          } else if (x.exclusif) actions.append(M.el("small", "ava-info", "Connecte-toi avec Twitch pour l'acheter"));
        }
        carte.append(actions);
        grille.append(carte);
      });
      contenu.append(grille);
    }
  }
  function majBourse(n) { bourse.textContent = "Tes pièces : " + n + " 🪙"; }
  function majPM(n) {
    soldePM = n;
    boursePM.classList.toggle("ava-pm-erreur", n === null);
    boursePM.textContent = n === null ? "Papamoula : solde illisible" + (Papamoula.raison() ? " (" + Papamoula.raison() + ")" : "") : "Tes papamoula : " + Papamoula.format(n);
  }

  (async () => {
    if (!A.existe()) { const enLigne = await A.recupererEnLigne(); if (enLigne) cfg = enLigne; else A.enregistrer(cfg); }
    if (window.Bourse) {
      const d = await Bourse.donnees();
      achats = (d.achats && d.achats.avatar) || [];
      majBourse(d.pieces || 0);
    }
    if (window.Papamoula && Papamoula.connecte()) { await Papamoula.achats(); majPM(await Papamoula.solde()); if (window.SkinsBorne) SkinsBorne.verifier(); }
    else if (window.Papamoula) boursePM.textContent = "Connecte-toi avec Twitch pour voir tes papamoula";
    afficher();
  })();
  afficher();
  return () => { arrete = true; clearTimeout(minuteur); A.enregistrer(cfg); };
};

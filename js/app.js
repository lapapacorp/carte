// 🎮 LA SALLE DE JEUX + CONNEXION TWITCH + SCORES
(function () {
  const C = window.CONFIG;
  const sb = window.supabase && C.supabaseUrl
    ? window.supabase.createClient(C.supabaseUrl, C.supabaseCle)
    : null;
  const $ = (s) => document.querySelector(s);
  const M = window.Moteur;

  let utilisateur = null;   // la personne connectée avec Twitch (ou null)
  // Accès à la connexion pour les jeux qui sauvegardent (la pêche)
  window.CarteSession = {
    sb, utilisateur: () => utilisateur,
    // pour les jeux qui envoient un score sans finir la partie (l'Aventure)
    enregistrer: (id, score) => { const jeu = JEUX.find((j) => j.id === id); return jeu ? enregistrer(jeu, score, null) : null; },
    // revenir à l'écran de départ d'un jeu (ex. de l'Aventure vers le choix des modes)
    ouvrir: (id) => { const jeu = JEUX.find((j) => j.id === id); if (jeu) ouvrirJeu(jeu); }
  };
  let mesRecords = {};      // ses records en ligne : { runner: 1234, ... }
  let jeuActuel = null, arreterJeu = null, numeroPartie = 0;

  const ICONE_TWITCH = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/></svg>';

  // ---------- Petits outils ----------
  function stockage(type, cle, valeur) {
    try {
      const s = type === "local" ? localStorage : sessionStorage;
      if (valeur === undefined) return s.getItem(cle);
      if (valeur === null) s.removeItem(cle); else s.setItem(cle, valeur);
    } catch (e) { return null; }
  }
  function pseudoTwitch(u) {
    const m = (u && u.user_metadata) || {};
    return m.nickname || m.full_name || m.name || m.preferred_username || m.user_name || "Viewer";
  }
  function meilleur(jeu, a, b) { return jeu.sens === "asc" ? a < b : a > b; }

  // ---------- La carte ----------
  function majPseudo() {
    const lien = new URLSearchParams(location.search).get("pour");
    const span = $("#pseudo");
    const nom = utilisateur ? pseudoTwitch(utilisateur) : lien;
    if (span) span.textContent = nom ? nom + "," : "";
    // 👋 son avatar salue (sur la carte et dans la salle)
    if (window.Avatar && window.Avatar.existe()) {
      document.querySelectorAll(".avatar-salut").forEach((x) => x.remove());
      const cfg = window.Avatar.charger();
      const p = document.querySelector(".destinataire");
      if (p) p.append(window.Avatar.canevas(cfg, { taille: 2, anime: true, salut: true, dureeSalut: 3, classe: "avatar-salut avatar-carte" }));
      const e = document.querySelector(".salle-entete .salle-emote");
      if (e) e.after(window.Avatar.canevas(cfg, { taille: 2, anime: true, salut: true, dureeSalut: 3, classe: "avatar-salut avatar-salle" }));
    }
    document.querySelectorAll("[data-statut]").forEach(dessinerStatut);
  }
  function dessinerStatut(zone) {
    zone.innerHTML = "";
    if (!sb) return;
    if (utilisateur) {
      zone.append(M.el("span", "statut-nom", "Connecté : " + pseudoTwitch(utilisateur)));
      // ⭐ sub / 💎 VIP de la chaîne Papajoue
      if (statutTwitch && statutTwitch.vip) zone.append(" ", M.el("span", "badge-statut badge-vip", "💎 VIP"));
      if (statutTwitch && statutTwitch.sub) zone.append(" ", M.el("span", "badge-statut badge-sub", "⭐ Sub"));
      // le streamer peut remettre à jour la liste de ses VIP (il faut repasser par Twitch pour avoir le droit de la lire)
      if (pseudoTwitch(utilisateur).toLowerCase() === C.streamer) {
        const v = M.el("button", "lien-discret", "🔄 mettre à jour les VIP");
        v.type = "button";
        v.onclick = (e) => { e.stopPropagation(); connexion(zone.dataset.statut, true); };
        zone.append(" · ", v);
      }
      const b = M.el("button", "lien-discret", "se déconnecter");
      b.type = "button";
      b.onclick = () => sb.auth.signOut();
      zone.append(" · ", b);
    } else {
      const b = M.el("button", "bouton-twitch");
      b.type = "button";
      b.innerHTML = ICONE_TWITCH + "<span>Se connecter avec Twitch</span>";
      b.onclick = (e) => { e.stopPropagation(); connexion(zone.dataset.statut); };
      zone.append(b);
    }
  }
  function connexion(retour, streamer) {
    stockage("session", "carte-retour", retour || "carte");
    sb.auth.signInWithOAuth({
      provider: "twitch",
      options: {
        redirectTo: location.origin + location.pathname + location.search,
        // user:read:subscriptions : vérifier SON abonnement à la chaîne ; channel:read:vips : la liste des VIP (streamer seulement)
        scopes: streamer ? "user:read:subscriptions channel:read:vips" : "user:read:subscriptions"
      }
    });
  }

  // ---------- ⭐ Sub / 💎 VIP ----------
  // Juste après la connexion, Twitch nous prête un « jeton » : Supabase le montre à Twitch pour vérifier l'abonnement
  // (et, pour le streamer, récupérer la liste des VIP). Le jeton n'est jamais enregistré.
  let statutTwitch = null, statutVerifie = false;
  async function verifierStatut(session) {
    if (!sb || !session) return;
    try {
      if (session.provider_token && !statutVerifie) {
        statutVerifie = true;
        const { data, error } = await sb.rpc("carte_verifier_statut", { p_token: session.provider_token });
        if (!error && data && data.ok) statutTwitch = data;
        if (data && data.streamer && data.vips !== undefined) console.info("VIP synchronisés :", data.vips);
      }
      if (!statutTwitch) {
        const { data } = await sb.rpc("carte_mon_statut");
        if (data) statutTwitch = data;
      }
    } catch (e) { console.warn("statut Twitch", e); }
    window.CarteSession.statut = statutTwitch;
    majPseudo();
  }

  // ---------- Records ----------
  async function chargerMesRecords() {
    mesRecords = {};
    if (sb && utilisateur) {
      const { data } = await sb.from("carte_records").select("jeu, score")
        .eq("edition", C.edition).eq("user_id", utilisateur.id);
      (data || []).forEach((r) => (mesRecords[r.jeu] = Number(r.score)));
    }
    dessinerGrille();
    proposerRattrapage();
  }

  // ---------- Records joués en invité → proposés au classement après connexion ----------
  function recordsEnAttente() {
    const liste = [];
    JEUX.forEach((jeu) => (jeu.variantes || [null]).forEach((v) => {
      const id = idDe(jeu, v);
      const local = parseFloat(stockage("local", "carte-record-" + id));
      if (isNaN(local)) return;
      if (jeu.sens === "desc" && local <= 0) return;
      const enLigne = mesRecords[id];
      if (enLigne === undefined || meilleur(jeu, local, enLigne)) liste.push({ jeu, v, id, score: local });
    }));
    return liste;
  }
  function proposerRattrapage() {
    const zone = $("#rattrapage");
    if (!zone) return;
    zone.hidden = true;
    zone.innerHTML = "";
    if (!sb || !utilisateur) return;
    if (stockage("local", "carte-rattrapage-non-" + utilisateur.id)) return;
    const liste = recordsEnAttente();
    if (!liste.length) return;
    const details = liste.map((r) => r.jeu.nom + (r.v ? " (" + r.v.nom.toLowerCase() + ")" : "") + " : " + r.jeu.format(r.score)).join(" · ");
    zone.append(
      M.el("strong", null, "🎁 " + (liste.length > 1 ? liste.length + " records joués" : "1 record joué") + " avant ta connexion"),
      M.el("div", "rattrapage-details", details),
      M.el("div", null, "On les ajoute au classement sous le nom " + pseudoTwitch(utilisateur) + " ?")
    );
    const boutons = M.el("div", "ecran-boutons");
    const oui = M.el("button", "bouton-principal", "Oui, envoie !");
    oui.type = "button";
    const non = M.el("button", "bouton-secondaire", "Non merci");
    non.type = "button";
    oui.onclick = async () => {
      oui.disabled = non.disabled = true;
      oui.textContent = "Envoi…";
      let ok = 0;
      for (const r of liste) {
        const { error } = await sb.rpc("carte_enregistrer_score", { p_jeu: r.id, p_score: r.score });
        if (!error) ok++; else console.warn(r.id, error);
      }
      zone.innerHTML = "";
      zone.append(M.el("strong", null, ok === liste.length ? "✔ C'est fait, tes records sont au classement !" : "⚠️ " + ok + " sur " + liste.length + " envoyés (les autres ont été refusés)."));
      setTimeout(() => { zone.hidden = true; }, 4000);
      const { data } = await sb.from("carte_records").select("jeu, score").eq("edition", C.edition).eq("user_id", utilisateur.id);
      mesRecords = {};
      (data || []).forEach((r) => (mesRecords[r.jeu] = Number(r.score)));
      dessinerGrille();
    };
    non.onclick = () => {
      stockage("local", "carte-rattrapage-non-" + utilisateur.id, "1");
      zone.hidden = true;
    };
    boutons.append(oui, non);
    zone.append(boutons);
    zone.hidden = false;
  }
  function idDe(jeu, v) { return v ? v.id : jeu.id; }
  function monRecord(jeu, v) {
    const id = idDe(jeu, v);
    if (utilisateur && mesRecords[id] !== undefined) return mesRecords[id];
    const local = parseFloat(stockage("local", "carte-record-" + id));
    return isNaN(local) ? null : local;
  }
  async function enregistrer(jeu, score, v) {
    const id = idDe(jeu, v);
    const ancien = monRecord(jeu, v);
    const record = (jeu.sens === "asc" || score > 0) && (ancien === null || meilleur(jeu, score, ancien));
    if (record) stockage("local", "carte-record-" + id, String(score));
    if (!sb || !utilisateur) return { record, enLigne: false };
    const { data, error } = await sb.rpc("carte_enregistrer_score", { p_jeu: id, p_score: score });
    if (error) { console.warn(error); return { record, enLigne: false, erreur: true }; }
    mesRecords[id] = Number(data.meilleur);
    return { record: data.record, enLigne: true };
  }
  async function chargerTop(jeu, liste, v) {
    const titre = document.querySelector("#jeu-top-titre");
    if (titre) titre.textContent = "🏆 Top 5" + (v ? " – " + v.nom : "");
    liste.innerHTML = "<li class='vide'>Chargement…</li>";
    if (!sb) { liste.innerHTML = "<li class='vide'>Classement indisponible</li>"; return; }
    const { data, error } = await sb.from("carte_records").select("pseudo, score")
      .eq("edition", C.edition).eq("jeu", idDe(jeu, v))
      .order("score", { ascending: jeu.sens === "asc" }).limit(5);
    liste.innerHTML = "";
    if (error || !data || !data.length) {
      liste.innerHTML = "<li class='vide'>Personne pour l'instant… à toi l'honneur !</li>";
      return;
    }
    data.forEach((r, rang) => {
      const li = M.el("li");
      if (rang === 0) {
        const couronne = M.el("img", "top-couronne");
        couronne.src = "img/emotes/crown.png";
        couronne.alt = "1er";
        li.append(couronne);
      }
      li.append(M.el("span", "top-nom", r.pseudo), M.el("span", "top-score", jeu.format(Number(r.score))));
      if (utilisateur && r.pseudo === pseudoTwitch(utilisateur)) li.classList.add("moi");
      liste.append(li);
    });
  }

  // Image du jeu (emote ou sprite) si elle existe, sinon l'emoji
  function visuel(jeu, classe) {
    if (!jeu.image) return M.el("span", classe, jeu.emoji);
    const s = M.el("span", classe + " avec-image");
    const im = M.el("img");
    im.src = jeu.image;
    im.alt = "";
    s.append(im);
    return s;
  }

  // ---------- La salle ----------
  function ouvrirSalle() {
    $("#salle-fond").classList.add("visible");
    document.body.style.overflow = "hidden";
    afficherListe();
  }
  function fermerSalle() {
    quitterJeu();
    $("#salle-fond").classList.remove("visible");
    document.body.style.overflow = "";
  }
  function dessinerGrille() {
    const grille = $("#grille-jeux");
    if (!grille) return;
    grille.innerHTML = "";
    // 🧑‍🎨 la tuile « Mon avatar » (pas un jeu : l'éditeur de perso)
    if (window.EditeurAvatar) {
      const ta = M.el("button", "tuile tuile-avatar");
      ta.type = "button";
      const ic = window.Avatar.canevas(window.Avatar.charger(), { taille: 2, classe: "tuile-avatar-img" });
      ta.append(ic, M.el("span", "tuile-nom", "Mon avatar"), M.el("span", "tuile-record", window.Avatar.existe() ? "Modifier mon perso" : "Crée ton perso !"));
      ta.onclick = ouvrirAvatar;
      grille.append(ta);
    }
    JEUX.forEach((jeu) => {
      if (jeu.cache) return; // un mode d'un autre jeu (ex. l'Aventure, rangée dans « Chacun chez soi »)
      const t = M.el("button", "tuile");
      t.type = "button";
      let txt = "Pas encore joué";
      (jeu.variantes || [null]).some((v) => {
        const rec = monRecord(jeu, v);
        if (rec === null) return false;
        txt = "Ton record : " + jeu.format(rec) + (v ? " (" + v.nom.toLowerCase() + ")" : "");
        return true;
      });
      t.append(
        visuel(jeu, "tuile-emoji"),
        M.el("span", "tuile-nom", jeu.nom),
        M.el("span", "tuile-record", txt)
      );
      if (jeu.versionTest) {
        t.classList.add("tuile-test");
        t.append(M.el("span", "tuile-badge-test", accesOk(jeu) ? "🧪 Version test" : "🔒 Version limitée · testeurs"));
        t.onclick = () => ouvrirAvecAcces(jeu);
      } else t.onclick = () => ouvrirJeu(jeu);
      grille.append(t);
    });
  }
  // ---------- 🔒 Les jeux en version test ----------
  // On entre si : on a déjà donné le bon mot de passe sur cet appareil, OU on est dans la liste des testeurs (Supabase).
  const CLE_ACCES = "carte-acces-test";
  const accesLocaux = () => { try { return JSON.parse(localStorage.getItem(CLE_ACCES)) || {}; } catch (e) { return {}; } };
  const testeur = {};
  function accesOk(jeu) {
    const attendu = window.CONFIG.versionTest && window.CONFIG.versionTest[jeu.id];
    return !attendu || accesLocaux()[jeu.id] === attendu || testeur[jeu.id] === true;
  }
  async function empreinte(txt) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt.trim()));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  async function ouvrirAvecAcces(jeu) {
    if (accesOk(jeu)) return ouvrirJeu(jeu);
    // un testeur connecté avec Twitch ?
    if (sb && utilisateur) {
      try {
        const { data } = await sb.rpc("carte_est_testeur");
        if (data === true) { testeur[jeu.id] = true; M.son("bonus"); return ouvrirJeu(jeu); }
      } catch (e) {}
    }
    demanderMotDePasse(jeu);
  }
  function demanderMotDePasse(jeu) {
    const ancien = document.querySelector(".acces-fond");
    if (ancien) ancien.remove();
    const fond = M.el("div", "acces-fond");
    const boite = M.el("form", "acces-boite");
    boite.append(
      M.el("div", "acces-titre", "🔒 " + jeu.nom + " · version limitée"),
      M.el("p", null, "Ce jeu est en test, réservé à quelques personnes triées sur le volet. " +
        (utilisateur ? "Ton pseudo n'est pas (encore) dans la liste des testeurs." : "Si tu es testeur, connecte-toi avec Twitch : tu entreras directement.")),
      M.el("p", null, "Sinon, entre le mot de passe :")
    );
    const champ = M.el("input", "acces-champ");
    champ.type = "password";
    champ.autocomplete = "off";
    champ.placeholder = "Mot de passe";
    const erreur = M.el("div", "acces-erreur", "");
    const ok = M.el("button", "bouton-principal", "Entrer");
    ok.type = "submit";
    const non = M.el("button", "bouton-secondaire", "Annuler");
    non.type = "button";
    non.onclick = () => fond.remove();
    const boutons = M.el("div", "ecran-boutons");
    boutons.append(ok, non);
    boite.append(champ, erreur, boutons);
    boite.onsubmit = async (e) => {
      e.preventDefault();
      const h = await empreinte(champ.value);
      if (h === window.CONFIG.versionTest[jeu.id]) {
        const a = accesLocaux(); a[jeu.id] = h;
        try { localStorage.setItem(CLE_ACCES, JSON.stringify(a)); } catch (err) {}
        M.son("bonus");
        fond.remove();
        dessinerGrille();
        ouvrirJeu(jeu);
      } else {
        M.son("aie");
        erreur.textContent = "Ce n'est pas le bon mot de passe…";
        champ.value = "";
        champ.focus();
      }
    };
    fond.onclick = (e) => { if (e.target === fond) fond.remove(); };
    fond.append(boite);
    ($("#salle-fond") || document.body).append(fond);
    champ.focus();
  }
  // en plein écran, l'écran de la borne cache tout le reste : on en sort avant de revenir à la liste des jeux
  function sortirPleinEcran() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  function afficherListe() {
    sortirPleinEcran();
    quitterJeu();
    majPseudo();
    $("#vue-jeu").hidden = true;
    $("#vue-liste").hidden = false;
    dessinerGrille();
  }
  function quitterJeu() {
    numeroPartie++;
    if (arreterJeu) arreterJeu();
    arreterJeu = null;
  }
  function ouvrirAvatar() {
    sortirPleinEcran();
    quitterJeu();
    jeuActuel = null;
    $("#vue-liste").hidden = true;
    $("#vue-jeu").hidden = false;
    aide(false);
    $("#jeu-titre").textContent = "🧑‍🎨 Mon avatar";
    $("#jeu-desc").textContent = "Crée ton perso en pixel art ! Il te représente dans Papapêche, à côté de ton pseudo dans les classements, et il te salue en arrivant.";
    $("#jeu-commandes").textContent = "🎮 Touche les couleurs et les options · la boutique se paie en pièces 🪙";
    const mini = document.querySelector(".mini-classement");
    if (mini) mini.hidden = true;
    const zone = $("#jeu-zone");
    zone.innerHTML = "";
    arreterJeu = window.EditeurAvatar(zone);
    $("#salle-fond").scrollTop = 0;
  }
  // ❓ l'aide du jeu, rangée dans une boîte qui s'ouvre avec le bouton « Aide »
  function aide(ouvert) { const b = $("#bouton-aide"), z = $("#jeu-aide"); if (!b || !z) return; z.hidden = !ouvert; b.setAttribute("aria-expanded", ouvert ? "true" : "false"); }
  if ($("#bouton-aide")) $("#bouton-aide").onclick = () => aide($("#jeu-aide").hidden);
  function ouvrirJeu(jeu) {
    aide(false);
    const mini = document.querySelector(".mini-classement");
    if (mini) mini.hidden = false;
    if (jeu.versionTest && !accesOk(jeu)) return demanderMotDePasse(jeu);
    jeuActuel = jeu;
    $("#vue-liste").hidden = true;
    $("#vue-jeu").hidden = false;
    $("#jeu-titre").textContent = jeu.emoji + " " + jeu.nom;
    $("#jeu-desc").textContent = jeu.desc;
    $("#jeu-commandes").textContent = "🎮 " + jeu.commandes;
    chargerTop(jeu, $("#jeu-top"), jeu.variantes ? (jeu.variantes.find((x) => x.principale) || jeu.variantes[0]) : null);
    ecranDepart(jeu);
    $("#salle-fond").scrollTop = 0;
  }
  function ecranDepart(jeu) {
    quitterJeu();
    const zone = $("#jeu-zone");
    zone.innerHTML = "";
    const ecran = M.el("div", "ecran");
    ecran.append(visuel(jeu, "ecran-emoji"));
    // Des modes qui sont en fait d'autres jeux (ex. Chacun chez soi → l'Aventure)
    (jeu.modes || []).forEach((m) => {
      const cible = JEUX.find((j) => j.id === m.jeu);
      if (!cible) return;
      const b = M.el("button", "bouton-principal bouton-mode");
      b.type = "button";
      const rec = monRecord(cible);
      b.append(M.el("span", null, m.nom), M.el("small", "bouton-detail", m.detail + (rec !== null ? " · " + cible.format(rec) : "")));
      b.onclick = () => lancerMode(cible);
      b.onmouseenter = () => chargerTop(cible, $("#jeu-top"), null);
      ecran.append(b);
    });
    if (jeu.variantes) {
      ecran.append(M.el("div", "ecran-record", jeu.titreVariantes || "Choisis ta difficulté :"));
      const choix = M.el("div", "ecran-boutons");
      jeu.variantes.forEach((v, k) => {
        const b = M.el("button", k === 0 ? "bouton-principal" : "bouton-secondaire");
        b.type = "button";
        const rec = monRecord(jeu, v);
        b.append(M.el("span", null, v.nom), M.el("small", "bouton-detail", v.detail + (rec !== null ? " · record " + jeu.format(rec) : "")));
        b.onclick = () => lancer(jeu, v);
        b.onmouseenter = () => chargerTop(jeu, $("#jeu-top"), v);
        choix.append(b);
      });
      ecran.append(choix);
      const autres = M.el("button", "lien-discret ecran-lien", "← Autres jeux");
      autres.type = "button";
      autres.onclick = afficherListe;
      ecran.append(autres);
      zone.append(ecran);
      choix.firstChild.focus();
      return;
    }
    const rec = monRecord(jeu);
    if (rec !== null) ecran.append(M.el("div", "ecran-record", "Ton record : " + jeu.format(rec)));
    const b = M.el("button", "bouton-principal", "▶ Jouer");
    b.type = "button";
    b.onclick = () => lancer(jeu);
    ecran.append(b);
    zone.append(ecran);
    b.focus();
  }
  function lancerMode(jeu) {
    jeuActuel = jeu;
    $("#jeu-titre").textContent = jeu.emoji + " " + jeu.nom;
    $("#jeu-desc").textContent = jeu.desc;
    $("#jeu-commandes").textContent = "🎮 " + jeu.commandes;
    chargerTop(jeu, $("#jeu-top"), null);
    lancer(jeu);
  }
  function lancer(jeu, v) {
    quitterJeu();
    M.son("clic");
    try { window.getSelection().removeAllRanges(); } catch (e) {}
    const zone = $("#jeu-zone");
    zone.innerHTML = "";
    if (v) chargerTop(jeu, $("#jeu-top"), v);
    const n = numeroPartie;
    arreterJeu = jeu.lancer(zone, (score) => { if (n === numeroPartie) finPartie(jeu, score, v); }, v);
  }
  async function finPartie(jeu, score, v) {
    arreterJeu = null;
    const zone = $("#jeu-zone");
    if (score === null) { // partie perdue (démineur…) : pas de score
      const ecran = M.el("div", "ecran ecran-fin");
      const emote = M.el("img", "ecran-reaction");
      emote.src = "img/emotes/" + M.choisir(["facepalm", "sadclown", "shocked"]) + ".png";
      emote.alt = "";
      const boutons = M.el("div", "ecran-boutons");
      const rejouer = M.el("button", "bouton-principal", "↻ Revanche");
      rejouer.type = "button";
      rejouer.onclick = () => lancer(jeu, v);
      const retour = M.el("button", "bouton-secondaire", jeu.variantes ? "Difficulté" : "Autres jeux");
      retour.type = "button";
      retour.onclick = jeu.variantes ? () => ecranDepart(jeu) : afficherListe;
      boutons.append(rejouer, retour);
      ecran.append(emote, M.el("div", "ecran-titre", "Perdu !"), M.el("div", "ecran-message", "Pas de score cette fois… retente ta chance !"), boutons);
      zone.append(ecran);
      M.son("fin");
      rejouer.focus();
      return;
    }
    const ecran = M.el("div", "ecran ecran-fin");
    const reaction = M.el("img", "ecran-reaction");
    reaction.alt = "";
    reaction.src = "img/emotes/" + M.choisir(jeu.sens === "desc" && score <= 0 ? ["facepalm", "sadclown"] : ["party", "stonks", "bigbrain", "heart"]) + ".png";
    ecran.append(reaction, M.el("div", "ecran-titre", "Partie terminée !"), M.el("div", "ecran-score", jeu.format(score)));
    const message = M.el("div", "ecran-message", "…");
    ecran.append(message);
    const boutons = M.el("div", "ecran-boutons");
    const rejouer = M.el("button", "bouton-principal", "↻ Rejouer");
    rejouer.type = "button";
    rejouer.onclick = () => lancer(jeu, v);
    const retour = M.el("button", "bouton-secondaire", "Autres jeux");
    retour.type = "button";
    retour.onclick = afficherListe;
    if (jeu.variantes) {
      const difficulte = M.el("button", "bouton-secondaire", "Difficulté");
      difficulte.type = "button";
      difficulte.onclick = () => ecranDepart(jeu);
      boutons.append(rejouer, difficulte, retour);
    } else {
      boutons.append(rejouer, retour);
    }
    ecran.append(boutons);
    zone.append(ecran);
    rejouer.focus();

    if (M.derniereRalentie) { // 🐢 le jeu a tourné au ralenti : score affiché mais pas envoyé
      M.derniereRalentie = false;
      M.son("fin");
      message.innerHTML = "";
      message.append(M.el("div", null, "🐢 Ton appareil a fait tourner le jeu au ralenti, ce score n'entre pas au classement."),
        M.el("div", "ecran-astuce", "Astuce : ferme les autres applis ou onglets, puis réessaie."));
      return;
    }
    const res = await enregistrer(jeu, score, v);
    M.son(res.record ? "record" : "fin");
    message.innerHTML = "";
    if (res.record) {
      message.append(M.el("strong", "nouveau-record", "🏆 Nouveau record !"));
      if (M.feter && !jeu.pasDeFete) M.feter({});          // un petit feu d'artifice pour chaque record perso
      reaction.src = "img/emotes/" + M.choisir(["hype", "crown", "money"]) + ".png";
    }
    if (res.enLigne) {
      message.append(M.el("div", null, "Score enregistré au classement ✔"));
      chargerTop(jeu, $("#jeu-top"), v);
    } else if (sb && !utilisateur) {
      message.append(M.el("div", null, "Connecte-toi pour entrer dans le classement :"));
      const zoneStatut = M.el("div", "statut");
      zoneStatut.dataset.statut = "jeux";
      dessinerStatut(zoneStatut);
      message.append(zoneStatut);
    } else if (res.erreur) {
      message.append(M.el("div", null, "Oups, le score n'a pas pu être envoyé."));
    }
  }

  // ---------- Branchements ----------
  document.querySelectorAll(".bouton-jouer").forEach((b) =>
    b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); ouvrirSalle(); }));
  $("#fermer-salle").addEventListener("click", fermerSalle);
  $("#retour-liste").addEventListener("click", afficherListe);
  $("#salle-fond").addEventListener("click", (e) => { if (e.target.id === "salle-fond") fermerSalle(); });
  // Échap : en pleine partie, ça met en pause (on ne perd plus tout) ; sinon ça ferme la salle.
  // Juste après être sorti du plein écran avec Échap, on ignore cette touche.
  let finPleinEcran = 0;
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) { finPleinEcran = Date.now(); pauser(); }
  });
  const enPartie = () => { const p = M.partieEnCours; return !!(p && !p.finie() && jeuActuel); };
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || document.fullscreenElement || !$("#salle-fond").classList.contains("visible")) return;
    if (Date.now() - finPleinEcran < 600) return;
    if (enPartie()) { pauser(); return; }
    fermerSalle();
  });
  if ($("#plein-pause")) $("#plein-pause").addEventListener("click", (e) => { e.stopPropagation(); const ecran = document.querySelector(".ecran-pause"); if (ecran) ecran.querySelector("button").click(); else pauser(); });
  if ($("#plein-sortir")) $("#plein-sortir").addEventListener("click", (e) => { e.stopPropagation(); sortirPleinEcran(); });

  // 🔊 Bouton son
  const boutonSon = $("#bouton-son");
  function majSon() { boutonSon.textContent = M.sonActif() ? "🔊" : "🔇"; }
  boutonSon.addEventListener("click", (e) => {
    e.stopPropagation();
    stockage("local", "carte-son", M.sonActif() ? "off" : "on");
    majSon();
    M.son("clic");
  });
  majSon();

  // ⛶ Plein écran (l'écran de la borne seulement)
  const boutonPlein = $("#bouton-plein-ecran");
  const ecranBorne = document.querySelector(".borne-ecran");
  if (!document.fullscreenEnabled || !ecranBorne.requestFullscreen) boutonPlein.hidden = true;
  boutonPlein.addEventListener("click", (e) => {
    e.stopPropagation();
    if (document.fullscreenElement) document.exitFullscreen();
    else ecranBorne.requestFullscreen().catch(() => {});
  });

  // La borne réagit : le joystick penche et les boutons s'enfoncent
  const manette = $(".manette"), boutonsBorne = document.querySelectorAll(".boutons-arcade span");
  const directions = { ArrowLeft: "g", ArrowRight: "d", ArrowUp: "h", ArrowDown: "b", q: "g", d: "d", z: "h", s: "b" };
  function appuyerBouton(i) {
    const b = boutonsBorne[i % boutonsBorne.length];
    if (!b) return;
    b.classList.add("presse");
    setTimeout(() => b.classList.remove("presse"), 140);
  }
  window.addEventListener("keydown", (e) => {
    if (!$("#salle-fond").classList.contains("visible") || !manette) return;
    const d = directions[e.key];
    if (d) manette.dataset.dir = d;
    if (e.key === " ") appuyerBouton(0);
  });
  window.addEventListener("keyup", (e) => { if (manette && directions[e.key]) manette.dataset.dir = ""; });
  $("#jeu-zone").addEventListener("pointerdown", () => appuyerBouton(Math.floor(Math.random() * 3)));

  // ☕ LA PAUSE CHOCOLAT CHAUD
  function pauser() {
    const partie = M.partieEnCours;
    if (!partie || partie.enPause || partie.finie() || !jeuActuel || jeuActuel.pause === false) return;
    partie.enPause = true;
    const ecran = M.el("div", "ecran ecran-pause");
    const emote = M.el("img", "ecran-reaction");
    emote.src = "img/noel-chocolat.png";
    emote.alt = "";
    const reprendre = M.el("button", "bouton-principal", "▶ Reprendre");
    reprendre.type = "button";
    reprendre.onclick = (e) => { e.stopPropagation(); ecran.remove(); partie.enPause = false; if (partie.surReprise) partie.surReprise(); };
    ecran.append(emote, M.el("div", "ecran-titre", "Pause chocolat chaud"), M.el("div", "ecran-message", "Prends le temps de souffler sur ta tasse… ☕"), reprendre);
    // un jeu peut ajouter ses propres boutons à la pause (Papapêche : sacoche, rentrer au port)
    const extras = typeof partie.menuPause === "function" ? partie.menuPause() : [];
    if (extras.length) {
      const ligne = M.el("div", "ecran-boutons");
      extras.forEach((x) => {
        const b = M.el("button", "bouton-secondaire", x.texte); b.type = "button";
        b.onclick = (e) => { e.stopPropagation(); x.fn(ecran, () => { ecran.remove(); partie.enPause = false; if (partie.surReprise) partie.surReprise(); }); };
        ligne.append(b);
      });
      ecran.append(ligne);
    }
    $("#jeu-zone").append(ecran);
    reprendre.focus();
  }
  $("#bouton-pause").addEventListener("click", (e) => {
    e.stopPropagation();
    const ecran = document.querySelector(".ecran-pause");
    if (ecran) ecran.querySelector("button").click(); else pauser();
  });
  window.addEventListener("keydown", (e) => {
    if ((e.key === "p" || e.key === "P") && $("#salle-fond").classList.contains("visible")) {
      const ecran = document.querySelector(".ecran-pause");
      if (ecran) ecran.querySelector("button").click(); else pauser();
    }
  });
  // Pause automatique si on change d'onglet ou de fenêtre en pleine partie
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauser(); });
  window.addEventListener("blur", pauser);

  // Lien direct vers la salle (depuis la page des classements) : ?jeux, ou ?jeux=runner pour ouvrir un jeu
  if (new URLSearchParams(location.search).has("jeux")) {
    document.body.classList.add("ouverte");
    ouvrirSalle();
    const id = new URLSearchParams(location.search).get("jeux");
    const jeu = id && JEUX.find((j) => j.id === id || (j.variantes || []).some((v) => v.id === id));
    if (jeu) ouvrirJeu(jeu);
  }

  // Retour après la connexion Twitch : on rouvre là où on était
  const retour = stockage("session", "carte-retour");
  if (retour) {
    stockage("session", "carte-retour", null);
    document.body.classList.add("ouverte");
    if (retour === "jeux") ouvrirSalle();
  }

  if (sb) {
    sb.auth.onAuthStateChange((evt, session) => {
      utilisateur = session ? session.user : null;
      if (!utilisateur) statutTwitch = null;
      majPseudo();
      if (utilisateur) setTimeout(() => verifierStatut(session), 0);
      setTimeout(chargerMesRecords, 0);
    });
  }
  majPseudo();
  dessinerGrille();
})();

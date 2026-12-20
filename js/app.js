// 🎮 LA SALLE DE JEUX + CONNEXION TWITCH + SCORES
(function () {
  const C = window.CONFIG;
  const sb = window.supabase && C.supabaseUrl
    ? window.supabase.createClient(C.supabaseUrl, C.supabaseCle)
    : null;
  const $ = (s) => document.querySelector(s);
  const M = window.Moteur;

  let utilisateur = null;   // la personne connectée avec Twitch (ou null)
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
    document.querySelectorAll("[data-statut]").forEach(dessinerStatut);
  }
  function dessinerStatut(zone) {
    zone.innerHTML = "";
    if (!sb) return;
    if (utilisateur) {
      zone.append(M.el("span", "statut-nom", "Connecté : " + pseudoTwitch(utilisateur)));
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
  function connexion(retour) {
    stockage("session", "carte-retour", retour || "carte");
    sb.auth.signInWithOAuth({
      provider: "twitch",
      options: { redirectTo: location.origin + location.pathname + location.search }
    });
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
    JEUX.forEach((jeu) => {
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
      t.onclick = () => ouvrirJeu(jeu);
      grille.append(t);
    });
  }
  function afficherListe() {
    quitterJeu();
    $("#vue-jeu").hidden = true;
    $("#vue-liste").hidden = false;
    dessinerGrille();
  }
  function quitterJeu() {
    numeroPartie++;
    if (arreterJeu) arreterJeu();
    arreterJeu = null;
  }
  function ouvrirJeu(jeu) {
    jeuActuel = jeu;
    $("#vue-liste").hidden = true;
    $("#vue-jeu").hidden = false;
    $("#jeu-titre").textContent = jeu.emoji + " " + jeu.nom;
    $("#jeu-desc").textContent = jeu.desc;
    $("#jeu-commandes").textContent = "🎮 " + jeu.commandes;
    chargerTop(jeu, $("#jeu-top"), jeu.variantes ? jeu.variantes[0] : null);
    ecranDepart(jeu);
    $("#salle-fond").scrollTop = 0;
  }
  function ecranDepart(jeu) {
    quitterJeu();
    const zone = $("#jeu-zone");
    zone.innerHTML = "";
    const ecran = M.el("div", "ecran");
    ecran.append(visuel(jeu, "ecran-emoji"));
    if (jeu.variantes) {
      ecran.append(M.el("div", "ecran-record", "Choisis ta difficulté :"));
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
  function lancer(jeu, v) {
    quitterJeu();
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

    const res = await enregistrer(jeu, score, v);
    message.innerHTML = "";
    if (res.record) {
      message.append(M.el("strong", "nouveau-record", "🏆 Nouveau record !"));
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
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#salle-fond").classList.contains("visible")) fermerSalle(); });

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
    reprendre.onclick = (e) => { e.stopPropagation(); ecran.remove(); partie.enPause = false; };
    ecran.append(emote, M.el("div", "ecran-titre", "Pause chocolat chaud"), M.el("div", "ecran-message", "Prends le temps de souffler sur ta tasse… ☕"), reprendre);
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
      majPseudo();
      setTimeout(chargerMesRecords, 0);
    });
  }
  majPseudo();
  dessinerGrille();
})();

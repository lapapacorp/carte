// 💸 PAPAMOULA : la monnaie du bot StreamElements de Papajoue (60 par heure de live regardée)
// Tout passe par Supabase : le jeton secret StreamElements n'est JAMAIS dans le site.
//   Papamoula.solde()                → nombre de papamoula (ou null si pas connecté / pas configuré)
//   Papamoula.acheter(rayon, id)     → { ok, solde, erreur }
//   Papamoula.achats()               → [{ rayon, article }] déjà achetés en papamoula
//   Papamoula.possede(rayon, id)     → true / false (d'après la dernière lecture)
//   Papamoula.format(n)              → « 1 250 000 »
window.Papamoula = (function () {
  let cache = [], soldeConnu = null, lu = false, derniereErreur = "";
  const sb = () => window.CarteSession && window.CarteSession.sb;
  const connecte = () => !!(window.CarteSession && window.CarteSession.utilisateur && window.CarteSession.utilisateur());

  async function solde() {
    if (!sb() || !connecte()) return null;
    try {
      const { data, error } = await sb().rpc("carte_papamoula_solde");
      if (error) { derniereErreur = error.message || "erreur"; console.warn("papamoula", error); return null; }
      if (!data || !data.ok) { derniereErreur = (data && data.erreur) || "inconnue"; return null; }
      derniereErreur = "";
      soldeConnu = data.solde;
      return data.solde;
    } catch (e) { return null; }
  }
  async function achats() {
    if (!sb() || !connecte()) return [];
    try {
      const { data, error } = await sb().from("carte_pm_achats").select("rayon, article");
      if (!error && data) { cache = data; lu = true; }
    } catch (e) { /* hors ligne */ }
    return cache;
  }
  async function acheter(rayon, article) {
    if (!sb() || !connecte()) return { ok: false, erreur: "pas_connecte" };
    try {
      const { data, error } = await sb().rpc("carte_papamoula_acheter", { p_rayon: rayon, p_article: article });
      if (error) { console.warn("papamoula achat", error); return { ok: false, erreur: "reseau", detail: error.message }; }
      if (data && data.ok) { cache.push({ rayon, article }); soldeConnu = data.solde; }
      return data || { ok: false, erreur: "reseau" };
    } catch (e) { return { ok: false, erreur: "reseau" }; }
  }
  const possede = (rayon, article) => cache.some((a) => a.rayon === rayon && a.article === article);
  const format = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  // un message clair pour chaque refus
  function messageErreur(r) {
    const e = (r && r.erreur) || "";
    if (e === "pas_assez") return "Pas assez de papamoula : il t'en faut " + format(r.prix) + " (tu en as " + format(r.solde) + ").";
    if (e === "pas_connecte") return "Connecte-toi avec Twitch pour utiliser tes papamoula.";
    if (e === "deja_achete") return "Tu as déjà cet article !";
    if (e.startsWith("streamelements") || e.startsWith("retrait")) return "StreamElements ne répond pas, réessaie dans un moment.";
    if (e === "article_inconnu") return "Cet article n'a pas de prix côté serveur : relance supabase.sql.";
    return "Oups, l'achat n'a pas marché (" + e + (r && r.detail ? " : " + r.detail : "") + ").";
  }
  // pourquoi le solde n'a pas pu être lu (pour l'afficher)
  function raison() {
    const e = derniereErreur;
    if (!e) return "";
    if (/streamelements_401|streamelements_403/.test(e)) return "StreamElements refuse le jeton (JWT)";
    if (/streamelements_404/.test(e)) return "ID de compte StreamElements introuvable";
    if (/jeton StreamElements absent/.test(e)) return "jeton StreamElements pas encore enregistré";
    if (/does not exist|introuvable|function/.test(e)) return "le SQL n'est pas à jour dans Supabase";
    if (e === "pas_connecte") return "connecte-toi avec Twitch";
    return e;
  }
  return { solde, achats, acheter, raison, possede, format, messageErreur, connecte, get dernierSolde() { return soldeConnu; }, get lu() { return lu; } };
})();

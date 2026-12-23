// 🪙 LA BOURSE : les pièces communes à tous les jeux (même sauvegarde que Papapêche).
// Règle de sécurité : on récupère toujours la sauvegarde en ligne AVANT d'écrire,
// pour ne jamais écraser la progression de quelqu'un qui joue sur un autre appareil.
window.Bourse = (() => {
  const CLE = "carte-peche";
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } };
  const ecrireLocal = (d) => { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch (e) {} };
  const connecte = () => { const s = window.CarteSession; return s && s.sb && s.utilisateur && s.utilisateur() ? s : null; };
  let promesse = null, uid = null;
  function synchro() {
    const s = connecte();
    if (!s) return Promise.resolve(lire());
    const u = s.utilisateur();
    if (promesse && uid === u.id) return promesse;
    uid = u.id;
    promesse = s.sb.from("carte_peche").select("donnees").eq("user_id", u.id).maybeSingle().then(({ data }) => {
      const local = lire();
      if (data && data.donnees && (data.donnees.gagne || 0) >= (local.gagne || 0)) { ecrireLocal(data.donnees); return data.donnees; }
      return local;
    }, () => lire());
    return promesse;
  }
  async function modifier(fn) {
    await synchro();
    const d = lire();
    d.pieces = d.pieces || 0;
    d.gagne = d.gagne || 0;
    if (fn(d) === false) return false;
    d.maj = Date.now();
    ecrireLocal(d);
    const s = connecte();
    if (s) {
      const { error } = await s.sb.from("carte_peche").upsert({ user_id: s.utilisateur().id, donnees: d, maj: new Date().toISOString() });
      if (error) console.warn("bourse", error);
    }
    return d;
  }
  return {
    synchro,
    async solde() { await synchro(); return lire().pieces || 0; },
    gagner: (x) => modifier((d) => { d.pieces += x; d.gagne += x; }),
    depenser: (x) => modifier((d) => { if (d.pieces < x) return false; d.pieces -= x; }),
    // acheter un objet (ex. une tenue d'avatar) : on retire les pièces ET on note l'achat, en une seule fois
    acheter: (rayon, id, prix) => modifier((d) => {
      d.achats = d.achats || {};
      const l = d.achats[rayon] = d.achats[rayon] || [];
      if (l.includes(id)) return;
      if (d.pieces < prix) return false;
      d.pieces -= prix;
      l.push(id);
    }),
    async donnees() { await synchro(); return lire(); }
  };
})();

// ⚙️ RÉGLAGES DE LA CARTE
// La clé "publishable" est faite pour être publique : pas de souci à la laisser ici.
// ⛔ Ne mets JAMAIS ici la clé "secret" / "service_role", ni le Client Secret Twitch.
window.CONFIG = {
  supabaseUrl: "https://ednbryhwbgnuwxhbhuzv.supabase.co",
  supabaseCle: "sb_publishable_aGIddU02FypM9NJlzt-8qw_y8lK3XSo",
  streamer: "papajoue", // 📺 la chaîne Twitch (pour les subs et les VIP)
  edition: 2026, // 📅 change ici en 2027 (et dans le fichier supabase.sql)
  // 🔒 Jeux en version test : seuls les testeurs (table carte_testeurs dans Supabase) ou ceux qui ont le mot de passe y entrent.
  // On ne stocke pas le mot de passe lui-même, seulement son « empreinte » SHA-256 (pour changer de mot de passe, demande à Claude).
  versionTest: {
    peche: "4099d3e7115618d33676b4a0af015e4c61cb5dcce20568af66592acceeee2bd2"
  }
};

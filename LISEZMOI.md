# 🎄 Carte de vœux Papajoue + salle de jeux

Adresse prévue : **https://lapapacorp.github.io/carte/**

## Ce qu'il y a dans le dossier

| Fichier | À quoi il sert |
|---|---|
| `index.html` | La carte (enveloppe, texte, animations) + la salle de jeux |
| `confidentialite.html` | Confidentialité et mentions légales de la carte (connexion Twitch, scores) |
| `img/` | Tes emotes, les emotes de Noël et les poses de Darwin |
| `classement.html` | Tous les classements. Avec `?obs=1`, mode OBS (fond transparent, un jeu à la fois) |
| `css/jeux.css` | Le style de la salle de jeux |
| `js/config.js` | Adresse Supabase, clé publique, année |
| `js/moteur.js` | Les outils communs aux jeux |
| `js/jeux/*.js` | Un fichier par jeu (on peut en ajouter facilement) |
| `js/app.js` | Connexion Twitch, scores, navigation |
| `supabase.sql` | À lancer une fois dans Supabase |

## Mise en ligne (une seule fois)

1. **Supabase → SQL Editor** : colle tout `supabase.sql`, puis *Run*.
2. **Supabase → Authentication → Sign In / Providers → Twitch** : active-le avec le Client ID et le Client Secret de ton appli dev.twitch.tv.
3. **dev.twitch.tv → ton appli** : ajoute l'URL de redirection `https://ednbryhwbgnuwxhbhuzv.supabase.co/auth/v1/callback`.
4. **Supabase → Authentication → URL Configuration → Redirect URLs** : ajoute `https://lapapacorp.github.io/carte/` et `https://lapapacorp.github.io/carte/**`.
5. **GitHub** : crée le dépôt `carte` dans `lapapacorp`, envoie tous les fichiers, puis *Settings → Pages → Branch : main / (root)*.

## Liens utiles

- Carte : `https://lapapacorp.github.io/carte/`
- Carte perso pour un invité : `https://lapapacorp.github.io/carte/?pour=Pseudo`
- Classements : `https://lapapacorp.github.io/carte/classement.html`
- Pour OBS (source navigateur) : `https://lapapacorp.github.io/carte/classement.html?obs=12` (12 s par jeu)

## En 2027

1. Copie le dossier actuel dans `2026/` (archive).
2. Change l'année dans `js/config.js` **et** dans `supabase.sql` (ligne `v_edition`), puis relance le SQL.
3. Les scores 2026 restent dans la base, à part.

## Supprimer un score louche

Dans Supabase → SQL Editor :
```sql
delete from public.carte_records where pseudo = 'Pseudo' and jeu = 'runner';
```

## Site principal (lapapacorp.github.io)

Remplace `politique-confidentialite.html` et `mentions-legales.html` du site principal par les versions du dossier `site-principal` :
elles renvoient vers la page de confidentialité de la carte et ajoutent le lien « Carte de vœux & jeux » dans le pied de page.

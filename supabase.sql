-- =====================================================================
-- 🎮 CARTE PAPAJOUE : SCORES DES MINI-JEUX
-- À coller UNE fois dans Supabase → SQL Editor → New query → Run.
-- Les tables commencent par "carte_" pour ne pas gêner tes autres projets.
-- =====================================================================

-- 1. La liste des jeux, avec les scores possibles (anti-triche de base)
create table if not exists public.carte_jeux (
  id         text primary key,
  nom        text not null,
  sens       text not null check (sens in ('asc', 'desc')), -- desc = plus grand gagne, asc = plus petit gagne
  score_min  numeric not null,
  score_max  numeric not null
);

insert into public.carte_jeux (id, nom, sens, score_min, score_max) values
  ('runner',        'Runner des neiges',         'desc', 0,   100000),
  ('esquive',       'Esquive les boules',        'desc', 0,   3600),
  ('traineau',      'Renne volant',              'desc', 0,   2000),
  ('reflexe',       'Réflexe étoilé',            'asc',  120, 3000),
  ('cadeaux',       'Attrape-cadeaux',           'desc', 0,   20000),
  ('lutins',        'Tape-lutins',               'desc', 0,   2000),
  ('guirlande',     'Guirlande',                 'desc', 0,   277),
  ('casse',         'Casse-boules',              'desc', 0,   1000000),
  ('simon',         'Simon lumineux',            'desc', 0,   200),
  ('memory',        'Memory des fêtes – Facile', 'asc',  6,   3600),
  ('memory_moyen',  'Memory des fêtes – Moyen',  'asc',  8,   3600),
  ('memory_expert', 'Memory des fêtes – Expert', 'asc',  15,  3600),
  ('darwin',        'Darwin et les saucisses',   'desc', 0,   200000),
  ('invaders',      'L''invasion des emotes',    'desc', 0,   500000),
  -- v2 (nouvelles règles, scores remis à zéro ; les anciens restent en souvenir)
  ('runner2',       'Runner des neiges (v2)',    'desc', 0,   100000),
  ('lutins2',       'Tape-lutins (v2)',          'desc', 0,   3000),
  ('casse2',        'Casse-boules (v2)',         'desc', 0,   1000000),
  ('casse3',        'Casse-boules (v3)',         'desc', 0,   3000000),
  -- nouveaux jeux
  ('emote',         'L''emote commune',          'asc',  10,  3600),
  ('confettis',     'Pluie de confettis',        'desc', 0,   50000),
  ('peche',         'Papapêche (plus grosse prise, kg)', 'desc', 0, 400),
  ('sudoku',        'Papa-doku (niveau atteint)', 'desc', 0,  1000),
  ('chacun6',       'Chacun chez soi – Petit',   'asc',  2,   3600),
  ('chacun7',       'Chacun chez soi – Moyen',   'asc',  3,   3600),
  ('chacun8',       'Chacun chez soi – Difficile', 'asc', 4,  3600),
  ('chacun9',       'Chacun chez soi – Géant',   'asc',  5,   3600),
  ('aventure',      'Chacun chez soi – Aventure (niveau × 1000 + étoiles)', 'desc', 0, 200600),
  ('demineur_facile',    'Démineur – Facile',    'asc',  2,   3600),
  ('demineur_moyen',     'Démineur – Moyen',     'asc',  4,   3600),
  ('demineur_difficile', 'Démineur – Difficile', 'asc',  8,   3600),
  ('demineur_expert',    'Démineur – Expert',    'asc',  12,  3600)
on conflict (id) do update
  set nom = excluded.nom, sens = excluded.sens,
      score_min = excluded.score_min, score_max = excluded.score_max;

-- 2. Les records : UNE ligne par joueur, par jeu et par année
create table if not exists public.carte_records (
  edition  int  not null,
  jeu      text not null references public.carte_jeux(id),
  user_id  uuid not null references auth.users(id) on delete cascade,
  pseudo   text not null,
  score    numeric not null,
  parties  int  not null default 1,
  maj      timestamptz not null default now(),
  primary key (edition, jeu, user_id)
);

-- 3. Sécurité : tout le monde peut LIRE les classements,
--    mais personne ne peut écrire directement dans les tables.
alter table public.carte_jeux    enable row level security;
alter table public.carte_records enable row level security;

drop policy if exists "carte_jeux lecture"    on public.carte_jeux;
drop policy if exists "carte_records lecture" on public.carte_records;
create policy "carte_jeux lecture"    on public.carte_jeux    for select using (true);
create policy "carte_records lecture" on public.carte_records for select using (true);

-- 4. La SEULE porte d'entrée pour enregistrer un score.
--    Elle vérifie que la personne est connectée avec Twitch, que le score est possible,
--    prend le pseudo directement chez Twitch (impossible de se faire passer pour un autre)
--    et ne garde que le MEILLEUR score.
create or replace function public.carte_enregistrer_score(p_jeu text, p_score numeric)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edition int := 2026;          -- 📅 à changer en 2027 (avec js/config.js)
  v_uid     uuid := auth.uid();
  v_jeu     public.carte_jeux%rowtype;
  v_pseudo  text;
  v_ancien  numeric;
  v_record  boolean := false;
begin
  if v_uid is null then
    raise exception 'Il faut être connecté pour enregistrer un score';
  end if;

  select * into v_jeu from public.carte_jeux where id = p_jeu;
  if not found then
    raise exception 'Jeu inconnu';
  end if;
  if p_score is null or p_score < v_jeu.score_min or p_score > v_jeu.score_max then
    raise exception 'Score impossible';
  end if;

  select coalesce(
           raw_user_meta_data->>'nickname',
           raw_user_meta_data->>'full_name',
           raw_user_meta_data->>'name',
           raw_user_meta_data->>'preferred_username',
           raw_user_meta_data->>'user_name',
           'Viewer')
    into v_pseudo
    from auth.users where id = v_uid;

  select score into v_ancien
    from public.carte_records
   where edition = v_edition and jeu = p_jeu and user_id = v_uid;

  if v_ancien is null
     or (v_jeu.sens = 'desc' and p_score > v_ancien)
     or (v_jeu.sens = 'asc'  and p_score < v_ancien) then
    insert into public.carte_records (edition, jeu, user_id, pseudo, score)
    values (v_edition, p_jeu, v_uid, v_pseudo, p_score)
    on conflict (edition, jeu, user_id) do update
      set score = excluded.score, pseudo = excluded.pseudo,
          parties = carte_records.parties + 1, maj = now();
    v_record := true;
  else
    update public.carte_records
       set parties = parties + 1, pseudo = v_pseudo
     where edition = v_edition and jeu = p_jeu and user_id = v_uid;
  end if;

  return json_build_object(
    'record',   v_record,
    'meilleur', case when v_record then p_score else v_ancien end
  );
end;
$$;

revoke all on function public.carte_enregistrer_score(text, numeric) from public, anon;
grant execute on function public.carte_enregistrer_score(text, numeric) to authenticated;

-- 🧹 Pour supprimer un score louche (à lancer à la main) :
-- delete from public.carte_records where pseudo = 'PseudoDuTricheur' and jeu = 'runner';

-- =====================================================================
-- 🎣 PAPAPÊCHE : la sauvegarde de chaque joueur (pièces, matériel, carnet)
-- =====================================================================
create table if not exists public.carte_peche (
  user_id  uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  donnees  jsonb not null,
  maj      timestamptz not null default now(),
  -- garde-fou anti-triche grossière : pas plus de 10 millions de pièces
  constraint carte_peche_pieces_ok check (coalesce((donnees->>'pieces')::numeric, 0) between 0 and 10000000)
);
alter table public.carte_peche enable row level security;
drop policy if exists "carte_peche lire la sienne"   on public.carte_peche;
drop policy if exists "carte_peche creer la sienne"  on public.carte_peche;
drop policy if exists "carte_peche modifier la sienne" on public.carte_peche;
create policy "carte_peche lire la sienne"     on public.carte_peche for select using (auth.uid() = user_id);
create policy "carte_peche creer la sienne"    on public.carte_peche for insert with check (auth.uid() = user_id);
create policy "carte_peche modifier la sienne" on public.carte_peche for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =====================================================================
-- 🔒 Les testeurs : qui peut jouer aux jeux en version test (Papapêche…)
-- Ajoute un pseudo Twitch (en minuscules ou pas, peu importe) dans la table
-- « carte_testeurs » via le Table Editor de Supabase : la personne entre
-- directement dès qu'elle est connectée avec Twitch.
-- La liste reste privée : personne ne peut la lire depuis le site,
-- on peut seulement demander « est-ce que MOI je suis testeur ? ».
-- =====================================================================
create table if not exists public.carte_testeurs (
  pseudo text primary key,
  note   text,
  ajoute timestamptz not null default now()
);
alter table public.carte_testeurs enable row level security;
-- (aucune règle de lecture : la table n'est pas lisible depuis le site)

-- (la fonction carte_est_testeur est définie plus bas, avec les VIP)

insert into public.carte_testeurs (pseudo, note) values ('papajoue', 'le patron') on conflict do nothing;

-- =====================================================================
-- ⭐ SUBS & 💎 VIP de la chaîne Papajoue
-- Juste après la connexion Twitch, le site envoie le « jeton » prêté par Twitch
-- à la fonction carte_verifier_statut. Supabase le montre à Twitch (extension http)
-- pour vérifier : 1) que c'est bien la bonne personne, 2) si elle est abonnée.
-- Quand c'est le streamer qui se connecte (bouton « mettre à jour les VIP »),
-- la fonction récupère aussi la liste de ses VIP.
-- Le jeton n'est JAMAIS enregistré.
-- =====================================================================
create extension if not exists http with schema extensions;

create table if not exists public.carte_statuts (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  twitch_id  text,
  pseudo     text,
  sub        boolean not null default false,
  sub_niveau text,
  maj        timestamptz not null default now()
);
alter table public.carte_statuts enable row level security;
drop policy if exists "carte_statuts lire le sien" on public.carte_statuts;
create policy "carte_statuts lire le sien" on public.carte_statuts for select using (auth.uid() = user_id);

create table if not exists public.carte_vips (
  twitch_id text primary key,
  pseudo    text,
  maj       timestamptz not null default now()
);
alter table public.carte_vips enable row level security;
-- (aucune règle de lecture : la liste des VIP reste privée)

-- petit outil : un appel GET à l'API Twitch (réservé aux fonctions ci-dessous)
create or replace function public.carte_twitch_get(p_url text, p_token text, p_client text)
returns extensions.http_response
language sql
security definer
set search_path = public, extensions
as $$
  select extensions.http((
    'GET', p_url,
    array[extensions.http_header('Authorization', 'Bearer ' || p_token), extensions.http_header('Client-Id', p_client)],
    null, null
  )::extensions.http_request);
$$;
revoke all on function public.carte_twitch_get(text, text, text) from public, anon, authenticated;

create or replace function public.carte_verifier_statut(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid     uuid := auth.uid();
  v_twitch  text;
  r         extensions.http_response;
  v         jsonb;
  d         jsonb;
  v_client  text;
  v_login   text;
  v_user    text;
  v_scopes  jsonb;
  v_chaine  text;
  v_sub     boolean := false;
  v_niveau  text;
  v_vip     boolean;
  v_nb      int := 0;
  v_curseur text;
  v_ok      boolean := true;
begin
  if v_uid is null or p_token is null or length(p_token) < 10 then
    return jsonb_build_object('ok', false, 'raison', 'pas connecté');
  end if;
  select coalesce(raw_user_meta_data->>'provider_id', raw_user_meta_data->>'sub') into v_twitch
  from auth.users where id = v_uid;

  -- 1) le jeton est-il valable, et appartient-il bien à la personne connectée ?
  r := extensions.http(('GET', 'https://id.twitch.tv/oauth2/validate',
        array[extensions.http_header('Authorization', 'OAuth ' || p_token)], null, null)::extensions.http_request);
  if r.status <> 200 then return jsonb_build_object('ok', false, 'raison', 'jeton refusé'); end if;
  v := r.content::jsonb;
  v_client := v->>'client_id';
  v_login  := lower(v->>'login');
  v_user   := v->>'user_id';
  v_scopes := coalesce(v->'scopes', '[]'::jsonb);
  if v_user is distinct from v_twitch then return jsonb_build_object('ok', false, 'raison', 'mauvais compte'); end if;

  -- 2) l'identifiant Twitch de la chaîne Papajoue
  if v_login = 'papajoue' then
    v_chaine := v_user;
  else
    r := public.carte_twitch_get('https://api.twitch.tv/helix/users?login=papajoue', p_token, v_client);
    if r.status = 200 then v_chaine := (r.content::jsonb)->'data'->0->>'id'; end if;
  end if;

  -- 3) abonné ? (200 = oui, 404 = non)
  if v_scopes ? 'user:read:subscriptions' and v_chaine is not null and v_user <> v_chaine then
    r := public.carte_twitch_get('https://api.twitch.tv/helix/subscriptions/user?broadcaster_id=' || v_chaine || '&user_id=' || v_user, p_token, v_client);
    if r.status = 200 then
      v_sub := true;
      v_niveau := (r.content::jsonb)->'data'->0->>'tier';
    end if;
  end if;
  insert into public.carte_statuts (user_id, twitch_id, pseudo, sub, sub_niveau, maj)
  values (v_uid, v_user, v_login, v_sub, v_niveau, now())
  on conflict (user_id) do update set twitch_id = excluded.twitch_id, pseudo = excluded.pseudo,
    sub = excluded.sub, sub_niveau = excluded.sub_niveau, maj = now();

  -- 4) le streamer : on remet à jour la liste de ses VIP (seulement si tout s'est bien passé)
  if v_login = 'papajoue' and v_scopes ? 'channel:read:vips' then
    loop
      r := public.carte_twitch_get('https://api.twitch.tv/helix/channels/vips?first=100&broadcaster_id=' || v_user
            || coalesce('&after=' || v_curseur, ''), p_token, v_client);
      if r.status <> 200 then v_ok := false; exit; end if;
      d := r.content::jsonb;
      insert into public.carte_vips (twitch_id, pseudo, maj)
      select e->>'user_id', e->>'user_login', now() from jsonb_array_elements(d->'data') e
      on conflict (twitch_id) do update set pseudo = excluded.pseudo, maj = now();
      v_nb := v_nb + jsonb_array_length(d->'data');
      v_curseur := nullif(d->'pagination'->>'cursor', '');
      exit when v_curseur is null;
    end loop;
    -- ceux qui ne sont plus VIP sortent de la liste
    if v_ok then delete from public.carte_vips where maj < now(); end if;
  end if;

  select exists (select 1 from public.carte_vips where twitch_id = v_user) into v_vip;
  return jsonb_build_object('ok', true, 'sub', v_sub, 'niveau', v_niveau, 'vip', v_vip,
    'streamer', v_login = 'papajoue', 'vips', case when v_login = 'papajoue' then v_nb end);
end;
$$;
revoke all on function public.carte_verifier_statut(text) from public, anon;
grant execute on function public.carte_verifier_statut(text) to authenticated;

-- le statut connu (sans repasser par Twitch), pour les visites suivantes
create or replace function public.carte_mon_statut()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'sub', coalesce((select s.sub from public.carte_statuts s where s.user_id = auth.uid()), false),
    'vip', exists (select 1 from public.carte_vips v join auth.users u on u.id = auth.uid()
                   where v.twitch_id = coalesce(u.raw_user_meta_data->>'provider_id', u.raw_user_meta_data->>'sub')),
    'streamer', exists (select 1 from auth.users u where u.id = auth.uid()
                   and lower(coalesce(u.raw_user_meta_data->>'nickname', u.raw_user_meta_data->>'name', '')) = 'papajoue')
  );
$$;
revoke all on function public.carte_mon_statut() from public, anon;
grant execute on function public.carte_mon_statut() to authenticated;

-- 🔒 les testeurs = la liste manuelle + tous les VIP + le streamer
create or replace function public.carte_est_testeur()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid() and (
      exists (select 1 from public.carte_testeurs t where lower(t.pseudo) in (
        lower(coalesce(u.raw_user_meta_data->>'nickname', '')),
        lower(coalesce(u.raw_user_meta_data->>'name', '')),
        lower(coalesce(u.raw_user_meta_data->>'preferred_username', '')),
        lower(coalesce(u.raw_user_meta_data->>'full_name', '')),
        lower(coalesce(u.raw_user_meta_data->>'slug', ''))))
      or exists (select 1 from public.carte_vips v
        where v.twitch_id = coalesce(u.raw_user_meta_data->>'provider_id', u.raw_user_meta_data->>'sub'))
    )
  );
$$;
revoke all on function public.carte_est_testeur() from public;
grant execute on function public.carte_est_testeur() to authenticated;

-- =====================================================================
-- 🧑‍🎨 LES AVATARS : public en lecture (pour afficher les têtes dans les classements),
-- chacun ne modifie que le sien.
-- =====================================================================
create table if not exists public.carte_avatars (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pseudo  text,
  avatar  jsonb not null,
  maj     timestamptz not null default now(),
  constraint carte_avatars_taille check (length(avatar::text) < 2000)
);
alter table public.carte_avatars enable row level security;
drop policy if exists "carte_avatars lecture publique" on public.carte_avatars;
drop policy if exists "carte_avatars creer le sien"    on public.carte_avatars;
drop policy if exists "carte_avatars modifier le sien" on public.carte_avatars;
create policy "carte_avatars lecture publique" on public.carte_avatars for select using (true);
create policy "carte_avatars creer le sien"    on public.carte_avatars for insert with check (auth.uid() = user_id);
create policy "carte_avatars modifier le sien" on public.carte_avatars for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =====================================================================
-- 💸 PAPAMOULA : la monnaie du bot StreamElements de Papajoue
-- Le jeton secret StreamElements (JWT) est rangé dans une table que PERSONNE
-- ne peut lire depuis le site : seules les fonctions ci-dessous s'en servent.
-- Le prix de chaque article est fixé ICI (côté serveur) : le site ne peut pas tricher.
-- =====================================================================
create table if not exists public.carte_secrets (
  cle    text primary key,
  valeur text not null
);
alter table public.carte_secrets enable row level security;     -- aucune règle = aucune lecture depuis le site
revoke all on table public.carte_secrets from anon, authenticated;

-- le catalogue : prix en papamoula, et « exclusif » = on ne peut l'acheter qu'en papamoula
create table if not exists public.carte_pm_articles (
  rayon    text not null,          -- 'avatar' ou 'peche-canne', 'peche-fil', 'peche-hamecon', 'peche-equipement', 'peche-bouchon', 'peche-zone'
  article  text not null,
  prix     bigint not null check (prix > 0),
  exclusif boolean not null default false,
  primary key (rayon, article)
);
alter table public.carte_pm_articles enable row level security;
drop policy if exists "carte_pm_articles lecture" on public.carte_pm_articles;
create policy "carte_pm_articles lecture" on public.carte_pm_articles for select using (true);

-- ce que chacun a acheté en papamoula (une seule fois par article)
create table if not exists public.carte_pm_achats (
  id       bigserial primary key,
  user_id  uuid not null references auth.users(id) on delete cascade,
  login    text not null,
  rayon    text not null,
  article  text not null,
  prix     bigint not null,
  quand    timestamptz not null default now(),
  unique (user_id, rayon, article)
);
alter table public.carte_pm_achats enable row level security;
drop policy if exists "carte_pm_achats lire les siens" on public.carte_pm_achats;
create policy "carte_pm_achats lire les siens" on public.carte_pm_achats for select using (auth.uid() = user_id);

-- appel à l'API StreamElements avec le jeton secret (interdit au site)
create or replace function public.carte_se(p_methode text, p_chemin text)
returns extensions.http_response
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_jwt text;
begin
  select valeur into v_jwt from public.carte_secrets where cle = 'streamelements_jwt';
  if v_jwt is null then raise exception 'jeton StreamElements absent'; end if;
  return extensions.http((
    p_methode, 'https://api.streamelements.com/kappa/v2/' || p_chemin,
    array[extensions.http_header('Authorization', 'Bearer ' || trim(v_jwt)), extensions.http_header('Accept', 'application/json'), extensions.http_header('User-Agent', 'PapArcade/1.0 (carte Papajoue)')],
    case when p_methode = 'GET' then null else 'application/json' end,
    case when p_methode = 'GET' then null else '{}' end
  )::extensions.http_request);
end $$;
revoke all on function public.carte_se(text, text) from public, anon, authenticated;

-- le pseudo Twitch (login) de la personne connectée
create or replace function public.carte_pm_login()
returns text
language sql
security definer
set search_path = public
as $$
  select lower(coalesce(
    (select s.pseudo from public.carte_statuts s where s.user_id = auth.uid()),
    (select coalesce(u.raw_user_meta_data->>'slug', u.raw_user_meta_data->>'nickname', u.raw_user_meta_data->>'name') from auth.users u where u.id = auth.uid())
  ));
$$;
revoke all on function public.carte_pm_login() from public, anon, authenticated;

-- 💸 mon solde de papamoula
create or replace function public.carte_papamoula_solde()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_login text := public.carte_pm_login(); v_canal text; r extensions.http_response;
begin
  if auth.uid() is null or v_login is null then return jsonb_build_object('ok', false, 'erreur', 'pas_connecte'); end if;
  select valeur into v_canal from public.carte_secrets where cle = 'streamelements_canal';
  r := public.carte_se('GET', 'points/' || trim(v_canal) || '/' || v_login);
  if r.status = 404 then return jsonb_build_object('ok', true, 'solde', 0, 'login', v_login); end if;
  if r.status <> 200 then return jsonb_build_object('ok', false, 'erreur', 'streamelements_' || r.status); end if;
  return jsonb_build_object('ok', true, 'solde', coalesce((r.content::jsonb->>'points')::bigint, 0), 'login', v_login);
end $$;
revoke all on function public.carte_papamoula_solde() from public, anon;
grant execute on function public.carte_papamoula_solde() to authenticated;

-- 🛍️ acheter un article en papamoula : on vérifie le solde, on retire les points chez StreamElements, on note l'achat
create or replace function public.carte_papamoula_acheter(p_rayon text, p_article text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid(); v_login text := public.carte_pm_login(); v_canal text;
  v_prix bigint; v_solde bigint; r extensions.http_response;
begin
  if v_uid is null or v_login is null then return jsonb_build_object('ok', false, 'erreur', 'pas_connecte'); end if;
  select prix into v_prix from public.carte_pm_articles where rayon = p_rayon and article = p_article;
  if v_prix is null then return jsonb_build_object('ok', false, 'erreur', 'article_inconnu'); end if;
  perform pg_advisory_xact_lock(hashtext('papamoula:' || v_login));   -- deux achats en même temps : l'un attend l'autre
  if exists (select 1 from public.carte_pm_achats where user_id = v_uid and rayon = p_rayon and article = p_article) then
    return jsonb_build_object('ok', false, 'erreur', 'deja_achete');
  end if;
  select valeur into v_canal from public.carte_secrets where cle = 'streamelements_canal';
  r := public.carte_se('GET', 'points/' || trim(v_canal) || '/' || v_login);
  if r.status <> 200 then return jsonb_build_object('ok', false, 'erreur', 'streamelements_' || r.status); end if;
  v_solde := coalesce((r.content::jsonb->>'points')::bigint, 0);
  if v_solde < v_prix then return jsonb_build_object('ok', false, 'erreur', 'pas_assez', 'solde', v_solde, 'prix', v_prix); end if;
  r := public.carte_se('PUT', 'points/' || trim(v_canal) || '/' || v_login || '/' || (-v_prix)::text);
  if r.status <> 200 then return jsonb_build_object('ok', false, 'erreur', 'retrait_refuse_' || r.status); end if;
  insert into public.carte_pm_achats (user_id, login, rayon, article, prix) values (v_uid, v_login, p_rayon, p_article, v_prix);
  return jsonb_build_object('ok', true, 'solde', v_solde - v_prix, 'prix', v_prix);
exception when others then
  return jsonb_build_object('ok', false, 'erreur', 'serveur', 'detail', left(sqlerrm, 160));
end $$;
revoke all on function public.carte_papamoula_acheter(text, text) from public, anon;
grant execute on function public.carte_papamoula_acheter(text, text) to authenticated;

-- 🔥 LE FEU DE CAMP : petites actions payées en papamoula (on peut les refaire autant qu'on veut)
create or replace function public.carte_papamoula_depenser(p_article text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid(); v_login text := public.carte_pm_login(); v_canal text;
  v_prix bigint; v_solde bigint; r extensions.http_response;
begin
  if v_uid is null or v_login is null then return jsonb_build_object('ok', false, 'erreur', 'pas_connecte'); end if;
  select prix into v_prix from public.carte_pm_articles where rayon = 'feu' and article = p_article;
  if v_prix is null then return jsonb_build_object('ok', false, 'erreur', 'article_inconnu'); end if;
  if v_prix = 0 then return jsonb_build_object('ok', true, 'prix', 0); end if;
  perform pg_advisory_xact_lock(hashtext('papamoula:' || v_login));
  select valeur into v_canal from public.carte_secrets where cle = 'streamelements_canal';
  r := public.carte_se('GET', 'points/' || trim(v_canal) || '/' || v_login);
  if r.status <> 200 then return jsonb_build_object('ok', false, 'erreur', 'streamelements_' || r.status); end if;
  v_solde := coalesce((r.content::jsonb->>'points')::bigint, 0);
  if v_solde < v_prix then return jsonb_build_object('ok', false, 'erreur', 'pas_assez', 'solde', v_solde, 'prix', v_prix); end if;
  r := public.carte_se('PUT', 'points/' || trim(v_canal) || '/' || v_login || '/' || (-v_prix)::text);
  if r.status <> 200 then return jsonb_build_object('ok', false, 'erreur', 'retrait_refuse_' || r.status); end if;
  return jsonb_build_object('ok', true, 'solde', v_solde - v_prix, 'prix', v_prix);
exception when others then
  return jsonb_build_object('ok', false, 'erreur', 'serveur', 'detail', left(sqlerrm, 160));
end $$;
revoke all on function public.carte_papamoula_depenser(text) from public, anon;
grant execute on function public.carte_papamoula_depenser(text) to authenticated;
-- le catalogue (prix en papamoula). Relancer ce bloc remet les prix à jour.
insert into public.carte_pm_articles (rayon, article, prix, exclusif) values
  ('avatar', 'casquette', 7500, false),
  ('avatar', 'bob', 12500, false),
  ('avatar', 'paille', 17500, false),
  ('avatar', 'bonnet', 20000, false),
  ('avatar', 'casque', 30000, false),
  ('avatar', 'couronne', 125000, false),
  ('avatar', 'sweat', 10000, false),
  ('avatar', 'salopette', 15000, false),
  ('avatar', 'gilet', 25000, false),
  ('avatar', 'pullnoel', 22500, false),
  ('avatar', 'costume', 45000, false),
  ('avatar', 'echarpe', 7500, false),
  ('avatar', 'noeud', 10000, false),
  ('avatar', 'bandana', 10000, false),
  ('avatar', 'chat', 17500, false),
  ('avatar', 'toque', 20000, false),
  ('avatar', 'cowboy', 25000, false),
  ('avatar', 'hautdeforme', 35000, false),
  ('avatar', 'pirate', 40000, false),
  ('avatar', 'viking', 45000, false),
  ('avatar', 'sorcier', 60000, false),
  ('avatar', 'mariniere', 12500, false),
  ('avatar', 'carreaux', 15000, false),
  ('avatar', 'maillot', 17500, false),
  ('avatar', 'hawaienne', 20000, false),
  ('avatar', 'doudoune', 25000, false),
  ('avatar', 'cuir', 35000, false),
  ('avatar', 'short', 7500, false),
  ('avatar', 'jogging', 10000, false),
  ('avatar', 'jean', 12500, false),
  ('avatar', 'cargo', 15000, false),
  ('avatar', 'ski', 20000, false),
  ('avatar', 'kilt', 25000, false),
  ('avatar', 'lutin', 45000, false),
  ('avatar', 'plongeur', 50000, false),
  ('avatar', 'perenoel', 60000, false),
  ('avatar', 'astronaute', 75000, false),
  ('avatar', 'chevalier', 90000, false),
  ('avatar', 'magicien', 100000, false),
  ('avatar', 'montre', 10000, false),
  ('avatar', 'gants', 10000, false),
  ('avatar', 'tasse', 12500, false),
  ('avatar', 'sucredorge', 12500, false),
  ('avatar', 'manette', 20000, false),
  ('avatar', 'lanterne', 25000, false),
  ('avatar', 'canne', 30000, false),
  ('avatar', 'epee', 45000, false),
  ('avatar', 'baguette', 60000, false),
  ('avatar', 'sacados', 15000, false),
  ('avatar', 'cape', 40000, false),
  ('avatar', 'ailes', 75000, false),
  ('avatar', 'collier', 12500, false),
  ('avatar', 'medaille', 30000, false),
  ('avatar', 'melon', 30000, false),
  ('avatar', 'fleurs', 20000, false),
  ('avatar', 'champi', 25000, false),
  ('avatar', 'antennes', 22500, false),
  ('avatar', 'ours', 27500, false),
  ('avatar', 'tshirtpixel', 10000, false),
  ('avatar', 'kimono', 35000, false),
  ('avatar', 'tutu', 17500, false),
  ('avatar', 'ninja', 75000, false),
  ('avatar', 'pyjama', 30000, false),
  ('avatar', 'ballon', 15000, false),
  ('avatar', 'parapluie', 20000, false),
  ('avatar', 'bouquet', 17500, false),
  ('avatar', 'pizza', 10000, false),
  ('avatar', 'bouclier', 40000, false),
  ('avatar', 'bandanacou', 10000, false),
  ('avatar', 'casquecou', 15000, false),
  ('avatar', 'sucette', 500, true),
  ('avatar', 'noeudpap', 500, true),
  ('avatar', 'helice', 500, true),
  ('avatar', 'peluche', 2000, true),
  ('avatar', 'drapeau', 2000, true),
  ('avatar', 'lauriers', 2000, true),
  ('avatar', 'sabrelaser', 5000, true),
  ('avatar', 'echarpearc', 5000, true),
  ('avatar', 'bonnetpj', 5000, true),
  ('avatar', 'aureole', 150000, true),
  ('avatar', 'dragon', 300000, true),
  ('avatar', 'diademe', 400000, true),
  ('avatar', 'papajoue', 100000, true),
  ('avatar', 'armuredor', 800000, true),
  ('avatar', 'ange', 400000, true),
  ('avatar', 'armuredemon', 200000, true),
  ('avatar', 'armuredemonv', 200000, true),
  ('avatar', 'armurerose', 200000, true),
  ('avatar', 'sceptre', 200000, true),
  ('avatar', 'epeefeu', 450000, true),
  ('avatar', 'hermine', 250000, true),
  ('avatar', 'angeailes', 350000, true),
  ('avatar', 'dragonailes', 600000, true),
  ('avatar', 'bebedragon', 150000, true),
  ('avatar', 'darwin', 200000, true),
  ('avatar', 'casqueneon', 120000, true),
  ('avatar', 'cornelicorne', 200000, true),
  ('avatar', 'cornesdiable', 150000, true),
  ('avatar', 'pulllicorne', 120000, true),
  ('avatar', 'paillettes', 180000, true),
  ('avatar', 'pantpaillettes', 150000, true),
  ('avatar', 'princesse', 300000, true),
  ('avatar', 'dino', 350000, true),
  ('avatar', 'smokingor', 500000, true),
  ('avatar', 'guitare', 250000, true),
  ('avatar', 'micro', 180000, true),
  ('avatar', 'papillon', 400000, true),
  ('avatar', 'jetpack', 700000, true),
  ('avatar', 'collieror', 200000, true),
  ('avatar', 'chatroux', 80000, true),
  ('avatar', 'hibou', 60000, true),
  ('avatar', 'minilicorne', 120000, true),
  ('avatar', 'lapin', 25000, true),
  ('avatar', 'cochondinde', 25000, true),
  ('avatar', 'perroquet', 40000, true),
  ('avatar', 'argent', 250000, true),
  ('avatar', 'arcenciel', 250000, true),
  ('avatar', 'licorne', 300000, true),
  ('avatar', 'neige', 200000, true),
  ('avatar', 'galaxie', 400000, true),
  ('avatar', 'feu', 450000, true),
  ('peche-canne', 'branche', 3000, false),
  ('peche-canne', 'bambou', 10000, false),
  ('peche-canne', 'fibre', 30000, false),
  ('peche-canne', 'carbone', 90000, false),
  ('peche-canne', 'mer', 275000, false),
  ('peche-canne', 'legende', 750000, false),
  ('peche-canne', 'papajoue', 1200000, true),
  ('peche-fil', 'nylon18', 4000, false),
  ('peche-fil', 'nylon25', 15000, false),
  ('peche-fil', 'nylon35', 45000, false),
  ('peche-fil', 'tresse', 125000, false),
  ('peche-fil', 'acier', 300000, false),
  ('peche-fil', 'legende', 650000, false),
  ('peche-hamecon', 'petit', 2500, false),
  ('peche-hamecon', 'moyen', 7500, false),
  ('peche-hamecon', 'gros', 25000, false),
  ('peche-hamecon', 'triple', 60000, false),
  ('peche-hamecon', 'mer', 150000, false),
  ('peche-hamecon', 'legende', 600000, false),
  ('peche-equipement', 'montre', 75000, false),
  ('peche-equipement', 'cire', 60000, false),
  ('peche-bouchon', 'fluo', 12500, false),
  ('peche-bouchon', 'citrouille', 12500, false),
  ('peche-bouchon', 'sucredorge', 15000, false),
  ('peche-bouchon', 'champignon', 15000, false),
  ('peche-bouchon', 'canard', 17500, false),
  ('peche-bouchon', 'plumepaon', 22500, false),
  ('peche-bouchon', 'etoile', 30000, false),
  ('peche-bouchon', 'cristal', 45000, false),
  ('peche-bouchon', 'arcenciel', 50000, true),
  ('peche-bouchon', 'diamant', 80000, true),
  ('peche-bouchon', 'couronne', 150000, true),
  ('peche-bouchon', 'coeur', 40000, true),
  ('peche-bouchon', 'bulle', 60000, true),
  ('peche-bouchon', 'lune', 100000, true),
  ('peche-bouchon', 'fusee', 200000, true),
  ('peche-zone', 'etang', 12500, false),
  ('peche-zone', 'jardin', 25000, false),
  ('peche-zone', 'riviere', 40000, false),
  ('peche-zone', 'lac', 100000, false),
  ('peche-zone', 'egouts', 150000, false),
  ('peche-zone', 'plage', 200000, false),
  ('peche-zone', 'grotte', 350000, false),
  ('peche-zone', 'large', 450000, false),
  ('peche-zone', 'glace', 750000, false),
  ('peche-ligne', 'roseneon', 40000, true),
  ('peche-ligne', 'or', 60000, true),
  ('peche-ligne', 'lumineuse', 90000, true),
  ('peche-ligne', 'arcenciel', 120000, true),
  ('borne', 'bois', 50000, true),
  ('borne', 'givree', 60000, true),
  ('borne', 'rougenoir', 75000, true),
  ('borne', 'vertblanc', 75000, true),
  ('borne', 'bleucosmique', 75000, true),
  ('borne', 'jaunelectrique', 75000, true),
  ('borne', 'bonbon', 90000, true),
  ('borne', 'noire', 100000, true),
  ('borne', 'synthwave', 120000, true),
  ('borne', 'licorne', 150000, true),
  ('borne', 'doree', 200000, true)
on conflict (rayon, article) do update set prix = excluded.prix, exclusif = excluded.exclusif;

-- ⚠️ À FAIRE UNE SEULE FOIS, À LA MAIN, dans l'éditeur SQL de Supabase (ne le mets JAMAIS dans le site) :
--   remplace les deux textes entre guillemets par ton ID de compte et ton jeton JWT StreamElements,
--   puis lance seulement ces deux lignes (retire les deux tirets du début de chaque ligne).
-- insert into public.carte_secrets (cle, valeur) values ('streamelements_canal', 'TON_ID_DE_COMPTE') on conflict (cle) do update set valeur = excluded.valeur;
-- insert into public.carte_secrets (cle, valeur) values ('streamelements_jwt', 'TON_JETON_JWT') on conflict (cle) do update set valeur = excluded.valeur;

-- 🔥 les prix des actions du feu de camp (papamoula). Les actions gratuites (coucou, cœurs, danse, pfc, tente) ne sont pas dans la table.
-- Relancer ce bloc remet les prix à jour.
insert into public.carte_pm_articles (rayon, article, prix, exclusif) values
  ('feu', 'confettis', 10, false), ('feu', 'prout', 20, false), ('feu', 'feu', 30, false), ('feu', 'chamallow', 50, false)
on conflict (rayon, article) do update set prix = excluded.prix, exclusif = excluded.exclusif;

-- l'API de Supabase relit la liste des fonctions (sinon « Could not find the function » pendant quelques minutes)
notify pgrst, 'reload schema';

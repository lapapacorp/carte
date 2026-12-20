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
  ('traineau',      'Traîneau volant',           'desc', 0,   2000),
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
  ('invaders',      'L''invasion des emotes',    'desc', 0,   500000)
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

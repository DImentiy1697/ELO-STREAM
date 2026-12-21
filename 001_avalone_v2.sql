-- AVALONE ELO v2 migration. Run in Supabase SQL Editor.
-- Uses existing public.players / public.guilds / public.matches / public.rating_history where present.

create extension if not exists pgcrypto;

alter table public.players
  add column if not exists game_id text,
  add column if not exists wins integer not null default 0,
  add column if not exists losses integer not null default 0,
  add column if not exists elo integer not null default 1000,
  add column if not exists guild_id uuid;

alter table public.guilds
  add column if not exists tag text,
  add column if not exists elo integer not null default 1000;

alter table public.matches
  add column if not exists elo_change integer not null default 0,
  add column if not exists created_by uuid references auth.users(id);

create table if not exists public.rating_history (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  match_id uuid references public.matches(id) on delete cascade,
  old_elo integer not null,
  new_elo integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.avalone_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname='players_guild_id_fkey') then
    alter table public.players add constraint players_guild_id_fkey
      foreign key (guild_id) references public.guilds(id) on delete set null;
  end if;
end $$;

alter table public.players enable row level security;
alter table public.guilds enable row level security;
alter table public.matches enable row level security;
alter table public.rating_history enable row level security;
alter table public.avalone_audit_log enable row level security;


-- Remove legacy policies from the previous prototype so permissive old rules
-- cannot accidentally override the v2 access model.
do $$
declare pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname='public'
      and tablename in ('players','guilds','matches','rating_history','avalone_audit_log')
  loop
    execute format('drop policy if exists %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end $$;

create policy "public read players" on public.players for select using (true);
create policy "public read guilds" on public.guilds for select using (true);
create policy "public read matches" on public.matches for select using (true);
create policy "authenticated manage players" on public.players for all to authenticated using (true) with check (true);
create policy "authenticated manage guilds" on public.guilds for all to authenticated using (true) with check (true);
create policy "authenticated read history" on public.rating_history for select to authenticated using (true);
create policy "authenticated read audit" on public.avalone_audit_log for select to authenticated using (true);

-- All Elo changes happen atomically in this function. The browser cannot partially update a match.
create or replace function public.submit_match(
  p_player1 uuid,
  p_player2 uuid,
  p_winner uuid,
  p_score1 integer default 1,
  p_score2 integer default 0
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_p1 public.players%rowtype;
  v_p2 public.players%rowtype;
  v_winner public.players%rowtype;
  v_match_id uuid;
  v_change integer;
  v_new1 integer;
  v_new2 integer;
  v_expected numeric;
begin
  if auth.uid() is null then raise exception 'Требуется авторизация'; end if;
  if p_player1 = p_player2 then raise exception 'Нужно выбрать двух разных игроков'; end if;
  if p_winner not in (p_player1, p_player2) then raise exception 'Победитель должен быть одним из участников'; end if;
  if p_score1 < 0 or p_score2 < 0 then raise exception 'Счёт не может быть отрицательным'; end if;

  select * into v_p1 from public.players where id=p_player1 for update;
  select * into v_p2 from public.players where id=p_player2 for update;
  if v_p1.id is null or v_p2.id is null then raise exception 'Игрок не найден'; end if;

  if p_winner = p_player1 then
    v_expected := 1 / (1 + power(10::numeric, (v_p2.elo-v_p1.elo)::numeric / 400));
  else
    v_expected := 1 / (1 + power(10::numeric, (v_p1.elo-v_p2.elo)::numeric / 400));
  end if;
  v_change := greatest(1, round(32 * (1-v_expected))::integer);

  if p_winner = p_player1 then
    v_new1 := v_p1.elo + v_change;
    v_new2 := greatest(0, v_p2.elo-v_change);
  else
    v_new1 := greatest(0, v_p1.elo-v_change);
    v_new2 := v_p2.elo + v_change;
  end if;

  insert into public.matches(player1_id,player2_id,winner_id,score1,score2,elo_change,created_by)
  values(p_player1,p_player2,p_winner,p_score1,p_score2,v_change,auth.uid())
  returning id into v_match_id;

  update public.players set elo=v_new1,
    wins=wins + case when id=p_winner then 1 else 0 end,
    losses=losses + case when id<>p_winner then 1 else 0 end
  where id=p_player1;
  update public.players set elo=v_new2,
    wins=wins + case when id=p_winner then 1 else 0 end,
    losses=losses + case when id<>p_winner then 1 else 0 end
  where id=p_player2;

  insert into public.rating_history(player_id,match_id,old_elo,new_elo)
  values (p_player1,v_match_id,v_p1.elo,v_new1),(p_player2,v_match_id,v_p2.elo,v_new2);

  insert into public.avalone_audit_log(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'submit_match','match',v_match_id,jsonb_build_object(
    'player1',p_player1,'player2',p_player2,'winner',p_winner,
    'old_elo_1',v_p1.elo,'new_elo_1',v_new1,'old_elo_2',v_p2.elo,'new_elo_2',v_new2
  ));

  return jsonb_build_object('match_id',v_match_id,'elo_change',v_change,'player1_new_elo',v_new1,'player2_new_elo',v_new2);
end;
$$;

revoke all on function public.submit_match(uuid,uuid,uuid,integer,integer) from public;
grant execute on function public.submit_match(uuid,uuid,uuid,integer,integer) to authenticated;

-- Enable Realtime for live public ranking refreshes (safe to run more than once).
do $$ begin
  alter publication supabase_realtime add table public.players;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.guilds;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null; when undefined_object then null; end $$;

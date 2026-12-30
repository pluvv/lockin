create table if not exists public.lockin_duel_rooms (id uuid primary key default gen_random_uuid(), invite_code text not null unique, created_at timestamptz not null default now());
create table if not exists public.lockin_duel_players (id uuid primary key default gen_random_uuid(), room_id uuid not null references public.lockin_duel_rooms(id) on delete cascade, player_token uuid not null unique, display_name text not null, score integer not null default 0 check(score between 0 and 100), tasks_done integer not null default 0 check(tasks_done >= 0), tasks_total integer not null default 0 check(tasks_total >= 0), updated_at timestamptz not null default now());
create index if not exists lockin_duel_players_room_idx on public.lockin_duel_players(room_id);
alter table public.lockin_duel_rooms enable row level security;
alter table public.lockin_duel_players enable row level security;
revoke all on public.lockin_duel_rooms from anon, authenticated;
revoke all on public.lockin_duel_players from anon, authenticated;
create or replace function public.lockin_create_duel(p_name text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room uuid:=gen_random_uuid(); v_code text:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)); v_token uuid:=gen_random_uuid();
begin
 insert into lockin_duel_rooms(id,invite_code) values(v_room,v_code);
 insert into lockin_duel_players(room_id,player_token,display_name) values(v_room,v_token,left(coalesce(nullif(trim(p_name),''),'Player'),32));
 return jsonb_build_object('room_id',v_room,'invite_code',v_code,'player_token',v_token);
end; $$;
create or replace function public.lockin_join_duel(p_code text,p_name text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room uuid; v_token uuid:=gen_random_uuid();
begin
 select id into v_room from lockin_duel_rooms where invite_code=upper(trim(p_code)) for update;
 if v_room is null then raise exception 'Invite link is invalid or the room no longer exists'; end if;
 if (select count(*) from lockin_duel_players where room_id=v_room) >= 2 then raise exception 'This Duel room already has two players'; end if;
 insert into lockin_duel_players(room_id,player_token,display_name) values(v_room,v_token,left(coalesce(nullif(trim(p_name),''),'Player'),32));
 return jsonb_build_object('room_id',v_room,'player_token',v_token);
end; $$;
create or replace function public.lockin_update_duel(p_room uuid,p_token uuid,p_name text,p_score integer,p_done integer,p_total integer) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update lockin_duel_players set display_name=left(coalesce(nullif(trim(p_name),''),'Player'),32),score=greatest(0,least(100,coalesce(p_score,0))),tasks_done=greatest(0,coalesce(p_done,0)),tasks_total=greatest(0,coalesce(p_total,0)),updated_at=now() where room_id=p_room and player_token=p_token;
 return found;
end; $$;
create or replace function public.lockin_read_duel(p_room uuid,p_token uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from lockin_duel_players where room_id=p_room and player_token=p_token) then raise exception 'This device is not a member of that room'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('name',display_name,'score',score,'done',tasks_done,'total',tasks_total,'updated_at',updated_at) order by score desc,updated_at desc) from lockin_duel_players where room_id=p_room),'[]'::jsonb);
end; $$;
revoke all on function public.lockin_create_duel(text) from public;
revoke all on function public.lockin_join_duel(text,text) from public;
revoke all on function public.lockin_update_duel(uuid,uuid,text,integer,integer,integer) from public;
revoke all on function public.lockin_read_duel(uuid,uuid) from public;
grant execute on function public.lockin_create_duel(text) to anon,authenticated;
grant execute on function public.lockin_join_duel(text,text) to anon,authenticated;
grant execute on function public.lockin_update_duel(uuid,uuid,text,integer,integer,integer) to anon,authenticated;
grant execute on function public.lockin_read_duel(uuid,uuid) to anon,authenticated;


-- Shared daily friend ratings. A room member can rate only the other member.
create table if not exists public.lockin_duel_daily_ratings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.lockin_duel_rooms(id) on delete cascade,
  rater_id uuid not null references public.lockin_duel_players(id) on delete cascade,
  target_id uuid not null references public.lockin_duel_players(id) on delete cascade,
  rating_date date not null,
  rating integer not null check (rating between 1 and 10),
  feedback text not null default '' check (char_length(feedback) <= 500),
  updated_at timestamptz not null default now(),
  unique (rater_id, target_id, rating_date),
  check (rater_id <> target_id)
);
create index if not exists lockin_duel_daily_ratings_room_date_idx
  on public.lockin_duel_daily_ratings(room_id, rating_date);
alter table public.lockin_duel_daily_ratings enable row level security;
revoke all on public.lockin_duel_daily_ratings from anon, authenticated;

create or replace function public.lockin_rate_friend(
  p_room uuid, p_token uuid, p_rating integer, p_feedback text, p_day date
) returns boolean
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_rater uuid; v_target uuid; v_count integer;
begin
  if p_rating < 1 or p_rating > 10 then raise exception 'Rating must be between 1 and 10'; end if;
  if p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'Rating date is outside the allowed window'; end if;
  select id into v_rater from lockin_duel_players where room_id=p_room and player_token=p_token;
  if v_rater is null then raise exception 'This device is not a member of that room'; end if;
  select count(*), min(id::text)::uuid into v_count, v_target
    from lockin_duel_players where room_id=p_room and id <> v_rater;
  if v_count <> 1 then raise exception 'Your friend must join the room before you can rate them'; end if;
  insert into lockin_duel_daily_ratings(room_id,rater_id,target_id,rating_date,rating,feedback)
  values(p_room,v_rater,v_target,p_day,p_rating,left(coalesce(p_feedback,''),500))
  on conflict (rater_id,target_id,rating_date)
  do update set rating=excluded.rating,feedback=excluded.feedback,updated_at=now();
  return true;
end; $$;

create or replace function public.lockin_read_daily_ratings(
  p_room uuid, p_token uuid, p_day date
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_me uuid;
begin
  if not exists(select 1 from public.lockin_duel_rooms where id=p_room and expires_at>now()) then raise exception 'This Duel room has expired'; end if;
  select id into v_me from lockin_duel_players where room_id=p_room and player_token=p_token;
  if v_me is null then raise exception 'This device is not a member of that room'; end if;
  if p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'Rating date is outside the allowed window'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'rater_name',r.display_name,'target_name',t.display_name,
      'rating',d.rating,'feedback',d.feedback,'rating_date',d.rating_date,
      'is_mine',(d.rater_id=v_me),'updated_at',d.updated_at
    ) order by d.updated_at desc)
    from lockin_duel_daily_ratings d
    join lockin_duel_players r on r.id=d.rater_id
    join lockin_duel_players t on t.id=d.target_id
    where d.room_id=p_room and d.rating_date=p_day
  ),'[]'::jsonb);
end; $$;

revoke all on function public.lockin_rate_friend(uuid,uuid,integer,text,date) from public;
revoke all on function public.lockin_read_daily_ratings(uuid,uuid,date) from public;
grant execute on function public.lockin_rate_friend(uuid,uuid,integer,text,date) to anon,authenticated;
grant execute on function public.lockin_read_daily_ratings(uuid,uuid,date) to anon,authenticated;


-- Optional account-backed personal backup and cross-device sync.
-- RLS ensures each authenticated user can access only their own row.
create table if not exists public.lockin_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint lockin_user_data_object check (jsonb_typeof(data) = 'object')
);
alter table public.lockin_user_data enable row level security;
revoke all on public.lockin_user_data from anon;
grant select, insert, update, delete on public.lockin_user_data to authenticated;
drop policy if exists "Users can read their own Lockin data" on public.lockin_user_data;
create policy "Users can read their own Lockin data"
  on public.lockin_user_data for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "Users can insert their own Lockin data" on public.lockin_user_data;
create policy "Users can insert their own Lockin data"
  on public.lockin_user_data for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "Users can update their own Lockin data" on public.lockin_user_data;
create policy "Users can update their own Lockin data"
  on public.lockin_user_data for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own Lockin data" on public.lockin_user_data;
create policy "Users can delete their own Lockin data"
  on public.lockin_user_data for delete to authenticated
  using (auth.uid() = user_id);


-- Room lifecycle hardening: rooms expire after seven days and expired rooms
-- cannot be joined, updated, read or rated. Existing rooms receive an expiry.
alter table public.lockin_duel_rooms
  add column if not exists expires_at timestamptz not null default (now() + interval '7 days');
create index if not exists lockin_duel_rooms_expiry_idx on public.lockin_duel_rooms(expires_at);

create or replace function public.lockin_create_duel(p_name text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room uuid:=gen_random_uuid(); v_code text:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)); v_token uuid:=gen_random_uuid();
begin
 delete from public.lockin_duel_rooms where expires_at < now();
 insert into public.lockin_duel_rooms(id,invite_code,expires_at) values(v_room,v_code,now()+interval '7 days');
 insert into public.lockin_duel_players(room_id,player_token,display_name) values(v_room,v_token,left(coalesce(nullif(trim(p_name),''),'Player'),32));
 return jsonb_build_object('room_id',v_room,'invite_code',v_code,'player_token',v_token);
end; $$;

create or replace function public.lockin_join_duel(p_code text,p_name text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room uuid; v_token uuid:=gen_random_uuid();
begin
 select id into v_room from public.lockin_duel_rooms where invite_code=upper(trim(p_code)) and expires_at>now() for update;
 if v_room is null then raise exception 'Invite link is invalid or expired'; end if;
 if (select count(*) from public.lockin_duel_players where room_id=v_room and updated_at>now()-interval '30 days') >= 2 then raise exception 'This Duel room already has two players'; end if;
 insert into public.lockin_duel_players(room_id,player_token,display_name) values(v_room,v_token,left(coalesce(nullif(trim(p_name),''),'Player'),32));
 return jsonb_build_object('room_id',v_room,'player_token',v_token);
end; $$;

create or replace function public.lockin_update_duel(p_room uuid,p_token uuid,p_name text,p_score integer,p_done integer,p_total integer)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from public.lockin_duel_rooms where id=p_room and expires_at>now()) then raise exception 'This Duel room has expired'; end if;
 if p_score is null or p_score<0 or p_score>100 or p_done is null or p_done<0 or p_total is null or p_total<0 or p_done>p_total then raise exception 'Invalid progress values'; end if;
 update public.lockin_duel_players set display_name=left(coalesce(nullif(trim(p_name),''),'Player'),32),score=p_score,tasks_done=p_done,tasks_total=p_total,updated_at=now() where room_id=p_room and player_token=p_token;
 if not found then raise exception 'This device is not a member of that room'; end if;
 return true;
end; $$;

create or replace function public.lockin_read_duel(p_room uuid,p_token uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from public.lockin_duel_rooms where id=p_room and expires_at>now()) then raise exception 'This Duel room has expired'; end if;
 if not exists(select 1 from public.lockin_duel_players where room_id=p_room and player_token=p_token) then raise exception 'This device is not a member of that room'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('name',display_name,'score',score,'done',tasks_done,'total',tasks_total,'updated_at',updated_at) order by score desc,updated_at desc) from public.lockin_duel_players where room_id=p_room),'[]'::jsonb);
end; $$;

create or replace function public.lockin_rate_friend(p_room uuid,p_token uuid,p_rating integer,p_feedback text,p_day date)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_rater uuid; v_target uuid; v_count integer;
begin
 if not exists(select 1 from public.lockin_duel_rooms where id=p_room and expires_at>now()) then raise exception 'This Duel room has expired'; end if;
 if p_rating is null or p_rating<1 or p_rating>10 then raise exception 'Rating must be between 1 and 10'; end if;
 if char_length(coalesce(p_feedback,''))>500 then raise exception 'Feedback is too long'; end if;
 if p_day<current_date or p_day>current_date then raise exception 'Rating date must be today'; end if;
 select id into v_rater from public.lockin_duel_players where room_id=p_room and player_token=p_token;
 if v_rater is null then raise exception 'This device is not a member of that room'; end if;
 select count(*),min(id::text)::uuid into v_count,v_target from public.lockin_duel_players where room_id=p_room and id<>v_rater;
 if v_count<>1 then raise exception 'Your friend must join the room before you can rate them'; end if;
 insert into public.lockin_duel_daily_ratings(room_id,rater_id,target_id,rating_date,rating,feedback)
 values(p_room,v_rater,v_target,p_day,p_rating,left(coalesce(p_feedback,''),500))
 on conflict(rater_id,target_id,rating_date) do update set rating=excluded.rating,feedback=excluded.feedback,updated_at=now();
 return true;
end; $$;

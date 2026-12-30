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

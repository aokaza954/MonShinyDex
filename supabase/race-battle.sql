begin;
create table if not exists dex_private.race_rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default upper(replace(gen_random_uuid()::text,'-','')),
  host uuid not null references dex_private.players(player) on delete cascade,
  species integer not null check (species between 1 and 1025),
  method text not null default '',
  odds integer check (odds between 1 and 1000000000),
  created_at timestamptz not null default now(),
  winner uuid references dex_private.players(player) on delete set null,
  finished_at timestamptz
);
create table if not exists dex_private.race_members (
  room uuid not null references dex_private.race_rooms on delete cascade,
  player uuid not null references dex_private.players on delete cascade,
  joined_at timestamptz not null default now(),
  version integer not null default 0,
  state jsonb not null default '{"phase":0,"previous":0,"count":0,"seconds":0,"running":false,"history":[]}',
  updated_at timestamptz not null default now(),
  primary key(room,player)
);
alter table dex_private.race_members add column if not exists game text;
alter table dex_private.race_rooms enable row level security;
alter table dex_private.race_members enable row level security;
revoke all on dex_private.race_rooms, dex_private.race_members from public, anon, authenticated;

create or replace function public.dex_race(operation text, argument text default '', payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  race dex_private.race_rooms%rowtype;
  member dex_private.race_members%rowtype;
  phase integer;
  previous bigint;
  encounters bigint;
  seconds bigint;
  history jsonb;
  accepted boolean := false;
begin
  if me is null or not exists(select 1 from dex_private.players where player=me) then
    raise exception 'Connecte-toi avec un profil Rivalités.';
  end if;
  if operation in ('create','join','game') and (length(coalesce(payload->>'game',''))>100 or (payload ? 'game' and jsonb_typeof(payload->'game') is distinct from 'string')) then
    raise exception 'Jeu invalide.';
  end if;
  if operation='list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'species',r.species,'finished',r.finished_at is not null) order by r.created_at desc)
      from dex_private.race_rooms r join dex_private.race_members m on m.room=r.id where m.player=me),'[]'::jsonb);
  elsif operation='create' then
    if length(coalesce(payload->>'method',''))>80 then raise exception 'Méthode invalide.'; end if;
    insert into dex_private.race_rooms(host,species,method,odds)
      values(me,(payload->>'species')::integer,coalesce(payload->>'method',''),(payload->>'odds')::integer)
      returning * into race;
    insert into dex_private.race_members(room,player,game) values(race.id,me,nullif(payload->>'game',''));
  elsif operation='join' then
    select * into race from dex_private.race_rooms where code=upper(trim(argument)) for update;
    if race.id is null then raise exception 'Code de course inconnu.'; end if;
    if race.finished_at is not null and not exists(select 1 from dex_private.race_members where room=race.id and player=me) then
      raise exception 'Cette course est terminée.';
    end if;
    if (select count(*) from dex_private.race_members where room=race.id)>=20
       and not exists(select 1 from dex_private.race_members where room=race.id and player=me) then
      raise exception 'Cette course a atteint 20 participants.';
    end if;
    insert into dex_private.race_members(room,player,game) values(race.id,me,nullif(payload->>'game','')) on conflict do nothing;
    if race.finished_at is null then
      update dex_private.race_members set game=nullif(payload->>'game','') where room=race.id and player=me and game is null;
    end if;
  elsif operation in ('read','sync','finish','game') then
    if argument !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Course indisponible.';
    end if;
    if not exists(select 1 from dex_private.race_members where room=argument::uuid and player=me) then
      raise exception 'Course indisponible.';
    end if;
    select * into race from dex_private.race_rooms where id=argument::uuid for update;
    if operation='game' and race.finished_at is null then
      update dex_private.race_members set game=nullif(payload->>'game','') where room=race.id and player=me and game is null;
    end if;
    if operation in ('sync','finish') and race.finished_at is null then
      select * into member from dex_private.race_members where room=race.id and player=me;
      if member.version=(payload->>'version')::integer then
        phase:=(payload->>'phase')::integer;
        previous:=(payload->>'previous')::bigint;
        encounters:=(payload->>'count')::bigint;
        seconds:=(payload->>'seconds')::bigint;
        if phase is null or phase not between 0 and 1000000
           or previous is null or previous not between 0 and 9007199254740991
           or encounters is null or encounters not between 0 and 9007199254740991
           or previous+encounters>9007199254740991
           or seconds is null or seconds not between 0 and 1000000000 then
          raise exception 'Compteur de course invalide.';
        end if;
        if jsonb_typeof(payload->'history') is distinct from 'array' or jsonb_array_length(payload->'history')>20
           or octet_length(payload::text)>12000 then raise exception 'Historique de course invalide.'; end if;
        select coalesce(jsonb_agg(jsonb_build_object('number',(h->>'number')::integer,'n',(h->>'n')::bigint,
          'result',case when h->>'result'='Shiny raté' then 'Shiny raté' else 'Shiny hors cible capturé' end) order by pos),'[]'::jsonb) into history
        from jsonb_array_elements(payload->'history') with ordinality as entries(h,pos)
        where (h->>'number')::integer between 1 and phase and (h->>'n')::bigint between 0 and 9007199254740991;
        update dex_private.race_members set version=version+1, updated_at=clock_timestamp(),
          state=jsonb_build_object('phase',phase,'previous',previous,'count',encounters,'seconds',seconds,
            'running',operation<>'finish' and coalesce((payload->>'running')::boolean,false),'history',history)
          where room=race.id and player=me;
        accepted:=true;
        if operation='finish' then
          update dex_private.race_rooms set winner=me, finished_at=clock_timestamp() where id=race.id returning * into race;
          update dex_private.race_members
          set state=state||jsonb_build_object('running',false,'seconds',(state->>'seconds')::bigint
            +least(15,greatest(0,floor(extract(epoch from race.finished_at-updated_at))))),
            updated_at=race.finished_at
          where room=race.id and player<>me and (state->>'running')::boolean;
        end if;
      end if;
    end if;
  else
    raise exception 'Action de course inconnue.';
  end if;
  return jsonb_build_object('id',race.id,'code',race.code,'species',race.species,'method',race.method,'odds',race.odds,
    'finished',race.finished_at is not null,'accepted',accepted,
    'members',(select jsonb_agg(jsonb_build_object('name',p.nickname,'mine',m.player=me,'winner',coalesce(m.player=race.winner,false),
      'game',m.game,'version',m.version,'state',m.state,'updated',m.updated_at) order by m.joined_at)
      from dex_private.race_members m join dex_private.players p on p.player=m.player where m.room=race.id));
end
$$;
revoke all on function public.dex_race(text,text,jsonb) from public, anon;
grant execute on function public.dex_race(text,text,jsonb) to authenticated;
commit;

begin;
create schema if not exists dex_private;
revoke all on schema dex_private from public, anon, authenticated;
create table if not exists dex_private.players (
  player uuid primary key references auth.users on delete cascade,
  nickname text not null check(length(nickname) between 1 and 28),
  code text unique not null default upper(left(replace(gen_random_uuid()::text,'-',''),12))
);
create table if not exists dex_private.duels (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references dex_private.players on delete cascade,
  recipient uuid not null references dex_private.players on delete cascade,
  accepted boolean not null default false,
  sent_scores jsonb not null default '[]',
  received_scores jsonb not null default '[]',
  check(sender<>recipient)
);
alter table dex_private.duels add column if not exists sent_favorites jsonb,
  add column if not exists received_favorites jsonb;
-- NULL means consent has never been granted or has been revoked.
create unique index if not exists unique_duel on dex_private.duels
  (least(sender,recipient),greatest(sender,recipient));
alter table dex_private.players enable row level security;
alter table dex_private.duels enable row level security;
create table if not exists dex_private.invitation_links (
  owner_id uuid primary key references dex_private.players on delete cascade,
  ticket uuid unique not null default gen_random_uuid(),
  expires_at timestamptz not null default now()+interval '7 days'
);
alter table dex_private.invitation_links enable row level security;
create or replace function public.dex_rivals(op text, argument text default '', scores jsonb default '[]')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  profile dex_private.players;
  other_id uuid;
  favorites_payload jsonb;
begin
  if me is null then raise exception 'Connexion requise'; end if;
  if op='profile' then
    insert into dex_private.players(player,nickname) values(me,trim(argument))
    on conflict(player) do update set nickname=excluded.nickname;
  end if;
  select * into profile from dex_private.players where player=me;
  if not found then return '{}'::jsonb; end if;
  if op='new_link' then
    insert into dex_private.invitation_links(owner_id) values(me)
      on conflict(owner_id) do update set ticket=default, expires_at=default;
    return (select jsonb_build_object('ticket',ticket) from dex_private.invitation_links where owner_id=me);
  elsif op='redeem' then
    delete from dex_private.invitation_links
      where ticket=argument::uuid and expires_at>now() and owner_id<>me
      returning owner_id into other_id;
    if other_id is null then raise exception 'Lien expiré, déjà utilisé ou créé par toi.'; end if;
    insert into dex_private.duels(sender,recipient,accepted) values(other_id,me,true)
      on conflict do nothing;
    update dex_private.duels set accepted=true
      where (sender=me and recipient=other_id) or (sender=other_id and recipient=me);
  elsif op='invite' then
    select player into other_id from dex_private.players where code=upper(trim(argument));
    if other_id is null or other_id=me then raise exception 'Code ami incorrect'; end if;
    insert into dex_private.duels(sender,recipient) values(me,other_id) on conflict do nothing;
  elsif op='accept' then
    update dex_private.duels set accepted=true where id=argument::uuid and recipient=me;
  elsif op='remove' then
    delete from dex_private.duels where id=argument::uuid and me in (sender,recipient);
  elsif op in ('favorites_enable','favorites_update','favorites_disable') then
    -- Favorite consent is directional and independent of the existing Dex publication.
    -- Only the explicitly enabled public fields are accepted; never store local IDs/details.
    if op<>'favorites_disable' then
      if jsonb_typeof(scores) is distinct from 'array' or jsonb_array_length(scores)>6 or octet_length(scores::text)>4000 then
        raise exception 'Favoris invalides';
      end if;
      if exists(select 1 from jsonb_array_elements(scores) f where
        jsonb_typeof(f) is distinct from 'object' or jsonb_typeof(f->'pokemon') is distinct from 'string'
        or length(f->>'pokemon') not between 1 and 100 or jsonb_typeof(f->'game') is distinct from 'string'
        or length(f->>'game') not between 1 and 100) then raise exception 'Favoris invalides'; end if;
      select coalesce(jsonb_agg(jsonb_build_object('pokemon',f->>'pokemon','game',f->>'game') order by pos),'[]'::jsonb)
        into favorites_payload from jsonb_array_elements(scores) with ordinality as entries(f,pos);
    end if;
    update dex_private.duels set
      sent_favorites=case when sender=me and (op<>'favorites_update' or sent_favorites is not null) then favorites_payload else sent_favorites end,
      received_favorites=case when recipient=me and (op<>'favorites_update' or received_favorites is not null) then favorites_payload else received_favorites end
    where id=argument::uuid and accepted and me in (sender,recipient);
    if not found then raise exception 'Rivalité indisponible'; end if;
  elsif op='share' then
    if jsonb_typeof(scores) is distinct from 'array' or octet_length(scores::text)>1000000 then
      raise exception 'Scores invalides ou trop volumineux';
    end if;
    update dex_private.duels set
      sent_scores=case when sender=me then scores else sent_scores end,
      received_scores=case when recipient=me then scores else received_scores end
    where id=argument::uuid and accepted and me in (sender,recipient);
    if not found then raise exception 'Rivalité indisponible'; end if;
  end if;
  return jsonb_build_object('name',profile.nickname,'code',profile.code,'duels',coalesce((
    select jsonb_agg(jsonb_build_object('id',d.id,'name',p.nickname,'incoming',recipient=me,
      'accepted',accepted,'mine',case when sender=me then sent_scores else received_scores end,
      'other',case when sender=me then received_scores else sent_scores end,
      'myFavorites',case when accepted then case when sender=me then sent_favorites else received_favorites end else null end,
      'otherFavorites',case when accepted then case when sender=me then received_favorites else sent_favorites end else null end) order by p.nickname)
    from dex_private.duels d join dex_private.players p on p.player=case when sender=me then recipient else sender end
    where me in (sender,recipient)
  ),'[]'::jsonb));
end $$;
revoke all on function public.dex_rivals(text,text,jsonb) from public,anon;
grant execute on function public.dex_rivals(text,text,jsonb) to authenticated;
commit;
-- Chạy một lần trong Supabase > SQL Editor để bật "lượt xem, lượt quan tâm"
create table if not exists public.place_views (place_id text primary key, views bigint not null default 0);
create table if not exists public.place_likes (place_id text not null, device uuid not null, primary key (place_id, device));
-- Bật RLS và không cấp policy: người dùng chỉ đi qua 3 hàm dưới đây
alter table public.place_views enable row level security;
alter table public.place_likes enable row level security;

create or replace function public.place_view(p text) returns void language sql security definer set search_path = public as $$
  insert into place_views(place_id, views) select p, 1 where length(p) between 1 and 80
  on conflict (place_id) do update set views = place_views.views + 1;
$$;

create or replace function public.place_like(p text, d uuid, liked boolean) returns bigint language plpgsql security definer set search_path = public as $$
begin
  if length(p) not between 1 and 80 then return 0; end if;
  if liked then insert into place_likes(place_id, device) values (p, d) on conflict do nothing;
  else delete from place_likes where place_id = p and device = d; end if;
  return (select count(*) from place_likes where place_id = p);
end $$;

create or replace function public.place_stats() returns table(place_id text, views bigint, likes bigint) language sql stable security definer set search_path = public as $$
  select k.id, coalesce(v.views, 0), (select count(*) from place_likes l where l.place_id = k.id)
  from (select pv.place_id as id from place_views pv union select pl.place_id from place_likes pl) k
  left join place_views v on v.place_id = k.id;
$$;

grant execute on function public.place_view(text), public.place_like(text, uuid, boolean), public.place_stats() to anon, authenticated;

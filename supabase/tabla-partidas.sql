-- Tabla de partidas del ARPG. Pegar completo en Supabase → SQL Editor → Run.
-- Cada cuenta guarda hasta 3 personajes (ranuras 0, 1 y 2) y solo puede ver y cambiar los suyos.
create table if not exists public.partidas (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  slot       smallint    not null check (slot between 0 and 2),
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

alter table public.partidas enable row level security;

drop policy if exists "ver mis partidas" on public.partidas;
drop policy if exists "crear mis partidas" on public.partidas;
drop policy if exists "cambiar mis partidas" on public.partidas;
drop policy if exists "borrar mis partidas" on public.partidas;

create policy "ver mis partidas"     on public.partidas for select to authenticated using (auth.uid() = user_id);
create policy "crear mis partidas"   on public.partidas for insert to authenticated with check (auth.uid() = user_id);
create policy "cambiar mis partidas" on public.partidas for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "borrar mis partidas"  on public.partidas for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.partidas to authenticated;

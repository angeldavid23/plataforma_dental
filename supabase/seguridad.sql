-- Cierra la base de datos: solo las cuentas autorizadas pueden leer o guardar.
--
-- ANTES de ejecutarlo:
--   1. Crea el usuario en Supabase: Authentication > Users > Add user.
--   2. Publica la versión de la app que tiene inicio de sesión.
--   3. Escribe el correo de ese usuario en la línea marcada con <<<.
--
-- Se puede ejecutar varias veces, por ejemplo para autorizar otro correo.
-- Reemplaza TODAS las políticas de acceso que existan en las tablas del esquema public.
-- No modifica ni borra datos de pacientes.

begin;

create table if not exists public.usuarios_autorizados (
  user_id uuid primary key references auth.users (id) on delete cascade,
  agregado_en timestamptz not null default now()
);

do $$
declare
  correo text := 'CORREO_DEL_DENTISTA';  -- <<< cambia solo lo que está entre comillas
  id_usuario uuid;
begin
  select id into id_usuario from auth.users where lower(email) = lower(trim(correo));
  if id_usuario is null then
    raise exception 'No hay ningún usuario con el correo "%". Créalo primero en Authentication > Users. No se cambió nada.', correo;
  end if;
  insert into public.usuarios_autorizados (user_id) values (id_usuario) on conflict do nothing;
end $$;

-- Responde si la cuenta actual está en la lista. La lista misma no se puede leer desde la app.
create or replace function public.es_autorizado() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.usuarios_autorizados where user_id = auth.uid()) $$;

revoke all on function public.es_autorizado() from public, anon;
grant execute on function public.es_autorizado() to authenticated;

do $$
declare
  t record;
  p record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t.tablename loop
      execute format('drop policy %I on public.%I', p.policyname, t.tablename);
    end loop;
    execute format('revoke all on public.%I from anon', t.tablename);
    if t.tablename <> 'usuarios_autorizados' then
      execute format(
        'create policy solo_autorizados on public.%I for all to authenticated '
        'using ((select public.es_autorizado())) with check ((select public.es_autorizado()))',
        t.tablename);
    end if;
  end loop;

  -- Las vistas, si existen, pasan a respetar las mismas reglas que las tablas.
  for t in select viewname from pg_views where schemaname = 'public' loop
    execute format('alter view public.%I set (security_invoker = on)', t.viewname);
    execute format('revoke all on public.%I from anon', t.viewname);
  end loop;
end $$;

revoke all on public.usuarios_autorizados from authenticated;

-- Las tablas y funciones que se creen después nacen cerradas para visitantes.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
revoke all on all sequences in schema public from anon;

-- Ninguna función del esquema se puede ejecutar sin iniciar sesión.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as firma
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('grant execute on function %s to authenticated', f.firma);
    execute format('revoke execute on function %s from public, anon', f.firma);
  end loop;
end $$;

commit;

-- Comprobación: cada tabla debe decir protegida = true y visitantes_pueden_leer = false.
select c.relname as tabla,
       c.relrowsecurity as protegida,
       has_table_privilege('anon', c.oid, 'select') as visitantes_pueden_leer
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;

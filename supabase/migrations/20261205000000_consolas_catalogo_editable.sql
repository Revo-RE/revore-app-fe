-- ═══════════════════════════════════════════════════════════════════════════
-- Consolas · catálogo de la rutina editable por los directores
--
-- Desde la pestaña Configuración, un director puede:
--   - agregar una instancia al catálogo (para todos los CSAs, desde el lunes
--     siguiente);
--   - retirarla (deja de generarse desde el lunes siguiente; con motivo);
--   - reactivar una retirada.
-- Nada se borra: retirar es `activo = false`, y cada alta, baja y reactivación
-- queda en `rutina_catalogo_cambios` (solo se agrega).
--
-- Quitar una instancia solo a un CSA NO necesita esta migración: la pantalla
-- usa `consolas_config_guardar` con `no_se_genera` por cliente.
--
-- Supuestos para revisar antes de aplicar (no vi su código):
--   1. `consolas_generar_semana()` y `consolas_config_plan()` recorren
--      `rutina_catalogo` con `activo = true` y generan cada fila según su
--      `cadencia` y `unidad`. Por eso una instancia nueva solo acepta una
--      combinación (cadencia, unidad) que ya exista en el catálogo: el
--      generador ya sabe generarla. Su `rol` se copia de esa misma fila.
--   2. `consolas_director_de_sesion()` regresa el nombre (o id) del director
--      de la sesión, y null o error si no es director o es el conector de
--      Claude. Se usa igual que en las funciones de configuración.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Bitácora de cambios del catálogo ──────────────────────────────────────

create table if not exists public.rutina_catalogo_cambios (
  id uuid primary key default gen_random_uuid(),
  catalogo_id uuid not null references public.rutina_catalogo (id),
  accion text not null check (accion in ('alta', 'baja', 'reactivacion')),
  motivo text check (motivo is null or char_length(motivo) <= 300),
  hecho_por text not null,
  hecho_en timestamptz not null default now(),
  desde_semana text not null
);

comment on table public.rutina_catalogo_cambios is
  'Altas, bajas y reactivaciones del catálogo de la rutina. Solo se agrega (por las funciones consolas_catalogo_*); nunca se edita ni se borra.';

create index if not exists rutina_catalogo_cambios_catalogo_idx
  on public.rutina_catalogo_cambios (catalogo_id, hecho_en desc);

alter table public.rutina_catalogo_cambios enable row level security;

-- La leen los usuarios activos de las consolas (el catálogo es el mismo para todos).
-- Sin políticas de insert/update/delete: solo escriben las funciones de abajo.
drop policy if exists rutina_catalogo_cambios_lee on public.rutina_catalogo_cambios;
create policy rutina_catalogo_cambios_lee on public.rutina_catalogo_cambios
  for select to authenticated
  using (exists (
    select 1 from public.consola_usuarios u
    where u.id = auth.uid() and u.activo
  ));

revoke insert, update, delete, truncate on public.rutina_catalogo_cambios from anon, authenticated;
grant select on public.rutina_catalogo_cambios to authenticated;

-- ─── Ayudas internas ───────────────────────────────────────────────────────

-- Semana ISO siguiente ('2026-S50'), en hora del centro de México: desde ahí aplica todo.
create or replace function public.consolas_catalogo_semana_siguiente()
returns text
language sql
stable
set search_path = public, pg_temp
as $$
  select to_char(
    (date_trunc('week', (now() at time zone 'America/Mexico_City')) + interval '7 days')::date,
    'IYYY-"S"IW'
  );
$$;

-- Director de la sesión, o error 'sin_acceso'. Solo la llaman las funciones de
-- abajo (security definer, como las de configuración); no se expone a la app.
create or replace function public.consolas_catalogo_director()
returns text
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_director text;
begin
  v_director := public.consolas_director_de_sesion();
  if v_director is null or btrim(v_director) = '' then
    raise exception 'Solo los directores editan el catálogo de la rutina.'
      using errcode = 'P0001', hint = 'sin_acceso';
  end if;
  return v_director;
end;
$$;

revoke all on function public.consolas_catalogo_semana_siguiente() from public, anon;
revoke all on function public.consolas_catalogo_director() from public, anon, authenticated;

-- ─── Agregar ───────────────────────────────────────────────────────────────

create or replace function public.consolas_catalogo_agregar(
  p_nombre text,
  p_unidad text,
  p_cadencia text,
  p_dia_sugerido text default null,
  p_notas text default null,
  p_requiere_evidencia boolean default true,
  p_motivo text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_director text := public.consolas_catalogo_director();
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_dia text := nullif(btrim(coalesce(p_dia_sugerido, '')), '');
  v_notas text := nullif(btrim(coalesce(p_notas, '')), '');
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_desde text := public.consolas_catalogo_semana_siguiente();
  v_rol text;
  v_base text;
  v_clave text;
  v_n int := 1;
  v_orden int;
  v_id uuid;
begin
  if char_length(v_nombre) < 3 or char_length(v_nombre) > 80 then
    raise exception 'El nombre debe tener entre 3 y 80 caracteres.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if p_unidad is null or p_unidad not in ('portafolio', 'cliente', 'proyecto') then
    raise exception 'La unidad debe ser portafolio, cliente o proyecto.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if v_dia is not null and char_length(v_dia) > 30 then
    raise exception 'El día sugerido admite hasta 30 caracteres.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if v_notas is not null and char_length(v_notas) > 300 then
    raise exception 'La nota admite hasta 300 caracteres.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if v_motivo is not null and char_length(v_motivo) > 300 then
    raise exception 'El motivo admite hasta 300 caracteres.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if exists (
    select 1 from public.rutina_catalogo
    where activo and lower(btrim(nombre)) = lower(v_nombre)
  ) then
    raise exception 'Ya hay una instancia activa con ese nombre.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;

  -- Solo combinaciones que el generador ya conoce (supuesto 1).
  select c.rol into v_rol
  from public.rutina_catalogo c
  where c.cadencia = p_cadencia and c.unidad = p_unidad
  order by c.activo desc, c.orden
  limit 1;
  if v_rol is null then
    raise exception 'Esa combinación de cadencia y unidad no existe en el catálogo: el generador no sabría generarla.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;

  -- Clave única a partir del nombre (sin acentos, minúsculas, guiones).
  v_base := btrim(regexp_replace(
    lower(translate(v_nombre, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')),
    '[^a-z0-9]+', '-', 'g'
  ), '-');
  if v_base = '' then
    v_base := 'instancia';
  end if;
  v_clave := v_base;
  while exists (select 1 from public.rutina_catalogo where clave = v_clave) loop
    v_n := v_n + 1;
    v_clave := v_base || '-' || v_n;
  end loop;

  -- Al final del catálogo.
  select coalesce(max(orden), 0) + 1 into v_orden from public.rutina_catalogo;

  insert into public.rutina_catalogo (clave, nombre, cadencia, unidad, dia_sugerido, requiere_evidencia, orden, notas, rol, activo)
  values (v_clave, v_nombre, p_cadencia, p_unidad, v_dia, coalesce(p_requiere_evidencia, true), v_orden, v_notas, v_rol, true)
  returning id into v_id;

  insert into public.rutina_catalogo_cambios (catalogo_id, accion, motivo, hecho_por, desde_semana)
  values (v_id, 'alta', v_motivo, v_director, v_desde);

  return jsonb_build_object('id', v_id, 'clave', v_clave, 'desde_semana', v_desde);
end;
$$;

-- ─── Retirar ───────────────────────────────────────────────────────────────

create or replace function public.consolas_catalogo_retirar(
  p_catalogo_id uuid,
  p_motivo text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_director text := public.consolas_catalogo_director();
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_desde text := public.consolas_catalogo_semana_siguiente();
begin
  if v_motivo is null then
    raise exception 'Escribe el motivo para retirarla del catálogo.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if char_length(v_motivo) > 300 then
    raise exception 'El motivo admite hasta 300 caracteres.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;

  update public.rutina_catalogo set activo = false
  where id = p_catalogo_id and activo;
  if not found then
    raise exception 'Esa instancia no existe o ya está retirada.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;

  insert into public.rutina_catalogo_cambios (catalogo_id, accion, motivo, hecho_por, desde_semana)
  values (p_catalogo_id, 'baja', v_motivo, v_director, v_desde);

  return jsonb_build_object('id', p_catalogo_id, 'desde_semana', v_desde);
end;
$$;

-- ─── Reactivar ─────────────────────────────────────────────────────────────

create or replace function public.consolas_catalogo_reactivar(
  p_catalogo_id uuid,
  p_motivo text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_director text := public.consolas_catalogo_director();
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_desde text := public.consolas_catalogo_semana_siguiente();
  v_nombre text;
begin
  if v_motivo is not null and char_length(v_motivo) > 300 then
    raise exception 'El motivo admite hasta 300 caracteres.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;

  select nombre into v_nombre from public.rutina_catalogo where id = p_catalogo_id and not activo;
  if v_nombre is null then
    raise exception 'Esa instancia no existe o ya está activa.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;
  if exists (
    select 1 from public.rutina_catalogo
    where activo and lower(btrim(nombre)) = lower(btrim(v_nombre))
  ) then
    raise exception 'Ya hay una instancia activa con ese nombre.'
      using errcode = 'P0001', hint = 'catalogo';
  end if;

  update public.rutina_catalogo set activo = true where id = p_catalogo_id;

  insert into public.rutina_catalogo_cambios (catalogo_id, accion, motivo, hecho_por, desde_semana)
  values (p_catalogo_id, 'reactivacion', v_motivo, v_director, v_desde);

  return jsonb_build_object('id', p_catalogo_id, 'desde_semana', v_desde);
end;
$$;

revoke all on function public.consolas_catalogo_agregar(text, text, text, text, text, boolean, text) from public, anon;
revoke all on function public.consolas_catalogo_retirar(uuid, text) from public, anon;
revoke all on function public.consolas_catalogo_reactivar(uuid, text) from public, anon;
grant execute on function public.consolas_catalogo_agregar(text, text, text, text, text, boolean, text) to authenticated;
grant execute on function public.consolas_catalogo_retirar(uuid, text) to authenticated;
grant execute on function public.consolas_catalogo_reactivar(uuid, text) to authenticated;

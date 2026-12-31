-- MathyKart · control escolar. Ejecutar después de 08_MathyKart_Oficial.sql.
begin;
do $pre$
begin
 if to_regprocedure('public.mw_kart_v3_inicio(uuid,bigint[],integer,integer,text,boolean)') is null
   or to_regclass('mw_kart.vinculos') is null or to_regclass('mw_bonos.docentes') is null then
  raise exception 'Falta la instalación de MathyKart v3 o la lista de docentes. Revisa los pasos previos.';
 end if;
end $pre$;

create table if not exists mw_kart.control (
 id boolean primary key default true check (id),
 abierto boolean not null default true,
 revision integer not null default 1 check (revision>0),
 actualizado timestamptz,
 docente uuid
);
insert into mw_kart.control(id) values(true) on conflict(id) do nothing;
revoke all on mw_kart.control from public,anon,authenticated,service_role;

-- Lista opcional de maestros exclusivos de MathyKart, sin permisos para bonos.
create table if not exists mw_kart.maestros (
 uid uuid primary key references auth.users(id) on delete cascade
);
revoke all on mw_kart.maestros from public,anon,authenticated,service_role;

-- Solo estado escolar. No se expone información del maestro.
create or replace function public.mw_kart_estado()
returns jsonb language sql stable security definer set search_path=pg_catalog as $estado$
 select jsonb_build_object('abierto',c.abierto,'revision',c.revision)
 from mw_kart.control c where c.id;
$estado$;

create or replace function public.mw_kart_cambiar(p_abierto boolean,p_revision int)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $cambio$
declare quien uuid:=auth.uid(); result jsonb;
begin
 if quien is null or not exists(
   select 1 from auth.users u
   where u.id=quien and u.deleted_at is null and u.is_anonymous is not true
   and (u.banned_until is null or u.banned_until<=now())
   and not exists(select 1 from mw_kart.vinculos v where v.uid=u.id)
   and lower(coalesce(u.raw_app_meta_data->>'role','')) not in ('student','alumno','estudiante')
   and lower(coalesce(u.raw_app_meta_data->>'rol','')) not in ('student','alumno','estudiante')
   and (exists(select 1 from mw_bonos.docentes d where d.uid=u.id)
     or exists(select 1 from mw_kart.maestros m where m.uid=u.id)
     or lower(coalesce(u.raw_app_meta_data->>'role','')) in ('teacher','docente','profesor','maestro')
     or lower(coalesce(u.raw_app_meta_data->>'rol','')) in ('teacher','docente','profesor','maestro'))
 ) then raise exception 'Solo un docente autorizado puede abrir o cerrar MathyKart.';end if;
 if p_abierto is null or p_revision is null then raise exception 'Falta el estado del juego.';end if;
 update mw_kart.control c set abierto=p_abierto,revision=c.revision+1,docente=quien,actualizado=clock_timestamp()
 where c.id and c.revision=p_revision
 returning jsonb_build_object('abierto',c.abierto,'revision',c.revision) into result;
 if not found then raise exception 'Otro maestro cambió el estado. Actualiza antes de continuar.';end if;
 return result;
end $cambio$;

-- Serializa la salida de una carrera con el cambio de estado. No toca partidas
-- ya registradas, por lo que sus premios de llegada se pueden liquidar.
create or replace function mw_kart.verificar_salida()
returns trigger language plpgsql security definer set search_path=pg_catalog as $salida$
declare permitido boolean;
begin
 select c.abierto into permitido from mw_kart.control c where c.id for share;
 if permitido is not true then raise exception 'MathyKart está cerrado por el maestro.';end if;
 return null;
end $salida$;
drop trigger if exists mw_kart_control_salida on mw_kart.partidas;
create trigger mw_kart_control_salida before insert on mw_kart.partidas
 for each statement execute function mw_kart.verificar_salida();
revoke all on function mw_kart.verificar_salida() from public,anon,authenticated,service_role;
revoke all on function public.mw_kart_estado(),public.mw_kart_cambiar(boolean,int) from public,anon,authenticated,service_role;
grant execute on function public.mw_kart_estado() to anon,authenticated,service_role;
grant execute on function public.mw_kart_cambiar(boolean,int) to authenticated;
notify pgrst, 'reload schema';
commit;

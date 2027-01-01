-- MathWallet / MathyKart · 12. Solo para el proyecto escolar con los parches 02 y 09.
-- IMPORTANTE: las cuentas de correo/contraseña sin rol en Auth deben pertenecer
-- exclusivamente a maestros. No ejecutar si el registro público está permitido
-- o si hay otras cuentas sin rol. El acceso de alumnos por QR no crea sesión Auth.
-- No modifica usuarios, roles, saldos, calendario, estado o partidas.
begin;
do $pre$
begin
 if to_regprocedure('mw_bonos.cuenta_calendario(uuid)') is null
    or to_regprocedure('public.mw_kart_cambiar(boolean,integer)') is null
    or to_regclass('mw_kart.control') is null
    or to_regclass('mw_kart.maestros') is null
    or to_regclass('mw_kart.vinculos') is null
    or to_regclass('mw_bonos.docentes') is null then
   raise exception 'Faltan las funciones del calendario (02) o de MathyKart (09). No se modifico nada.';
 end if;
 if not exists(select 1 from mw_kart.control where id) then
   raise exception 'No se encontro el estado de MathyKart.';
 end if;
end $pre$;

create or replace function public.mw_kart_cambiar(p_abierto boolean,p_revision int)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $cambio$
declare quien uuid:=auth.uid(); result jsonb;
begin
 if quien is null or not exists(
   select 1 from auth.users u
   where u.id=quien and u.deleted_at is null and u.is_anonymous is not true
   and (u.banned_until is null or u.banned_until<=now())
   and not exists(select 1 from mw_kart.vinculos v where v.uid=u.id)
   and lower(btrim(coalesce(u.raw_app_meta_data->>'role',''))) not in ('student','alumno','estudiante','alumna','pupil')
   and lower(btrim(coalesce(u.raw_app_meta_data->>'rol',''))) not in ('student','alumno','estudiante','alumna','pupil')
   and (exists(select 1 from mw_bonos.docentes d where d.uid=u.id)
     or (mw_bonos.cuenta_calendario(u.id)
         and lower(btrim(coalesce(u.raw_app_meta_data->>'role',''))) in ('','authenticated','teacher','docente','profesor','maestro','profesora','maestra')
         and lower(btrim(coalesce(u.raw_app_meta_data->>'rol',''))) in ('','authenticated','teacher','docente','profesor','maestro','profesora','maestra'))
     or exists(select 1 from mw_kart.maestros m where m.uid=u.id)
     or lower(btrim(coalesce(u.raw_app_meta_data->>'role',''))) in ('teacher','docente','profesor','maestro','profesora','maestra')
     or lower(btrim(coalesce(u.raw_app_meta_data->>'rol',''))) in ('teacher','docente','profesor','maestro','profesora','maestra'))
 ) then raise exception 'La cuenta no cumple las condiciones de docente para controlar MathyKart.';end if;
 if p_abierto is null or p_revision is null then raise exception 'Falta el estado del juego.';end if;
 update mw_kart.control c set abierto=p_abierto,revision=c.revision+1,docente=quien,actualizado=clock_timestamp()
 where c.id and c.revision=p_revision
 returning jsonb_build_object('abierto',c.abierto,'revision',c.revision) into result;
 if not found then raise exception 'Otro maestro cambió el estado. Actualiza antes de continuar.';end if;
 return result;
end $cambio$;

revoke all on function public.mw_kart_cambiar(boolean,integer) from public,anon,authenticated,service_role;
grant execute on function public.mw_kart_cambiar(boolean,integer) to authenticated;
notify pgrst, 'reload schema';
commit;

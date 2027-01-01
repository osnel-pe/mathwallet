-- MathyKart: acceso por ID del perfil. No acredita la identidad del jugador.
-- Requiere las versiones 08 y 09. No requiere 10. Únicamente para el servidor privado.
begin;
do $pre$
begin
 if to_regprocedure('public.mw_kart_v3_inicio(uuid,bigint[],integer,integer,text,boolean)') is null
  or to_regprocedure('public.mw_kart_estado()') is null
  or to_regprocedure('mw_kart.abonar_v3(bigint,integer,text,integer,text)') is null
  or not exists (select 1 from pg_catalog.pg_trigger
    where tgrelid=to_regclass('mw_kart.partidas') and tgname='mw_kart_control_salida' and tgenabled in ('O','A'))
 then raise exception 'Se requiere MathyKart v3 (08) y el control docente (09).'; end if;
end $pre$;

create or replace function public.mw_kart_v3_perfil_directo(p_alumno bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $perfil$
declare a record;
begin
 select x.id,btrim(x.grupo) as grupo,split_part(btrim(x.nombre),' ',1) as apodo,
  c.ciclo_escolar::text as ciclo, c.periodo_actual as periodo,mw_atelier.modelo(x.sexo::text) as modelo,coalesce(t.look,'{}'::jsonb) as avatar
 into a from public.alumnos x
 join public.configuracion_mathwallet c on c.id=1 left join mw_atelier.perfiles t on t.alumno=x.id
 where x.id=p_alumno and c.periodo_actual between 1 and 6 and btrim(x.grupo)~'^[12]';
 if not found or a.ciclo is null then raise exception 'Alumno no disponible o periodo inactivo.';end if;
 return jsonb_build_object('id',a.id,'name',left(a.apodo,24),'group',a.grupo,'grade',left(a.grupo,1)::int,
 'periodNumber',a.periodo,'cycle',a.ciclo,'period',a.ciclo||':'||a.periodo,'avatar',jsonb_build_object('modelo',coalesce(a.modelo,'H'),'look',a.avatar),
 'used',(select count(*) from mw_kart.partidas k where k.alumno=a.id and k.ciclo=a.ciclo and k.periodo=a.periodo));
end $perfil$;

create or replace function public.mw_kart_v3_inicio_directo(p_folio uuid,p_alumnos bigint[],p_pista integer,p_periodo integer,p_ciclo text,p_solo boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog as $inicio$
declare n integer;row_id bigint;cfg record;
begin
 select periodo_actual,ciclo_escolar into strict cfg from public.configuracion_mathwallet where id=1 for share;
 if p_folio is null or p_solo is null or (p_solo and cardinality(p_alumnos) is distinct from 1) or (not p_solo and coalesce(cardinality(p_alumnos),0) not between 3 and 20) or p_pista is null
  or p_pista not between 0 and 49 or cfg.periodo_actual is distinct from p_periodo
  or cfg.ciclo_escolar::text is distinct from p_ciclo then raise exception 'Carrera no disponible.';end if;
 if exists(select from mw_kart.partidas k where k.folio=p_folio) then
  if (select count(*) from mw_kart.partidas k where k.folio=p_folio)=cardinality(p_alumnos)
   and not exists(select from mw_kart.partidas k where k.folio=p_folio and
      (k.reglas<>3 or k.periodo<>p_periodo or k.ciclo<>p_ciclo or k.pista<>p_pista or not (k.alumno=any(p_alumnos))))
   and (select count(distinct x) from unnest(p_alumnos) x)=cardinality(p_alumnos) then return true;end if;
  raise exception 'Folio en uso.';
 end if;
 if (select count(distinct x) from unnest(p_alumnos) x)<>cardinality(p_alumnos) then raise exception 'Pilotos repetidos.';end if;
 for row_id in select a.id from public.alumnos a
  where a.id=any(p_alumnos) and btrim(a.grupo)~'^[12]' order by a.id for update of a
 loop
  select count(*) into n from mw_kart.partidas k where k.alumno=row_id and k.ciclo=p_ciclo and k.periodo=p_periodo;
  if n>=50 then raise exception 'Límite de 50 carreras.';end if;
  insert into mw_kart.partidas(folio,alumno,ciclo,periodo,pista,reglas)
   values(p_folio,row_id,p_ciclo,p_periodo,p_pista,3);
  perform mw_kart.abonar_v3(row_id,20,'MathyKart · pregunta de acceso',p_periodo,p_ciclo);
 end loop;
 if (select count(*) from mw_kart.partidas k where k.folio=p_folio)<>cardinality(p_alumnos) then raise exception 'Faltan pilotos habilitados.';end if;
 return true;
end $inicio$;


revoke all on function public.mw_kart_v3_perfil_directo(bigint),public.mw_kart_v3_inicio_directo(uuid,bigint[],int,int,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.mw_kart_v3_perfil_directo(bigint),public.mw_kart_v3_inicio_directo(uuid,bigint[],int,int,text,boolean) to service_role;
notify pgrst,'reload schema';
commit;

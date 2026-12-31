-- MathyKart v3 sobre 07_MathyKart.sql. Ejecutar completo en Supabase.
-- Mantiene las partidas previas, sus saldos y los vínculos existentes.
begin;
lock table mw_kart.partidas in access exclusive mode;
alter table mw_kart.partidas add column if not exists reglas integer not null default 2;
alter table mw_kart.partidas add column if not exists monedas integer;
alter table mw_kart.partidas drop constraint if exists partidas_premio_check;
alter table mw_kart.partidas drop constraint if exists kart_v3_importes;
alter table mw_kart.partidas add constraint kart_v3_importes check (
 (reglas=2 and (premio is null or premio between 0 and 7) and monedas is null) or
 (reglas=3 and ((premio is null and puesto is null and monedas is null) or
 (premio is not null and monedas is not null and monedas>=0 and
  premio=20+monedas+case when puesto between 1 and 5 then 12-puesto*2 else 0 end)))
);
revoke execute on function public.mw_kart_perfil(uuid,bigint,int),public.mw_kart_iniciar(uuid,bigint[],int,int,text),public.mw_kart_premio(uuid,bigint,int,int) from public,anon,authenticated,service_role;

create or replace function public.mw_kart_v3_perfil(p_uid uuid,p_alumno bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $perfil$
declare a record;
begin
 select x.id,btrim(x.grupo) as grupo,split_part(btrim(x.nombre),' ',1) as apodo,
  c.ciclo_escolar::text as ciclo, c.periodo_actual as periodo,mw_atelier.modelo(x.sexo::text) as modelo,coalesce(t.look,'{}'::jsonb) as avatar
 into a from mw_kart.vinculos v join public.alumnos x on x.id=v.alumno
 join public.configuracion_mathwallet c on c.id=1 left join mw_atelier.perfiles t on t.alumno=x.id
 where v.uid=p_uid and x.id=p_alumno and c.periodo_actual between 1 and 6 and btrim(x.grupo)~'^[12]';
 if not found or a.ciclo is null then raise exception 'Cuenta no vinculada o periodo inactivo.';end if;
 return jsonb_build_object('id',a.id,'name',left(a.apodo,24),'group',a.grupo,'grade',left(a.grupo,1)::int,
 'periodNumber',a.periodo,'cycle',a.ciclo,'period',a.ciclo||':'||a.periodo,'avatar',jsonb_build_object('modelo',coalesce(a.modelo,'H'),'look',a.avatar),
 'used',(select count(*) from mw_kart.partidas k where k.alumno=a.id and k.ciclo=a.ciclo and k.periodo=a.periodo));
end $perfil$;
create or replace function mw_kart.abonar_v3(p_alumno bigint,p_total int,p_causa text,p_periodo int,p_ciclo text)
returns int language plpgsql security definer set search_path=pg_catalog as $premio$
declare
 a record;actor_sistema uuid;campo text;meta_actual int;
 nuevo int;acumulado int;
 columnas text:='alumno_id,cantidad,causa,saldo_anterior,saldo_resultante,profesor_id,acumulado_anterior';
 valores text:='$1,$2,$10,$3,$4,$5,$6';
begin
 if p_total=0 then return 0;end if;
 if p_total is null or p_total<0 then raise exception 'Importe inválido.';end if;
 select coalesce(saldo,0) as saldo,coalesce(saldo_acumulado,0) as acumulado into strict a from public.alumnos where id=p_alumno for update;
 select actor into strict actor_sistema from mw_atelier.sistema where id;
 nuevo:=a.saldo+p_total;acumulado:=a.acumulado+p_total;
 update public.alumnos set saldo=nuevo,saldo_acumulado=acumulado,nivel=floor(nuevo/500.0)::int+1 where id=p_alumno;
 for campo in select attname::text from pg_attribute where attrelid='public.movimientos_mathcoins'::regclass
  and attnum>0 and not attisdropped and attgenerated='' and attidentity=''
  and attname in ('acumulado_resultante','acumulado_nuevo','acumulado_posterior','tipo','periodo','ciclo_escolar')
 loop
  columnas:=columnas||','||quote_ident(campo);
  valores:=valores||case campo when 'tipo' then ',''recompensa''' when 'periodo' then ',$8' when 'ciclo_escolar' then ',$9' else ',$7' end;
 end loop;
 execute 'insert into public.movimientos_mathcoins ('||columnas||') values ('||valores||')'
 using p_alumno,p_total,a.saldo,nuevo,actor_sistema,a.acumulado,acumulado,p_periodo,p_ciclo,p_causa;
 meta_actual:=case when p_periodo%2=1 then 500 else 1000 end;
 if a.acumulado<meta_actual and acumulado>=meta_actual and not exists(
  select from public.metas_mathcoins m where m.alumno_id=p_alumno and m.periodo=p_periodo and m.ciclo_escolar=p_ciclo and m.meta=meta_actual
 ) then
  insert into public.metas_mathcoins(alumno_id,periodo,ciclo_escolar,meta,acumulado_alcanzado,alcanzada_at)
  values(p_alumno,p_periodo,p_ciclo,meta_actual,acumulado,clock_timestamp());
 end if;
 if not exists(select from public.alumnos where id=p_alumno and saldo=nuevo and saldo_acumulado=acumulado) then raise exception 'No se confirmó el saldo.';end if;
 return p_total;
end $premio$;
revoke all on function mw_kart.abonar_v3(bigint,int,text,int,text) from public,anon,authenticated,service_role;

create or replace function public.mw_kart_v3_inicio(p_folio uuid,p_alumnos bigint[],p_pista integer,p_periodo integer,p_ciclo text,p_solo boolean)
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
 for row_id in select a.id from public.alumnos a join mw_kart.vinculos v on a.id=v.alumno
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

create or replace function public.mw_kart_v3_cierre(p_folio uuid,p_alumno bigint,p_puesto int,p_monedas int)
returns int language plpgsql security definer set search_path=pg_catalog as $cierre$
declare
 k mw_kart.partidas%rowtype; cfg record; bono int; importe int;
begin
 select * into strict k from mw_kart.partidas where folio=p_folio and alumno=p_alumno and reglas=3 for update;
 if k.premio is not null then return k.premio;end if;
 if p_monedas is null or p_monedas<0 or (p_puesto is not null and p_puesto not between 1 and 20) then
  raise exception 'Resultado inválido.';
 end if;
 if p_puesto is not null and clock_timestamp()<k.inicio+interval '60 seconds' then
  raise exception 'La carrera todavía no puede haber terminado.';
 end if;
 select periodo_actual,ciclo_escolar into strict cfg from public.configuracion_mathwallet where id=1 for share;
 if cfg.periodo_actual is distinct from k.periodo or cfg.ciclo_escolar::text is distinct from k.ciclo then
  raise exception 'El periodo ha cambiado.';
 end if;
 bono:=case when p_puesto between 1 and 5 then 12-2*p_puesto else 0 end;
 importe:=20+p_monedas+bono;
 update mw_kart.partidas set puesto=p_puesto,monedas=p_monedas,premio=importe where folio=p_folio and alumno=p_alumno;
 if p_monedas+bono>0 then
  perform mw_kart.abonar_v3(p_alumno,p_monedas+bono,
   format('MathyKart · %s monedas + %s por posición',p_monedas,bono),k.periodo,k.ciclo);
 end if;
 return importe;
end $cierre$;

revoke all on function public.mw_kart_v3_perfil(uuid,bigint),public.mw_kart_v3_inicio(uuid,bigint[],int,int,text,boolean),public.mw_kart_v3_cierre(uuid,bigint,int,int) from public,anon,authenticated;
grant execute on function public.mw_kart_v3_perfil(uuid,bigint),public.mw_kart_v3_inicio(uuid,bigint[],int,int,text,boolean),public.mw_kart_v3_cierre(uuid,bigint,int,int) to service_role;
notify pgrst, 'reload schema';
commit;

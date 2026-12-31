-- MathyKart | instalar en copia primero. No crea contraseñas, ni cambia permisos del resto de MathWallet.
begin;
do $pre$
begin
 perform id,grupo,sexo,nombre,saldo,saldo_acumulado,nivel from public.alumnos limit 0;
 perform periodo_actual,ciclo_escolar from public.configuracion_mathwallet where id=1;
 perform alumno_id,profesor_id,cantidad,causa,saldo_anterior,saldo_resultante,acumulado_anterior from public.movimientos_mathcoins limit 0;
 perform alumno_id,periodo,ciclo_escolar,meta,acumulado_alcanzado,alcanzada_at from public.metas_mathcoins limit 0;
 perform alumno,look from mw_atelier.perfiles limit 0;
 if exists(select from pg_constraint c join pg_attribute a on c.conrelid=a.attrelid and a.attnum=any(c.conkey)
  where c.conrelid='public.movimientos_mathcoins'::regclass and c.contype='f' and a.attname='profesor_id') then
  raise exception 'Se requiere adaptar la identidad del sistema de premios antes de continuar.';
 end if;
end $pre$;
create schema if not exists mw_kart;
revoke all on schema mw_kart from public,anon,authenticated;
create table if not exists mw_kart.vinculos(
 alumno bigint primary key references public.alumnos(id) on delete cascade,
 uid uuid not null unique references auth.users(id) on delete cascade
);
create table if not exists mw_kart.partidas(
 folio uuid not null, alumno bigint not null references public.alumnos(id) on delete cascade,
 ciclo text not null, periodo int not null check(periodo between 1 and 6),
 pista int not null check(pista between 0 and 49), inicio timestamptz not null default clock_timestamp(),
 puesto int check(puesto between 1 and 20), premio int check(premio between 0 and 7),
 primary key(folio,alumno)
);
create index if not exists kart_por_alumno on mw_kart.partidas(alumno,ciclo,periodo);
revoke all on all tables in schema mw_kart from public,anon,authenticated;
create or replace function public.mw_kart_perfil(p_uid uuid,p_alumno bigint,p_periodo int)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $perfil$
declare a record;
begin
 select x.id,btrim(x.grupo) as grupo,split_part(btrim(x.nombre),' ',1) as apodo,
  c.ciclo_escolar::text as ciclo, c.periodo_actual as periodo,mw_atelier.modelo(x.sexo::text) as modelo,coalesce(t.look,'{}'::jsonb) as avatar
 into a from mw_kart.vinculos v join public.alumnos x on x.id=v.alumno
 join public.configuracion_mathwallet c on c.id=1 left join mw_atelier.perfiles t on t.alumno=x.id
 where v.uid=p_uid and x.id=p_alumno and c.periodo_actual=p_periodo and btrim(x.grupo)~'^[12]';
 if not found or a.ciclo is null then raise exception 'Cuenta no vinculada o periodo inactivo.';end if;
 return jsonb_build_object('id',a.id,'name',left(a.apodo,24),'group',a.grupo,'grade',left(a.grupo,1)::int,
 'cycle',a.ciclo,'period',a.ciclo||':'||a.periodo,'avatar',jsonb_build_object('modelo',coalesce(a.modelo,'H'),'look',a.avatar),
 'used',(select count(*) from mw_kart.partidas k where k.alumno=a.id and k.ciclo=a.ciclo and k.periodo=a.periodo));
end $perfil$;
create or replace function public.mw_kart_iniciar(p_folio uuid,p_alumnos bigint[],p_pista integer,p_periodo integer,p_ciclo text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $inicio$
declare n integer;row_id bigint;cfg record;
begin
 select periodo_actual,ciclo_escolar into strict cfg from public.configuracion_mathwallet where id=1 for share;
 if p_folio is null or coalesce(cardinality(p_alumnos),0) not between 1 and 20 or p_pista is null
  or p_pista not between 0 and 49 or cfg.periodo_actual is distinct from p_periodo
  or cfg.ciclo_escolar::text is distinct from p_ciclo then raise exception 'Carrera no disponible.';end if;
 if (select count(distinct x) from unnest(p_alumnos) x)<>cardinality(p_alumnos) then raise exception 'Pilotos repetidos.';end if;
 for row_id in select a.id from public.alumnos a join mw_kart.vinculos v on a.id=v.alumno
  where a.id=any(p_alumnos) and btrim(a.grupo)~'^[12]' order by a.id for update of a
 loop
  select count(*) into n from mw_kart.partidas k where k.alumno=row_id and k.ciclo=p_ciclo and k.periodo=p_periodo;
  if n>=50 then raise exception 'Límite de 50 carreras.';end if;
  insert into mw_kart.partidas(folio,alumno,ciclo,periodo,pista) values(p_folio,row_id,p_ciclo,p_periodo,p_pista);
 end loop;
 if (select count(*) from mw_kart.partidas k where k.folio=p_folio)<>cardinality(p_alumnos) then raise exception 'Faltan pilotos habilitados.';end if;
 return true;
end $inicio$;
create or replace function public.mw_kart_premio(p_folio uuid,p_alumno bigint,p_puesto int,p_total int)
returns int language plpgsql security definer set search_path=pg_catalog as $premio$
declare
 k mw_kart.partidas%rowtype; a record;cfg record;actor_sistema uuid;campo text;meta_actual int;
 nuevo int;acumulado int;
 columnas text:='alumno_id,cantidad,causa,saldo_anterior,saldo_resultante,profesor_id,acumulado_anterior';
 valores text:='$1,$2,''MathyKart · carrera'',$3,$4,$5,$6';
begin
 select * into strict k from mw_kart.partidas where folio=p_folio and alumno=p_alumno for update;
 if k.premio is not null then return k.premio;end if;
 if p_puesto is null or p_total is null or p_puesto not between 1 and 20 or p_total not between 0 and 7
  or (p_puesto>5 and p_total>3) or clock_timestamp()<k.inicio+interval '60 seconds' then
  raise exception 'Resultado no válido.';
 end if;
 select periodo_actual,ciclo_escolar into strict cfg from public.configuracion_mathwallet where id=1 for share;
 if cfg.periodo_actual is distinct from k.periodo or cfg.ciclo_escolar::text is distinct from k.ciclo then
  raise exception 'El periodo ha cambiado.';
 end if;
 update mw_kart.partidas set puesto=p_puesto,premio=p_total where folio=p_folio and alumno=p_alumno;
 if p_total=0 then return 0;end if;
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
 using p_alumno,p_total,a.saldo,nuevo,actor_sistema,a.acumulado,acumulado,cfg.periodo_actual,cfg.ciclo_escolar;
 meta_actual:=case when cfg.periodo_actual%2=1 then 500 else 1000 end;
 if a.acumulado<meta_actual and acumulado>=meta_actual and not exists(
  select from public.metas_mathcoins m where m.alumno_id=p_alumno and m.periodo=cfg.periodo_actual and m.ciclo_escolar=cfg.ciclo_escolar and m.meta=meta_actual
 ) then
  insert into public.metas_mathcoins(alumno_id,periodo,ciclo_escolar,meta,acumulado_alcanzado,alcanzada_at)
  values(p_alumno,cfg.periodo_actual,cfg.ciclo_escolar,meta_actual,acumulado,clock_timestamp());
 end if;
 if not exists(select from public.alumnos where id=p_alumno and saldo=nuevo and saldo_acumulado=acumulado) then raise exception 'No se confirmó el saldo.';end if;
 return p_total;
end $premio$;
revoke all on function public.mw_kart_perfil(uuid,bigint,int),public.mw_kart_iniciar(uuid,bigint[],int,int,text),public.mw_kart_premio(uuid,bigint,int,int) from public,anon,authenticated;
grant execute on function public.mw_kart_perfil(uuid,bigint,int),public.mw_kart_iniciar(uuid,bigint[],int,int,text),public.mw_kart_premio(uuid,bigint,int,int) to service_role;
commit;

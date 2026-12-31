-- MathWallet. Primero probar en una copia de la BD. No sustituye funciones existentes.
-- Si no existe mw_registrar_movimiento con la firma esperada, se cancela todo.
begin;
do $$
begin
 if not exists(select from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='mw_registrar_movimiento'
    and p.proargnames[1:4]=array['p_alumno_id','p_cantidad','p_causa','p_tipo']
    and p.pronargs=4 and p.proargtypes[0]='bigint'::regtype
    and p.proargtypes[1]='integer'::regtype and p.proargtypes[2]='text'::regtype
    and p.proargtypes[3]='text'::regtype) then
    raise exception 'Falta la función original mw_registrar_movimiento o su firma difiere. Revisar 00_revision_solo_lectura.sql.';
 end if;
 perform id,grupo,saldo,saldo_acumulado,nivel from public.alumnos limit 0;
 perform alumno_id,cantidad,causa,saldo_anterior,saldo_resultante,profesor_id from public.movimientos_mathcoins limit 0;
 perform alumno_id,periodo,ciclo_escolar,meta,acumulado_alcanzado,alcanzada_at from public.metas_mathcoins limit 0;
 perform id,periodo_actual,ciclo_escolar from public.configuracion_mathwallet limit 0;
 if not exists(select from public.configuracion_mathwallet where id=1 and periodo_actual between 1 and 6 and ciclo_escolar is not null) then
   raise exception 'Falta un ciclo escolar activo.';
 end if;
end $$;
create schema if not exists mw_bonos;
revoke all on schema mw_bonos from public, anon, authenticated;
create table if not exists mw_bonos.docentes(
 uid uuid primary key references auth.users(id) on delete cascade
);
create table if not exists mw_bonos.entregas(
 folio uuid primary key, docente uuid not null, solicitud jsonb not null, comprobante jsonb not null,
 creado timestamptz not null default clock_timestamp()
);
create table if not exists mw_bonos.calendario(
 id integer primary key check(id=1), modo text not null check(modo in ('mensual','personalizado','pausado')),
 rangos jsonb not null default '[]', revision integer not null default 1, docente uuid, cambiado timestamptz
);
insert into mw_bonos.calendario(id,modo) values(1,'mensual') on conflict do nothing;
create table if not exists mw_bonos.claves(
 alumno bigint primary key references public.alumnos(id) on delete cascade,
 huella bytea not null, emisor uuid not null, creada timestamptz not null default clock_timestamp()
);
create table if not exists mw_bonos.giros(
 alumno bigint not null references public.alumnos(id) on delete cascade,
 dia date not null, imagenes integer[] not null, premio int not null check(premio in (4,8,20)),
 creado timestamptz not null default clock_timestamp(), primary key(alumno,dia)
);
revoke all on all tables in schema mw_bonos from public,anon,authenticated;
create or replace function mw_bonos.docente() returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if not exists(select from mw_bonos.docentes where uid=auth.uid()) then
   raise exception 'Este docente no tiene autorización para los bonos. Consulta al administrador.';
 end if;
 return auth.uid();
end $$;

create or replace function public.mw_revisar_grupal(p_grupos text[],p_grados int[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare ids text[]; ref text; destino text; cfg record;
begin
 perform mw_bonos.docente();
 if p_grupos is null or p_grados is null or cardinality(p_grupos)>200 or cardinality(p_grados)>2
   or exists(select from unnest(p_grados) n where n is null or n not in (1,2))
   or exists(select from unnest(p_grupos) g where g is null or btrim(g)!~'^[12]' or length(g)>70) then
   raise exception 'Selección no válida.';
 end if;
 select periodo_actual,ciclo_escolar into strict cfg from public.configuracion_mathwallet where id=1;
 select array_agg(a.id::text order by a.id),
   encode(sha256(convert_to(jsonb_build_array(cfg.ciclo_escolar,cfg.periodo_actual,
   jsonb_agg(jsonb_build_array(a.id,a.grupo) order by a.id))::text,'UTF8')),'hex')
 into ids,ref from public.alumnos a
 where btrim(a.grupo)~'^[12]' and (btrim(a.grupo)=any(p_grupos)
    or left(btrim(a.grupo),1)=any(p_grados::text[]));
 if ids is null then raise exception 'No hay alumnos en esa selección.'; end if;
 select string_agg(label,', ' order by label) into destino from (
   select distinct n::text||'º' as label from unnest(p_grados) n
   union select distinct g from unnest(p_grupos) g where left(g,1)<>all(p_grados::text[])
 ) selec;
 return jsonb_build_object('ids',ids,'revision',ref,'destino',destino);
end $$;

create or replace function public.mw_entregar_grupal(p_grupos text[],p_grados int[],p_cantidad int,
  p_motivo text,p_folio uuid,p_revision text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare quien uuid:=mw_bonos.docente(); antes record; respuesta jsonb; vista jsonb;
  datos jsonb; previo mw_bonos.entregas%rowtype; total int; id_num bigint;
begin
 if p_folio is null or p_revision is null or p_cantidad is null or p_cantidad not between 1 and 100000
  or p_motivo is null or length(btrim(p_motivo)) not between 1 and 220 then raise exception 'Datos de la recompensa no válidos.';end if;
 datos:=jsonb_build_array(p_grupos,p_grados,p_cantidad,btrim(p_motivo),p_revision);
 perform pg_advisory_xact_lock(hashtextextended(p_folio::text,0));
 select * into previo from mw_bonos.entregas where folio=p_folio;
 if found then
   if previo.docente<>quien or previo.solicitud<>datos then raise exception 'El folio pertenece a otra operación.';end if;
   return previo.comprobante;
 end if;
 perform 1 from public.configuracion_mathwallet where id=1 for share;
 lock table public.alumnos in share row exclusive mode;
 vista:=public.mw_revisar_grupal(p_grupos,p_grados);
 if vista->>'revision'<>p_revision then raise exception 'Cambió el periodo o la lista de alumnos. Revisa la selección de nuevo.';end if;
 total:=jsonb_array_length(vista->'ids');
 for id_num in select value::bigint from jsonb_array_elements_text(vista->'ids') order by value::bigint loop
    select saldo,saldo_acumulado into strict antes from public.alumnos where id=id_num;
    perform public.mw_registrar_movimiento(p_alumno_id=>id_num::bigint,p_cantidad=>p_cantidad,
     p_causa=>'Recompensa grupal · '||btrim(p_motivo),p_tipo=>'recompensa');
    if not exists(select from public.alumnos a where a.id=id_num and a.saldo=coalesce(antes.saldo,0)+p_cantidad
           and a.saldo_acumulado=coalesce(antes.saldo_acumulado,0)+p_cantidad) then
      raise exception 'La función original no acreditó ambos saldos. Se canceló toda la entrega.';
    end if;
 end loop;
 respuesta:=jsonb_build_object('folio',p_folio,'alumnos',total,'cantidad',p_cantidad,
  'destino',vista->>'destino','motivo',btrim(p_motivo),'fecha',to_char(clock_timestamp() at time zone 'America/Hermosillo','DD/MM/YYYY HH24:MI'));
 insert into mw_bonos.entregas(folio,docente,solicitud,comprobante) values(p_folio,quien,datos,respuesta);
 return respuesta;
end $$;
create or replace function public.mw_recibos_grupales() returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare quien uuid:=mw_bonos.docente();
begin
 return (select coalesce(jsonb_agg(comprobante order by creado desc),'[]'::jsonb)
  from (select comprobante,creado from mw_bonos.entregas where docente=quien order by creado desc limit 10) r);
end $$;

create or replace function public.mw_calendario_juego()
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform mw_bonos.docente();
 return (select jsonb_build_object('modo',modo,'rangos',rangos,'revision',revision,
   'hoy',to_char(clock_timestamp() at time zone 'America/Hermosillo','YYYY-MM-DD'))
   from mw_bonos.calendario where id=1);
end $$;
create or replace function public.mw_guardar_calendario(p_modo text,p_rangos jsonb,p_revision integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare quien uuid:=mw_bonos.docente(); r jsonb; inicio date; fin date;
begin
 if p_modo is null or p_modo not in ('mensual','personalizado','pausado')
    or p_rangos is null or jsonb_typeof(p_rangos)<>'array' then raise exception 'Calendario inválido.';end if;
 if jsonb_array_length(p_rangos)>60 or length(p_rangos::text)>6000 then raise exception 'Demasiados intervalos.';end if;
 for r in select value from jsonb_array_elements(p_rangos) loop
   if jsonb_typeof(r)<>'object' or coalesce(r->>'inicio','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    or coalesce(r->>'fin','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Fechas incorrectas.'; end if;
   inicio:=(r->>'inicio')::date;fin:=(r->>'fin')::date;
   if fin<inicio or (select count(*) from jsonb_array_elements(p_rangos) b
        where (b->>'inicio')::date<=fin and (b->>'fin')::date>=inicio)>1 then
     raise exception 'Hay fechas invertidas o superpuestas.';
   end if;
 end loop;
 update mw_bonos.calendario set modo=p_modo,rangos=p_rangos,revision=revision+1,
    docente=quien,cambiado=clock_timestamp() where id=1 and revision=p_revision;
 if not found then raise exception 'Otro maestro modificó el calendario. Recarga antes de guardar.'; end if;
 return public.mw_calendario_juego();
end $$;
create or replace function public.mw_clave_juego(p_alumno bigint)
returns text language plpgsql security definer set search_path=pg_catalog as $$
declare quien uuid:=mw_bonos.docente(); clave text:=substr(replace(gen_random_uuid()::text,'-',''),1,20);
begin
 if not exists(select from public.alumnos where id=p_alumno and btrim(grupo)~'^[12]') then
   raise exception 'Alumno no habilitado.';
 end if;
 insert into mw_bonos.claves(alumno,huella,emisor) values(p_alumno,sha256(convert_to(clave,'UTF8')),quien)
 on conflict(alumno) do update set huella=excluded.huella,emisor=quien,creada=clock_timestamp();
 return clave;
end $$;

create or replace function mw_bonos.estado(p_alumno bigint,p_clave text,p_girar boolean,p_dia date)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare cfg mw_bonos.calendario%rowtype; premio_dia mw_bonos.giros%rowtype;
  hoy date; siguiente date; permitido boolean; emisor_id uuid; sal record;
  caras int[]; pago int; resultado jsonb; curso record; nuevo integer; meta_actual integer;
begin
 if p_clave is null or p_clave !~ '^[a-f0-9]{20}$' then raise exception 'Clave no válida. Solicita una al maestro.';end if;
 select c.emisor into emisor_id from mw_bonos.claves c join mw_bonos.docentes d on d.uid=c.emisor
   where c.alumno=p_alumno and c.huella=sha256(convert_to(p_clave,'UTF8')) for share of c,d;
 if not found then raise exception 'Clave no válida. Solicita una al maestro.';end if;
 select * into strict cfg from mw_bonos.calendario where id=1 for share;
 select ciclo_escolar,periodo_actual into strict curso from public.configuracion_mathwallet where id=1 for share;
 select saldo,saldo_acumulado into sal from public.alumnos where id=p_alumno and btrim(grupo)~'^[12]' for update;
 if not found then raise exception 'Alumno no habilitado.';end if;
 hoy:=(clock_timestamp() at time zone 'America/Hermosillo')::date;
 permitido:=cfg.modo<>'pausado' and ((cfg.modo='mensual' and extract(day from hoy)<=15)
   or exists(select from jsonb_array_elements(cfg.rangos) r where hoy between (r->>'inicio')::date and (r->>'fin')::date));
 if not permitido and cfg.modo<>'pausado' then
   select min((r->>'inicio')::date) into siguiente from jsonb_array_elements(cfg.rangos) r where (r->>'inicio')::date>hoy;
   if cfg.modo='mensual' then siguiente:=least(siguiente,(date_trunc('month',hoy::timestamp)+interval '1 month')::date); end if;
 end if;
 select * into premio_dia from mw_bonos.giros where alumno=p_alumno and dia=hoy;
 if p_girar and p_dia is distinct from hoy then raise exception 'Cambió el día. Actualiza la disponibilidad antes de girar.'; end if;
 if p_girar and premio_dia.alumno is null then
   if not permitido then raise exception 'El juego está cerrado. Actualiza la disponibilidad.';end if;
   caras:=array[floor(random()*5)::int,floor(random()*5)::int,floor(random()*5)::int];
   pago:=case when caras[1]=caras[2] and caras[2]=caras[3] then 20
      when caras[1]=caras[2] or caras[2]=caras[3] or caras[1]=caras[3] then 8 else 4 end;
   insert into mw_bonos.giros(alumno,dia,imagenes,premio) values(p_alumno,hoy,caras,pago) returning * into premio_dia;
   -- Adaptador de juego: comprobar fórmula de nivel, metas y columnas con el esquema actual.
   -- El emisor autorizó la clave; no se suplanta una sesión de docente.
   nuevo:=coalesce(sal.saldo,0)+pago;
   update public.alumnos set saldo=nuevo,saldo_acumulado=coalesce(sal.saldo_acumulado,0)+pago,
       nivel=floor(nuevo/500.0)::int+1 where id=p_alumno;
   insert into public.movimientos_mathcoins(alumno_id,cantidad,causa,saldo_anterior,saldo_resultante,profesor_id)
      values(p_alumno,pago,'Juego diario · Las cinco imágenes',coalesce(sal.saldo,0),nuevo,emisor_id);
   meta_actual:=case when curso.periodo_actual%2=1 then 500 else 1000 end;
   if coalesce(sal.saldo_acumulado,0)<meta_actual and coalesce(sal.saldo_acumulado,0)+pago>=meta_actual
   and not exists(select from public.metas_mathcoins m where m.alumno_id=p_alumno and m.periodo=curso.periodo_actual
   and m.ciclo_escolar=curso.ciclo_escolar and m.meta=meta_actual) then
     insert into public.metas_mathcoins(alumno_id,periodo,ciclo_escolar,meta,acumulado_alcanzado,alcanzada_at)
     values(p_alumno,curso.periodo_actual,curso.ciclo_escolar,meta_actual,coalesce(sal.saldo_acumulado,0)+pago,clock_timestamp());
   end if;
   select saldo,saldo_acumulado into strict sal from public.alumnos where id=p_alumno;
 end if;
 if premio_dia.alumno is not null then
   resultado:=jsonb_build_object('imagenes',premio_dia.imagenes,'premio',premio_dia.premio);
 end if;
 return jsonb_build_object('hoy',to_char(hoy,'YYYY-MM-DD'),'abierto',permitido,'proximo',to_char(siguiente,'YYYY-MM-DD'),
   'resultado',resultado,'saldo',sal.saldo,'acumulado',sal.saldo_acumulado);
end $$;
create or replace function public.mw_estado_juego(p_alumno bigint,p_clave text)
returns jsonb language sql security definer set search_path=pg_catalog as $$
 select mw_bonos.estado(p_alumno,p_clave,false,null);
$$;
create or replace function public.mw_girar_juego(p_alumno bigint,p_clave text,p_dia date)
returns jsonb language sql security definer set search_path=pg_catalog as $$
 select mw_bonos.estado(p_alumno,p_clave,true,p_dia);
$$;
revoke all on all functions in schema mw_bonos from public,anon,authenticated;
revoke all on function public.mw_revisar_grupal(text[],int[]),public.mw_entregar_grupal(text[],int[],int,text,uuid,text),
 public.mw_recibos_grupales(),public.mw_clave_juego(bigint),public.mw_calendario_juego(),
 public.mw_guardar_calendario(text,jsonb,int),public.mw_estado_juego(bigint,text),public.mw_girar_juego(bigint,text,date)
 from public,anon,authenticated;
grant execute on function public.mw_revisar_grupal(text[],int[]),public.mw_entregar_grupal(text[],int[],int,text,uuid,text),
 public.mw_recibos_grupales(),public.mw_clave_juego(bigint),public.mw_calendario_juego(),
 public.mw_guardar_calendario(text,jsonb,int) to authenticated;
grant execute on function public.mw_estado_juego(bigint,text),public.mw_girar_juego(bigint,text,date) to anon,authenticated;
notify pgrst,'reload schema';
commit;

-- MathWallet | 04 · Vestidor. Instalar en una copia de prueba antes de publicar.
-- Requiere el parche sin clave, con el sistema de bonos y docentes autorizados.
-- Las compras no afectan el acumulado, las metas ni el ranking.
begin;
do $check$
declare extra text;
begin
 if to_regprocedure('mw_bonos.docente()') is null or to_regclass('mw_bonos.docentes') is null then
   raise exception 'Falta el parche de bonos. No se aplico la instalacion.';
 end if;
 perform id,grupo,sexo,saldo,saldo_acumulado,nivel from public.alumnos limit 0;
 perform id,periodo_actual,ciclo_escolar from public.configuracion_mathwallet limit 0;
 perform alumno_id,profesor_id,cantidad,causa,saldo_anterior,saldo_resultante,acumulado_anterior
  from public.movimientos_mathcoins limit 0;
 select string_agg(a.attname::text,', ' order by a.attnum) into extra
 from pg_catalog.pg_attribute a
 where a.attrelid='public.movimientos_mathcoins'::regclass and a.attnum>0
   and not a.attisdropped and a.attnotnull and not a.atthasdef and a.attidentity='' and a.attgenerated=''
   and a.attname not in ('alumno_id','profesor_id','cantidad','causa','saldo_anterior','saldo_resultante',
      'acumulado_anterior','acumulado_resultante','acumulado_nuevo','acumulado_posterior','tipo','periodo','ciclo_escolar');
 if extra is not null then raise exception 'Faltan campos en el adaptador de compras: %',extra;end if;
end;
$check$;
create schema if not exists mw_atelier;
revoke all on schema mw_atelier from public,anon,authenticated;
create table if not exists mw_atelier.catalogo(
 grupo text not null, pieza text not null, modelo text not null check(modelo in ('H','M','*')),
 precio int not null check(precio=0 or precio between 2 and 5),
 etiqueta text not null, primary key(grupo,pieza)
);
insert into mw_atelier.catalogo(grupo,pieza,modelo,precio,etiqueta) values
 ('ropa','basica','*',0,'Camiseta usada'),
 ('ropa','marin','*',2,'Camiseta Marin'),
 ('ropa','polo','*',3,'Polo Riviera'),
 ('ropa','denim','*',4,'Chamarra denim'),
 ('ropa','bomber','*',4,'Bomber Neon'),
 ('ropa','cuero','*',5,'Chamarra de piel'),
 ('ropa','abrigo','*',5,'Abrigo camel'),
 ('ropa','sastre','*',5,'Traje Étoile'),
 ('ropa','blazer','*',4,'Blazer de seda'),
 ('ropa','hoodie','*',3,'Sudadera urbana'),
 ('pelo','despeinado','*',0,'Despeinado'),
 ('pelo','raya','H',2,'Raya clásica'),
 ('pelo','fade','H',3,'Degradado'),
 ('pelo','fleco','H',2,'Fleco libre'),
 ('pelo','rizo','H',4,'Rizos altos'),
 ('pelo','plata','H',5,'Plata'),
 ('pelo','bob','M',2,'Bob parisino'),
 ('pelo','coleta','M',3,'Coleta alta'),
 ('pelo','ondas','M',4,'Ondas'),
 ('pelo','afro','M',4,'Rizos largos'),
 ('pelo','rosa','M',5,'Rosa pastel'),
 ('piel','blanco','*',0,'Blanco'),
 ('piel','trigueno','*',0,'Trigueñito'),
 ('piel','verde','*',0,'Verde'),
 ('ojos','miel','*',0,'Miel'),
 ('ojos','azul','*',0,'Azul'),
 ('ojos','jade','*',0,'Jade'),
 ('ojos','cafe','*',0,'Café'),
 ('ojos','violeta','*',0,'Violeta'),
 ('cuello','nada','*',0,'Sin accesorio'),
 ('cuello','corbata','*',3,'Corbata de seda'),
 ('cuello','mono','*',3,'Moño de gala'),
 ('cuello','plataf','*',2,'Cadena de plata'),
 ('cuello','dorado','*',4,'Cadena de oro'),
 ('cuello','doble','*',5,'Doble cadena'),
 ('cuello','perlas','*',4,'Perlas'),
 ('aretes','nada','M',0,'Sin aretes'),
 ('aretes','punto','M',2,'Brillantes'),
 ('aretes','aros','M',3,'Aros de oro'),
 ('aretes','gota','M',4,'Gotas de cristal'),
 ('aretes','estrella','M',5,'Estrellas')
on conflict(grupo,pieza) do update set modelo=excluded.modelo,precio=excluded.precio,etiqueta=excluded.etiqueta;
create table if not exists mw_atelier.perfiles(
 alumno bigint primary key references public.alumnos(id) on delete cascade,
 look jsonb not null, revision integer not null, actualizado timestamptz not null default now()
);
create table if not exists mw_atelier.armario(
 alumno bigint references public.alumnos(id) on delete cascade,grupo text,pieza text,
 precio integer not null, comprado timestamptz not null default now(),
 primary key(alumno,grupo,pieza), foreign key(grupo,pieza) references mw_atelier.catalogo(grupo,pieza)
);
create table if not exists mw_atelier.accesos(
 alumno bigint primary key references public.alumnos(id) on delete cascade,
 emisor uuid not null, codigo bytea, vence_codigo timestamptz,
 sesion bytea, vence_sesion timestamptz
);
create table if not exists mw_atelier.recibos(
 alumno bigint references public.alumnos(id) on delete cascade, folio uuid,
 solicitud jsonb not null, total int not null, creado timestamptz not null default now(),
 primary key(alumno,folio)
);
revoke all on all tables in schema mw_atelier from public,anon,authenticated;
-- M puede significar masculino (M/F) o mujer (H/M). No se adivina por el nombre.
create or replace function mw_atelier.modelo(p_sexo text) returns text
language sql stable set search_path=pg_catalog as $model$
 select case
  when upper(btrim(p_sexo)) in ('H','HOMBRE','MASCULINO','MASCULINA','NIÑO','MALE','V','VARÓN','VARON') then 'H'
  when upper(btrim(p_sexo)) in ('F','FEMENINO','FEMENINA','MUJER','NIÑA','FEMALE') then 'M'
  when upper(btrim(p_sexo))='M' then
    (select case when bool_or(s in ('H','HOMBRE','V')) and not bool_or(s='F') then 'M'
                 when bool_or(s='F') and not bool_or(s in ('H','HOMBRE','V')) then 'H' else null end
     from (select upper(btrim(sexo::text)) as s from public.alumnos) q)
  else null end;
$model$;
create or replace function mw_atelier.verificar(p_alumno bigint,p_sesion uuid) returns uuid
language plpgsql security definer set search_path=pg_catalog as $auth$
declare responsable uuid;
begin
 select a.emisor into responsable from mw_atelier.accesos a
 join mw_bonos.docentes d on d.uid=a.emisor
 where a.alumno=p_alumno and a.vence_sesion>clock_timestamp()
   and a.sesion=sha256(convert_to(p_sesion::text,'UTF8')) for share of a;
 if not found then raise exception 'Vincula tu vestidor con un docente autorizado.'; end if;
 return responsable;
end;
$auth$;
-- Solo los docentes autorizados para gestionar MC grupales generan o revocan accesos.
create or replace function public.mw_atelier_codigo(p_alumno bigint,p_revocar boolean)
returns text language plpgsql security definer set search_path=pg_catalog as $issue$
declare quien uuid:=mw_bonos.docente(); clave text;
begin
 if not exists(select from public.alumnos where id=p_alumno and btrim(grupo)~'^[12]') then
   raise exception 'Alumno no habilitado.';
 end if;
 if p_revocar then delete from mw_atelier.accesos where alumno=p_alumno;return null;end if;
 clave:=upper(left(replace(gen_random_uuid()::text,'-',''),16));
 insert into mw_atelier.accesos(alumno,emisor,codigo,vence_codigo)
 values(p_alumno,quien,sha256(convert_to(clave,'UTF8')),clock_timestamp()+interval '10 minutes')
 on conflict(alumno) do update set emisor=excluded.emisor,codigo=excluded.codigo,
   vence_codigo=excluded.vence_codigo,sesion=null,vence_sesion=null;
 return clave;
end;
$issue$;
create or replace function public.mw_atelier_activar(p_alumno bigint,p_codigo text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $activate$
declare token uuid:=gen_random_uuid();
begin
 update mw_atelier.accesos a set codigo=null,vence_codigo=null,
   sesion=sha256(convert_to(token::text,'UTF8')),vence_sesion=clock_timestamp()+interval '30 days'
 where a.alumno=p_alumno and a.vence_codigo>clock_timestamp()
   and a.codigo=sha256(convert_to(upper(regexp_replace(p_codigo,'[[:space:]-]','','g')),'UTF8'))
   and exists(select from mw_bonos.docentes d where d.uid=a.emisor);
 if not found then raise exception 'Código incorrecto, usado o vencido. Pide otro a tu maestro.';end if;
 return token;
end;
$activate$;
create or replace function public.mw_atelier_cerrar(p_alumno bigint,p_sesion uuid)
returns void language sql security definer set search_path=pg_catalog as $close$
 update mw_atelier.accesos set sesion=null,vence_sesion=null
 where alumno=p_alumno and sesion=sha256(convert_to(p_sesion::text,'UTF8'));
$close$;
-- Solo los retratos públicos. Nunca se entregan claves ni inventarios al ranking.
create or replace function public.mw_atelier_perfiles(p_ids bigint[])
returns jsonb language sql stable security definer set search_path=pg_catalog as $avatars$
 select coalesce(jsonb_object_agg(a.id::text,jsonb_build_object('modelo',mw_atelier.modelo(a.sexo::text),
 'look',coalesce(p.look,'{}'::jsonb))), '{}'::jsonb)
 from public.alumnos a left join mw_atelier.perfiles p on p.alumno=a.id
 where a.id=any(p_ids) and cardinality(p_ids)<=20 and btrim(a.grupo)~'^[12]';
$avatars$;
create or replace function public.mw_atelier_abrir(p_alumno bigint,p_sesion uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $closet$
declare r jsonb;
begin
 perform mw_atelier.verificar(p_alumno,p_sesion);
 select jsonb_build_object('modelo',mw_atelier.modelo(a.sexo::text),'saldo',a.saldo,
    'look',coalesce(p.look,'{}'::jsonb),'revision',coalesce(p.revision,0),
    'owned',coalesce((select jsonb_agg(i.grupo||':'||i.pieza) from mw_atelier.armario i where i.alumno=a.id),'[]'::jsonb))
 into strict r from public.alumnos a left join mw_atelier.perfiles p on p.alumno=a.id
 where a.id=p_alumno and btrim(a.grupo)~'^[12]';
 return r;
end;
$closet$;
create or replace function public.mw_atelier_guardar(p_alumno bigint,p_sesion uuid,p_look jsonb,
 p_revision int,p_total int,p_folio uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $save$
declare
 emisor uuid; a record; cfg record; anterior mw_atelier.recibos%rowtype; modelo text;
 coste int; cuantos int; resumen text; rev int; motivo text; cambios bigint;
 columnas text:='alumno_id,profesor_id,cantidad,causa,saldo_anterior,saldo_resultante,acumulado_anterior';
 valores text:='$1,$2,$3,$4,$5,$6,$7';
 campo text;
begin
 emisor:=mw_atelier.verificar(p_alumno,p_sesion);
 if p_folio is null or p_revision is null or p_total is null or p_total not between 0 and 30
   or p_look is null or jsonb_typeof(p_look)<>'object' or length(p_look::text)>400 then
   raise exception 'Selección no válida.';
 end if;
 select periodo_actual,ciclo_escolar into strict cfg from public.configuracion_mathwallet where id=1 for share;
 select sexo,saldo,saldo_acumulado into a from public.alumnos
 where id=p_alumno and btrim(grupo)~'^[12]' for update;
 if not found then raise exception 'Alumno no habilitado.';end if;
 select * into anterior from mw_atelier.recibos where alumno=p_alumno and folio=p_folio;
 if found then
    if anterior.solicitud<>p_look or anterior.total<>p_total then raise exception 'Folio no válido.'; end if;
    return public.mw_atelier_abrir(p_alumno,p_sesion);
 end if;
 modelo:=mw_atelier.modelo(a.sexo::text);
 if modelo is null then raise exception 'El maestro debe verificar el modelo de tu perfil.';end if;
 select coalesce((select revision from mw_atelier.perfiles where alumno=p_alumno),0) into rev;
 if rev<>p_revision then raise exception 'Tu vestidor cambió. Vuelve a abrirlo antes de guardar.'; end if;
 if not (p_look ?& array['ropa','pelo','piel','ojos','cuello','aretes'])
    or (select count(*) from jsonb_object_keys(p_look))<>6
    or (modelo='H' and p_look->>'aretes' is distinct from 'nada') then
   raise exception 'Selección no permitida para este modelo.';
 end if;
 select count(*),coalesce(sum(c.precio) filter(where i.pieza is null),0),
        string_agg(c.etiqueta,', ' order by c.grupo) filter(where i.pieza is null and c.precio>0)
 into cuantos,coste,resumen
 from jsonb_each_text(p_look) j
 join mw_atelier.catalogo c on c.grupo=j.key and c.pieza=j.value and c.modelo in ('*',modelo)
 left join mw_atelier.armario i on i.alumno=p_alumno and i.grupo=c.grupo and i.pieza=c.pieza
 where not (modelo='H' and j.key='aretes');
 if cuantos<>(case when modelo='H' then 5 else 6 end) then raise exception 'Pieza no disponible.';end if;
 if coste<>p_total then raise exception 'El precio cambió. Vuelve a abrir el vestidor.';end if;
 if coste>coalesce(a.saldo,0) then raise exception 'No tienes suficientes MC disponibles.';end if;
 if coste>0 then
   if cfg.ciclo_escolar is null or cfg.periodo_actual is null then raise exception 'Falta un periodo escolar activo.';end if;
   motivo:='Vestidor · '||resumen;
   update public.alumnos set saldo=a.saldo-coste,nivel=floor((a.saldo-coste)/500.0)::int+1
   where id=p_alumno;
   -- Forma de registro compatible con el adaptador de premios 03 y los campos opcionales.
   for campo in select attname::text from pg_catalog.pg_attribute
     where attrelid='public.movimientos_mathcoins'::regclass and attnum>0
       and not attisdropped and attgenerated='' and attidentity=''
       and attname in ('acumulado_resultante','acumulado_nuevo','acumulado_posterior','tipo','periodo','ciclo_escolar')
   loop
     columnas:=columnas||','||quote_ident(campo);
     valores:=valores||case campo when 'tipo' then ',''compra''' when 'periodo' then ',$8'
       when 'ciclo_escolar' then ',$9' else ',$7' end;
   end loop;
   execute 'insert into public.movimientos_mathcoins ('||columnas||') values ('||valores||')'
   using p_alumno,emisor,-coste,motivo,a.saldo,a.saldo-coste,coalesce(a.saldo_acumulado,0),
          cfg.periodo_actual,cfg.ciclo_escolar;
   get diagnostics cambios=row_count;
   if cambios<>1 or not exists(select from public.alumnos where id=p_alumno and saldo=a.saldo-coste
       and saldo_acumulado is not distinct from a.saldo_acumulado) then
     raise exception 'No se pudo confirmar la compra. No se descontaron MC.';
   end if;
   insert into mw_atelier.armario(alumno,grupo,pieza,precio)
     select p_alumno,c.grupo,c.pieza,c.precio from jsonb_each_text(p_look) j
     join mw_atelier.catalogo c on c.grupo=j.key and c.pieza=j.value and c.modelo in ('*',modelo)
     where c.precio>0 on conflict(alumno,grupo,pieza) do nothing;
 end if;
 insert into mw_atelier.perfiles(alumno,look,revision) values(p_alumno,p_look,rev+1)
 on conflict(alumno) do update set look=excluded.look,revision=excluded.revision,actualizado=now();
 insert into mw_atelier.recibos(alumno,folio,solicitud,total) values(p_alumno,p_folio,p_look,coste);
 return public.mw_atelier_abrir(p_alumno,p_sesion);
end;
$save$;
revoke all on all functions in schema mw_atelier from public,anon,authenticated;
revoke all on function public.mw_atelier_codigo(bigint,boolean),public.mw_atelier_activar(bigint,text),
 public.mw_atelier_cerrar(bigint,uuid),public.mw_atelier_abrir(bigint,uuid),
 public.mw_atelier_guardar(bigint,uuid,jsonb,int,int,uuid),public.mw_atelier_perfiles(bigint[])
 from public,anon,authenticated;
grant execute on function public.mw_atelier_codigo(bigint,boolean) to authenticated;
grant execute on function public.mw_atelier_activar(bigint,text),public.mw_atelier_cerrar(bigint,uuid),
 public.mw_atelier_abrir(bigint,uuid),public.mw_atelier_guardar(bigint,uuid,jsonb,int,int,uuid),
 public.mw_atelier_perfiles(bigint[]) to anon,authenticated;
do $verify$
begin
 if has_function_privilege('anon','public.mw_atelier_codigo(bigint,boolean)','execute')
     or has_schema_privilege('anon','mw_atelier','usage')
     or has_schema_privilege('authenticated','mw_atelier','usage') then
    raise exception 'Permisos no seguros. Instalación cancelada.';
 end if;
end;
$verify$;
notify pgrst,'reload schema';
commit;
-- Verificar el código de sexo de la escuela, sin exhibir datos individuales.
select 'Vestidor instalado' as estado, sexo::text as codigo,
 mw_atelier.modelo(sexo::text) as modelo,count(*) as alumnos
from public.alumnos where btrim(grupo)~'^[12]' group by sexo::text;

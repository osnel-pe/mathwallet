-- MathWallet 05 | Vestidor sin claves ni autorización del docente.
-- Se puede usar con o sin la versión 04. Conserva inventario, retratos y recibos.
-- ATENCIÓN: el perfil de alumno actual se abre por ID numérico, no verifica identidad.
-- Quien tenga el ID puede gastar MC de ese perfil. Probar antes en una copia.
begin;
do $check$
declare extra text;
begin
 perform id,grupo,sexo,saldo,saldo_acumulado,nivel from public.alumnos limit 0;
 perform id,periodo_actual,ciclo_escolar from public.configuracion_mathwallet limit 0;
 perform alumno_id,profesor_id,cantidad,causa,saldo_anterior,saldo_resultante,acumulado_anterior
  from public.movimientos_mathcoins limit 0;
 if exists(select from pg_catalog.pg_constraint c join pg_catalog.pg_attribute a
   on a.attrelid=c.conrelid and a.attnum=any(c.conkey)
   where c.conrelid='public.movimientos_mathcoins'::regclass
   and c.contype='f' and a.attname='profesor_id') then
   raise exception 'profesor_id tiene una clave foránea. Este esquema necesita un adaptador para compras sin docente.';
 end if;
 if not exists(select from pg_catalog.pg_attribute where attrelid='public.movimientos_mathcoins'::regclass
   and attname='profesor_id' and atttypid='uuid'::regtype) then
   raise exception 'Se requiere profesor_id de tipo UUID.';
 end if;
 if not exists(select from public.configuracion_mathwallet where id=1 and periodo_actual is not null and ciclo_escolar is not null) then
   raise exception 'No hay un periodo escolar configurado.';
 end if;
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
-- El identificador del sistema ocupa la columna obligatoria del historial.
-- No se crea ningún usuario ni se atribuye la compra a una persona.
create table if not exists mw_atelier.sistema(
 id boolean primary key default true check(id),
 actor uuid not null default gen_random_uuid()
);
insert into mw_atelier.sistema(id) values(true) on conflict(id) do nothing;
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
-- Retirar exclusivamente las funciones de la versión anterior que usaban claves.
drop function if exists public.mw_atelier_guardar(bigint,uuid,jsonb,int,int,uuid);
drop function if exists public.mw_atelier_abrir(bigint,uuid);
drop function if exists public.mw_atelier_codigo(bigint,boolean);
drop function if exists public.mw_atelier_activar(bigint,text);
drop function if exists public.mw_atelier_cerrar(bigint,uuid);
drop function if exists mw_atelier.verificar(bigint,uuid);
-- Si existe la tabla antigua de accesos no se usa ni se expone por la API.
-- Solo los retratos públicos. Nunca se entregan claves ni inventarios al ranking.
create or replace function public.mw_atelier_perfiles(p_ids bigint[])
returns jsonb language sql stable security definer set search_path=pg_catalog as $avatars$
 select coalesce(jsonb_object_agg(a.id::text,jsonb_build_object('modelo',mw_atelier.modelo(a.sexo::text),
 'look',coalesce(p.look,'{}'::jsonb))), '{}'::jsonb)
 from public.alumnos a left join mw_atelier.perfiles p on p.alumno=a.id
 where a.id=any(p_ids) and cardinality(p_ids)<=20 and btrim(a.grupo)~'^[12]';
$avatars$;
create or replace function public.mw_atelier_abrir(p_alumno bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $closet$
declare r jsonb;
begin
 select jsonb_build_object('modelo',mw_atelier.modelo(a.sexo::text),'saldo',coalesce(a.saldo,0),
    'look',coalesce(p.look,'{}'::jsonb),'revision',coalesce(p.revision,0),
    'owned',coalesce((select jsonb_agg(i.grupo||':'||i.pieza) from mw_atelier.armario i where i.alumno=a.id),'[]'::jsonb))
 into r from public.alumnos a left join mw_atelier.perfiles p on p.alumno=a.id
 where a.id=p_alumno and btrim(a.grupo)~'^[12]';
 if not found then raise exception 'Alumno no habilitado.';end if;
 return r;
end;
$closet$;
create or replace function public.mw_atelier_guardar(p_alumno bigint,p_look jsonb,
 p_revision int,p_total int,p_folio uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $save$
declare
 actor_sistema uuid; a record; cfg record; anterior mw_atelier.recibos%rowtype; modelo text;
 coste int; cuantos int; resumen text; rev int; motivo text; cambios bigint;
 columnas text:='alumno_id,profesor_id,cantidad,causa,saldo_anterior,saldo_resultante,acumulado_anterior';
 valores text:='$1,$2,$3,$4,$5,$6,$7';
 campo text;
begin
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
    return public.mw_atelier_abrir(p_alumno);
 end if;
 modelo:=mw_atelier.modelo(a.sexo::text);
 if modelo is null then raise exception 'No se pudo identificar el modelo de tu perfil.';end if;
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
 if coste>0 and coste>coalesce(a.saldo,0) then raise exception 'No tienes suficientes MC disponibles.';end if;
 if coste>0 then
   if cfg.ciclo_escolar is null or cfg.periodo_actual is null then raise exception 'Falta un periodo escolar activo.';end if;
   select s.actor into strict actor_sistema from mw_atelier.sistema s where s.id;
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
   using p_alumno,actor_sistema,-coste,motivo,a.saldo,a.saldo-coste,coalesce(a.saldo_acumulado,0),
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
 return public.mw_atelier_abrir(p_alumno);
end;
$save$;
revoke all on all functions in schema mw_atelier from public,anon,authenticated;
revoke all on function public.mw_atelier_abrir(bigint),
 public.mw_atelier_guardar(bigint,jsonb,int,int,uuid),public.mw_atelier_perfiles(bigint[])
 from public,anon,authenticated;
grant execute on function public.mw_atelier_abrir(bigint),
 public.mw_atelier_guardar(bigint,jsonb,int,int,uuid),public.mw_atelier_perfiles(bigint[])
 to anon,authenticated;
do $verify$
begin
 if has_schema_privilege('anon','mw_atelier','usage')
     or has_schema_privilege('authenticated','mw_atelier','usage')
     or not has_function_privilege('anon','public.mw_atelier_guardar(bigint,jsonb,int,int,uuid)','execute')
     or not has_function_privilege('anon','public.mw_atelier_abrir(bigint)','execute') then
    raise exception 'Permisos inesperados. Instalación cancelada.';
 end if;
end;
$verify$;
notify pgrst,'reload schema';
commit;
-- Verificar el código de sexo de la escuela, sin exhibir datos individuales.
select 'Vestidor sin clave instalado' as estado, sexo::text as codigo,
 mw_atelier.modelo(sexo::text) as modelo,count(*) as alumnos
from public.alumnos where btrim(grupo)~'^[12]' group by sexo::text;

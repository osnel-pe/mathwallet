-- Consulta de diagnóstico. No lee nombres, contraseñas, saldos o tarjetas de alumnos.
select p.oid::regprocedure as firma, pg_get_functiondef(p.oid) as definicion
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.prokind='f'
and p.proname in ('mw_registrar_movimiento','mw_cambiar_periodo','mw_estrellas_actuales','mathy_resolver','super_mathy_operacion');
select table_name,column_name,data_type,is_nullable,column_default
from information_schema.columns where table_schema='public'
and table_name in ('alumnos','movimientos_mathcoins','metas_mathcoins','configuracion_mathwallet')
order by table_name,ordinal_position;
select c.relname, conname,pg_get_constraintdef(k.oid) as detalle from pg_constraint k
join pg_class c on k.conrelid=c.oid join pg_namespace n on c.relnamespace=n.oid
where n.nspname='public' and c.relname in ('alumnos','movimientos_mathcoins','metas_mathcoins','configuracion_mathwallet');
select c.relname,pg_get_triggerdef(t.oid) as disparador from pg_trigger t join pg_class c on c.oid=t.tgrelid
join pg_namespace n on c.relnamespace=n.oid
where n.nspname='public' and not t.tgisinternal and c.relname in ('alumnos','movimientos_mathcoins','metas_mathcoins','configuracion_mathwallet');

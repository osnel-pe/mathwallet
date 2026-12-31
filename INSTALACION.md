# MathWallet · MC grupales y Las cinco imágenes

Este paquete es un parche para el ZIP de MathWallet. No es un proyecto completo.
La demostración HTML se abre por separado con Chrome y no requiere instalar nada.
Es una simulación local con alumnos ficticios. Para ensayar el juego si hoy está cerrado,
pulsa «Probar día 1». En la demo se puede reiniciar un giro; en el sistema real no.

## 1. Antes de publicar

Haz una copia del proyecto y un respaldo de Supabase. No publiques todavía.
El ZIP original NO incluye la función real mw_registrar_movimiento ni el esquema
completo de las metas. Para verificarlo, abre Supabase → SQL Editor → New query
y ejecuta únicamente supabase/00_revision_solo_lectura.sql. Tiene cuatro SELECT.
Exporta las definiciones y estructuras para revisar su compatibilidad. No compartas
claves, archivos .env, tokens, registros de alumnos ni datos de autenticación.
Si hay secretos en definiciones, elimínalos antes de compartirlas.

El script 01 es una propuesta de migración que no se ha ejecutado en tu base.
Antes de usarlo, confirma en una copia de pruebas:
- Firma de public.mw_registrar_movimiento(bigint,integer,text,text) y nombres de argumentos.
- La función registra recompensas y no interrumpe la transacción. La entrega grupal
  usa la función ya instalada. Si la firma cambia, el script detiene la instalación.
- El giro usa un adaptador propio porque el alumno no es un docente autenticado.
  Revisa los campos obligatorios de movimientos_mathcoins, las restricciones, los
  triggers, la atribución a profesor_id (emisor de la clave), la fórmula de nivel
  floor(saldo/500)+1 y la regla de metas 500/1000. Ajusta el adaptador si difieren.
- Que la tabla alumnos sea la lista que corresponde a MathWallet. Se incluyen grupos
  cuyo nombre comienza con 1 o 2, igual que el filtro actual. Si hay otras sedes o
  alumnos inactivos, agrega su exclusión en la consulta del servidor antes de usarla.
- No ejecutes el antiguo supabase/mathwallet.sql. No es la migración de este parche.

## 2. Base de pruebas, una vez verificada

Ejecuta supabase/01_bonos_y_juego.sql en el SQL Editor de la copia de pruebas.
Autoriza expresamente solo a los docentes que podrán gestionar todos los grupos
y el calendario. En Authentication → Users, copia el UID del docente autorizado.
En una consulta separada reemplaza el marcador por el UID correcto:

    insert into mw_bonos.docentes(uid) values ('UID_DEL_DOCENTE') on conflict do nothing;

Agrega una fila por docente autorizado. No uses el UID de un alumno. El alta
no cambia el acceso de los profesores a los módulos anteriores. El calendario es
común para todos. Eliminar al docente de esta lista también invalida las claves
del juego que emitió. La migración no cambia las políticas antiguas de lectura.

## 3. Código

Extrae el ZIP en una carpeta aparte. Copia src/ y public/ en la raíz de la copia de
MathWallet sin borrar las demás carpetas. Si tienes cambios propios en src/App.jsx
o src/components/TeacherDashboard.jsx, combina los cambios en lugar de sustituirlos.
No se añaden paquetes. Conserva tus variables locales y apunta a la base de pruebas.
Con las dependencias ya instaladas, ejecuta npm run dev y después npm run build.
Comprueba la app antes de publicar en Vercel. No publiques las credenciales.

## 4. Pruebas funcionales recomendadas

1. Entra como docente autorizado. Dar MC grupales: elige 1A, luego todo primero.
   Comprueba que los alumnos de 1A aparecen una vez. Marca también segundo.
   Revisa el total, confirma y comprueba ambos saldos, el historial y el recibo.
2. Reintenta la misma operación con el mismo folio en pruebas: no debe duplicarse.
   Cambia el periodo o la lista tras la vista previa: debe cancelar el envío.
3. Calendario del juego: el modo predeterminado abre del 1 al 15 de cada mes,
   inclusive, en America/Hermosillo. Para recortarlo, elige «Solo las fechas que
   elija» y añade los intervalos deseados. Guarda. Para ampliar, usa el modo
   mensual y agrega fechas extra. Pausado conserva los intervalos.
4. En el perfil del alumno, genera su clave y entrégasela en privado. Se muestra
   una sola vez. Si la pierde, genera otra y la anterior queda invalidada.
   El alumno escanea su tarjeta, entra en Las cinco imágenes e introduce la clave.
   Se recuerda solo en la sesión de la pestaña, no en la cuenta del navegador.
5. Prueba un giro, recarga y entra desde otro dispositivo: se debe mostrar el
   mismo resultado, sin un segundo abono. Intenta con clave errónea, sin permiso
   docente y en días cerrados. Prueba un saldo cerca de la meta.
6. Tras confirmar pruebas y tener respaldo, repite la instalación con la base
   de producción y publica el código. No uses la demo para acreditar MC reales.

## 5. Reglas

Cada rodillo toma una de cinco imágenes en el servidor. Tres diferentes: 4 MC.
Dos iguales: 8 MC. Tres iguales: 20 MC. El premio suma al saldo y al acumulado.
Solo un giro por alumno y fecha, sin apuestas. Cambiar el horario no reinicia giros.
Un alumno con 15 giros puede ganar 60 a 300 MC. El promedio teórico es 98.4 MC.
Como se usa el acumulado, los premios influyen en las metas y en el ranking.

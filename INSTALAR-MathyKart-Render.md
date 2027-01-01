# MathWallet · Control de MathyKart y servidor en Render

Actualización de una instalación existente de MathWallet con MathyKart. No es un proyecto nuevo. No sustituye la carpeta entera de MathWallet. No cambies el calendario de Las cinco imágenes: es independiente.

## 1. Preparar en tu Chromebook

Espera a que acaben las carreras. Haz una copia de tu proyecto y de la base antes de aplicar cambios. Guarda la copia fuera del repositorio. En Archivos, copia el ZIP a Archivos de Linux y descomprímelo en una carpeta aparte. Combina las carpetas src, kart-server, public y supabase con las de ~/mathwallet. Acepta sustituir solo los archivos del parche. No borres los demás. Si tienes cambios propios en los componentes, compara antes de reemplazarlos.
 
En Terminal:

    cd ~/mathwallet
    git status --short
    npm run build

Si falta Vite, ejecuta npm install en la raíz antes de repetir la compilación. Si no compila, no publiques.

## 2. Supabase (en tu proyecto de MathWallet)

En SQL Editor → New query, comprueba:

    select to_regprocedure('public.mw_kart_v3_inicio(uuid,bigint[],integer,integer,text,boolean)') as version_3,
           to_regclass('mw_bonos.docentes') as docentes,
           to_regclass('mw_kart.vinculos') as alumnos,
           to_regclass('mw_kart.partidas') as carreras;

Si docentes, alumnos o carreras son NULL, detente: falta parte de la instalación anterior. Si solo version_3 es NULL y ya instalaste la base de MathyKart 07, aplica primero supabase/08_MathyKart_Oficial.sql. Si version_3 existe, NO repitas 08.

En otra consulta vacía pega TODO el contenido de supabase/09_MathyKart_Control.sql, desde begin hasta commit, y pulsa Run. No selecciones solo una parte. Verifica en una nueva consulta:

    select public.mw_kart_estado();

La primera instalación devuelve abierto: true y revision: 1. Si se vuelve a ejecutar 09, se conserva el estado anterior. No modifica Mc, intentos ni partidas pasadas.

## 3. Publicar en GitHub

Desde ~/mathwallet, con las carreras detenidas. Si tenías la versión 2, retira únicamente el antiguo kart-server/demo.html si existe. Revisa antes de subir que no haya claves, archivos .env o node_modules.

    git add src/components/MathyHub.jsx src/components/MathyHub.css src/components/MathyLocks.jsx src/components/KartControl.jsx src/components/KartControl.css src/components/MathyControl.jsx src/components/TeacherDashboard.jsx
    git add src/kart public/kart public/mathy kart-server supabase/09_MathyKart_Control.sql
    git diff --cached --stat
    git commit -m "Control docente de MathyKart y menú de juegos"
    git push origin main

Usa tu rama real si no es main. Si sale 403, comprueba que tu cuenta tiene permiso de escritura en el repositorio de destino. Render no puede desplegar cambios que solo están en el Chromebook.

## 4. Render

En https://dashboard.render.com/ accede y selecciona New → Web Service → Git Provider → GitHub. Concede acceso al repositorio mathwallet. Si ya existe un servicio de MathyKart, actualízalo en vez de abrir otro. Selecciona la rama que acabas de publicar. No uses Static Site.

- Name: mathykart-salas (o un nombre libre).
- Language: Node. Versión compatible: Node 22.
- Root Directory: vacío. Debe tener acceso a kart-server y src/kart.
- Build Command: npm install --prefix kart-server
- Start Command: npm start --prefix kart-server
- Health Check Path: /health
- Una sola instancia. Las salas se guardan en memoria. No reinicies el servidor mientras se juega.
- Free para comenzar sin pagar. Puede dormir después de 15 minutos sin tráfico; espera a que despierte antes de la clase.

Añade una variable por fila en Environment Variables:

- MATHYKART_ORIGIN: origen HTTPS de tu app MathWallet. Solo https:// y dominio. Sin ruta ni barra final. Debe coincidir con la web que abren los alumnos.
- SUPABASE_URL: URL de tu proyecto, igual al valor de VITE_SUPABASE_URL, sin /rest/v1.
- SUPABASE_SECRET_KEY: clave privada sb_secret_ de Supabase → Project Settings → API Keys. Si ya tienes SUPABASE_SERVICE_ROLE_KEY en Render, basta esa. No guardes la clave en GitHub, en Vercel, en el cliente ni en una variable VITE_.

Pulsa Create Web Service y espera el despliegue. Si actualizas uno existente, guarda y despliega el último commit. No definas PORT manualmente.

## 5. Verificación

Copia la dirección HTTPS que aparece en la página de tu servicio en Render. Abre esa dirección con /health al final: debe salir «MathyKart v3 · ok». Después prueba la misma dirección con /estado: debe salir «MathyKart · abierto» o «MathyKart · cerrado». El primero comprueba que Node responde. El segundo comprueba la lectura en Supabase. Ninguno comprueba el abono de Mc.

Si /health falla, comprueba Logs, la rama, los comandos y las variables. Si /estado falla, revisa la URL de Supabase, la clave del servidor y la ejecución de 09. Si la web conecta pero el juego no, confirma que MATHYKART_ORIGIN coincide con la dirección real desde la cual ingresas y que Vercel publicó el valor correcto.

## 6. Vercel

Abre tu proyecto MathWallet → Settings → Environment Variables. Edita la variable existente VITE_MATHYKART_WS o créala si no existe. Selecciona Production y Config si aparece esa opción. Pega la dirección pública HTTPS de Render sin /health, /estado ni /kart. No uses TU-SERVIDOR. La app convierte la URL a wss:// y añade /kart. Guarda. Ve a Deployments, abre el menú del último despliegue de producción y selecciona Redeploy. Espera a que esté listo, cierra la app y vuelve a abrirla.

## 7. Control del maestro

Abre tu perfil docente. La tarjeta MathyKart está debajo de Dar MC grupales y Calendario del juego, y también en Control de Mathy. Cerrar juego requiere confirmación. Es un único estado para toda la escuela, no para un solo salón. Los alumnos en el menú ven el cambio al regresar a la ventana o en unos 15 segundos. La validación del servidor no depende de ese refresco. Cerrar impide crear, entrar y arrancar carreras nuevas. No corta las iniciadas. Abrir juego lo habilita de nuevo. Los demás juegos conservan sus permisos.

Si la cuenta del maestro no tiene permiso, comprueba que inició sesión con su cuenta docente en Supabase Auth. Se admite al docente de mw_bonos.docentes, al docente con rol de servidor reconocido o a quien esté autorizado expresamente en mw_kart.maestros. No se autoriza a usuarios anónimos ni a alumnos vinculados.

Para autorizar a un maestro real que no esté en esas listas, en Supabase → Authentication → Users comprueba su identidad y copia su User UID. En SQL Editor sustituye el texto UID_REAL_DEL_MAESTRO con su UID, conservando las comillas. Ejecuta:

    insert into mw_kart.maestros(uid) values ('UID_REAL_DEL_MAESTRO'::uuid) on conflict do nothing;

No uses un UID de alumno. Esta lista solo da permiso para controlar MathyKart. Si aparecen cambios simultáneos de otro maestro, vuelve a comprobar el estado antes de intentar cambiarlo.

## 8. Comprobación en la escuela

Con una cuenta de alumno vinculada, verifica que al cerrar el juego aparece «Cerrado por tu maestro» en lugar de «Correr». Reabre el juego y confirma que vuelve «Correr». La app no requiere claves del maestro. Si no hay sesión de alumno, pide la cuenta escolar vinculada. Para una carrera grupal, tres o más alumnos se unen a la misma sala y todos deben acertar su pregunta. El anfitrión inicia. Comprueba el historial tras una carrera oficial: 20 Mc al empezar por el acierto, 1 por moneda y 10/8/6/4/2 para los cinco primeros. No hay sala de práctica. La prueba oficial consume un intento. Comprueba primero en una copia si no quieres modificar saldos reales.

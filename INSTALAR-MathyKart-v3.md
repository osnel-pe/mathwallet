# MathyKart v3 oficial · Actualización desde v2

## Qué cambia
No hay modo práctica, servidor de prueba ni preguntas al terminar. El alumno tiene que usar una cuenta escolar vinculada. En solitario se compite contra 19 bots. En grupo se exige un mínimo de 3 alumnos reales, incluido el anfitrión; todos deben acertar su pregunta. Hasta 20 pilotos, incluidos los bots. Continúa el límite de 50 carreras por alumno, periodo y ciclo. Al iniciar se registran 20 Mc por la respuesta correcta, una vez por folio. El intento se consume al iniciar. No hay abono por quedarse en la sala o por fallar. El cierre registra todas las monedas recogidas, 1 Mc por moneda, sin tope artificial. Los cinco primeros que cruzan la meta reciben respectivamente 10, 8, 6, 4 y 2 Mc adicionales. El resto no recibe bono. Si abandona o agota el tiempo conserva la pregunta y se liquidan las monedas, sin bono de posición. Los premios actualizan saldo, saldo acumulado, nivel, historial y metas. Las posiciones incluyen bots. El garaje no es un modo de prueba.

## 1. Preparar y comprobar tu instalación
Esta actualización necesita la base anterior de MathyKart (07_MathyKart.sql) y Outfit Sigma. No es una instalación desde cero. Antes de cambiar nada, haz respaldo del repositorio y de Supabase. Cierra las carreras en curso. No ejecutes la migración en mitad de una partida. La aplicación anterior y el servidor anterior no sirven para jugar con las reglas nuevas. No mezcles versiones.

En Supabase → SQL Editor puedes comprobar, sin cambiar nada:

    select periodo_actual, ciclo_escolar from public.configuracion_mathwallet where id=1;
    select to_regclass('mw_kart.vinculos') as vinculos, to_regclass('mw_kart.partidas') as partidas;
    select count(*) as alumnos_vinculados from mw_kart.vinculos;

Si faltan las tablas, detente y revisa la instalación anterior. Si el número de alumnos vinculados es cero, debes crear y vincular sus cuentas antes de que puedan entrar. El periodo se lee automáticamente de la fila id=1; no necesitas configurar VITE_MATHYKART_PERIOD ni MATHYKART_PERIOD. El periodo no es el grado del alumno.

## 2. Instalar el parche
Descomprime y combina src/kart, public/kart, kart-server y supabase en ~/mathwallet. Sustituye los archivos coincidentes. No borres los otros módulos ni el resto de los SQL. No copies archivos .env al repositorio. En una terminal de tu Chromebook:

    cd ~/mathwallet
    rm -f kart-server/demo.html
    npm run build
    git status --short

Elimina solamente ese HTML de la v2. La nueva versión ya no lo sirve. No hay que modificar App.jsx ni MathyHub. Verifica que las rutas coinciden y que no hay secretos ni node_modules en lo que subas.

En una copia de Supabase, valida primero supabase/08_MathyKart_Oficial.sql. En el proyecto real, ejecuta el archivo completo de una vez en SQL Editor → New query → Run. No pegues fragmentos. Conserva el historial y los vínculos. La migración cambia la validación anterior de 7 Mc y retira los permisos del servidor viejo para cobrar con las reglas antiguas. Solo el servidor con rol de servicio puede acreditar premios.

    git add src/kart public/kart kart-server supabase/08_MathyKart_Oficial.sql
    git diff --cached --stat
    git commit -m "MathyKart v3 oficial: salas, premios y periodo automático"
    git push origin main

Si usas otra rama, cambia main por esa rama. Coordina los despliegues durante la ventana de mantenimiento. Si ya tienes un servidor Node con WebSocket público, reutilízalo y actualízalo; no necesitas otro. La app de Vercel y el servidor deben utilizar la misma versión del código.

## 3. De dónde sale la dirección del servidor
No es la URL de Supabase ni la web de MathWallet. Es la dirección de un proceso Node persistente, con una única instancia. Si no tienes uno, puedes usar Render como ejemplo. En https://dashboard.render.com/ elige New → Web Service, conecta el repositorio mathwallet y selecciona la rama que acabas de publicar. Usa Node, deja Root Directory vacío y pon:

    Build Command: npm install --prefix kart-server
    Start Command: npm start --prefix kart-server
    Health Check Path: /health

El directorio raíz debe incluir src/kart porque el servidor importa la lógica de esa carpeta. Si eliges un plan que duerme cuando no hay tráfico, la primera conexión puede tardar o fallar y tendrás que reintentar. No contrates un plan de pago sin revisar sus condiciones.

En las variables del servicio Node, no en las del navegador, pon:

    MATHYKART_ORIGIN = origen HTTPS de MathWallet, sin rutas ni barra final
    SUPABASE_URL = dirección HTTPS del proyecto Supabase, sin /rest/v1
    SUPABASE_SERVICE_ROLE_KEY = clave privada service_role de ese proyecto

No suministres la clave service_role a alumnos, ni a GitHub, ni a variables VITE_. Mantén el mismo dominio real de la app que usan los alumnos. Si el dominio cambia, ajusta MATHYKART_ORIGIN. El servicio utiliza el PORT que le da el alojamiento. Cuando esté publicado, abre el dominio que te dio el alojamiento seguido de /health. Debe responder «MathyKart v3 · ok». Esta respuesta confirma que el servidor escucha, no que pueda registrar premios.

## 4. Conectar Vercel
En Vercel → MathWallet → Settings → Environment Variables → Production elige Config para la dirección pública. Si ya creaste la variable, edítala en lugar de duplicarla.

    Key: VITE_MATHYKART_WS
    Value: pega la dirección HTTPS real del servicio Node, sin /health

Ejemplo de formato: https://nombre-de-tu-servicio.onrender.com. No copies ese ejemplo. El cliente convierte HTTPS a WSS y añade /kart. También admite la dirección completa wss://dominio-real/kart. No pongas TU-SERVIDOR. Conserva las variables públicas de Supabase que ya usa MathWallet. Guarda, vuelve a desplegar la app y ábrela de nuevo. Si el servicio no está configurado, no se podrán iniciar carreras.

## 5. Vincular alumnos sin claves del maestro
Si ya están vinculados, no repitas este paso. Para cada alumno, crea o verifica una cuenta de alumno en Supabase Auth. Vincúlala a su perfil real con el ID de public.alumnos y el UID de Auth de esa misma persona. En SQL Editor, sustituye los marcadores por los valores correctos antes de ejecutar:

    insert into mw_kart.vinculos(alumno,uid)
    values (ID_REAL_DEL_ALUMNO,'UID_REAL_DE_AUTH');

No uses el usuario de un docente. No compartas contraseñas ni pases los valores personales al repositorio. La cuenta del alumno evita que otro piloto cobre premios usando solo un ID. El juego no pide claves por carrera. Si el alumno no tiene una sesión de alumno, se pedirá su correo y contraseña al entrar a MathyKart.

## 6. Comprobar la primera carrera oficial
En una copia aislada, prueba con 3 alumnos vinculados. Un alumno crea sala en Mi salón o Mi grado. Los otros dos se unen desde sus teléfonos. Prueba que con dos y con una pregunta pendiente no se pueda iniciar. El anfitrión pulsa Empezar carrera al estar los tres listos. No hay pregunta final. Revisa saldo y acumulado al volver al perfil y los movimientos de pregunta y cierre. Ejemplo: 12 monedas y 2.º puesto = 20 + 12 + 8 = 40 Mc. Para revisar últimos resultados en SQL Editor:

    select inicio, puesto, monedas, premio
    from mw_kart.partidas where reglas=3 order by inicio desc limit 10;

Un premio NULL todavía no tiene cierre. No sumes manualmente si el servidor está reintentando el pago. Los reintentos de un mismo folio no duplican premios. Se conserva el puesto por 25 segundos si se corta la conexión. Si se reinicia el servidor en mitad de la carrera, la sala se pierde y puede quedar pendiente el cierre; no reinicies durante las partidas. No cambies el periodo con carreras abiertas. Si hay un error, revisa el registro de la base sin exponer información de los alumnos.

Puedes ejecutar npm test --prefix kart-server para las pruebas locales de código. El proceso de pruebas simula las llamadas a Supabase, sin acceso a cuentas reales. No crea un modo de práctica en el juego. Las pruebas de compilación, salas y cálculos no verifican por sí mismas los permisos o el esquema de tu base de producción.

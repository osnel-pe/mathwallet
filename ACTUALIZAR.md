# MathyKart v2 · Actualización para MathWallet con MathyKart v1 ya instalado

No vuelvas a ejecutar SQL. No se reemplazan App.jsx, MathyHub, el vestidor ni los demás juegos. No se cambian los saldos, los periodos ni las reglas de premios. Guarda una copia de tu versión actual y actualiza cuando no haya carreras: reiniciar el servidor termina las salas abiertas.

## 1. Probar sin tocar la app

Abre kart-server/demo.html en Chrome. Es una demo individual sin Mc reales. Elige coche, pista y Correr ahora. Resuelve la pregunta. Toca el altavoz para activar audio. En móvil puedes jugar en horizontal o vertical. El contador de práctica se guarda en el navegador. La demo no utiliza tu cuenta.

Para dos pilotos de prueba en el mismo Chromebook, descomprime el ZIP en una carpeta aparte. Con Node 20.11 o superior, abre una terminal en esa carpeta:

    cd kart-server
    npm install
    npm run demo

Abre http://127.0.0.1:8787/?id=1 y http://127.0.0.1:8787/?id=2 en dos pestañas. Pulsa Jugar en grupo. Crea una sala, únete desde la segunda pestaña y responde ambas preguntas. El anfitrión inicia. Prueba chat, emojis y turbo. Para comprobar la reconexión, interrumpe brevemente la conexión de una pestaña sin abandonar la carrera. La sala de demostración es local y no paga premios. Para terminar pulsa Ctrl+C. Para repetir las pruebas automáticas, ejecuta node test.mjs en kart-server.

## 2. Actualizar los tres directorios en ~/mathwallet

Combina el contenido de src/kart, public/kart y kart-server con las mismas rutas de tu repositorio. Sustituye los archivos coincidentes y conserva tus variables de entorno y archivos ajenos a este parche. No borres node_modules ni copies credenciales al repositorio. El servidor necesita tanto kart-server como src/kart juntos.

    cd ~/mathwallet
    npm run build
    git status --short
    git add src/kart public/kart kart-server
    git diff --cached --stat

Antes de publicar, comprueba que el listado contiene solo los archivos del parche, sin .env, credenciales ni node_modules. Si usas GitHub:

    git commit -m "MathyKart v2: carrera, efectos y reconexión"
    git push origin main

## 3. Desplegar servidor y cliente en la misma ventana de mantenimiento

Primero despliega el servidor de salas con los módulos compartidos actualizados. Si ambas plataformas publican automáticamente al hacer push, coordina los despliegues. No basta con la publicación de la app en Vercel. Para las salas usa una única instancia persistente de Node con WebSocket y TLS, el mismo servicio que en v1. En kart-server: npm install y npm start. Nunca uses npm run demo para producción. La URL de salud del servicio, /health, debe devolver ok. La ruta /kart debe aceptar el WebSocket seguro.

Conserva MATHYKART_ORIGIN (origen HTTPS exacto de la app sin barra final), MATHYKART_PERIOD, SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el servidor. La clave privada nunca va en VITE_ ni en GitHub. En Vite comprueba VITE_MATHYKART_WS=wss://tu-servidor.example/kart y VITE_MATHYKART_PERIOD. Usa tus valores actuales, no el ejemplo. El periodo debe coincidir con el de la app escolar. Publica la app actualizada y pide cerrar y volver a abrir las pestañas o la PWA antes de la primera carrera. No borres los datos del navegador.

## 4. Validar desde casa

Usa dos cuentas de alumno ya vinculadas a Supabase, en el mismo grado. Prueba con un teléfono por Wi-Fi y otro por datos móviles. En Jugar en grupo selecciona Mi salón o Mi grado. El anfitrión elige pista, los demás se unen y todos contestan. No se necesitan claves del maestro. Los puestos vacíos los llenan bots. Verifica los nombres y que un corte breve no consuma otro intento. La sala reserva el puesto 25 segundos desde que el servidor detecta la desconexión. La carrera sigue; no es una pausa. Si se reinicia el servidor no hay recuperación. El chat tiene filtros básicos, no sustituye supervisión docente.

Las monedas dan 1 Mc cada una, máximo 3. Los rayos recargan, las franjas azules impulsan y las barreras frenan. La práctica no paga Mc. En línea, verifica el historial y el saldo una sola vez al cerrar el resultado. Los cinco primeros que terminan pueden ganar otros 4 Mc con el reto final. Se mantienen las 50 carreras por periodo.

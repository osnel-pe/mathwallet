# MathyKart · MathWallet — Aventura 4

## Prueba sin modificar tu app
Abre kart-server/demo.html en Chrome. Es una demo individual con rivales automáticos, no entrega Mc reales. Puedes cambiar de grado con Probar 2º / Probar 1º. El contador de práctica se guarda localmente por grado, alumno y periodo. En la demo, al abrirse desde un archivo local, el botón de grupo no está habilitado.

## Dos pilotos en tu Chromebook
Descomprime el ZIP en una carpeta aparte. Desde esa carpeta, con Node.js 20.11 o superior:
    
    cd kart-server
    npm install
    npm run demo

Abre en dos pestañas http://127.0.0.1:8787/?id=1 y http://127.0.0.1:8787/?id=2. Pulsa Jugar en grupo en ambas. Crea una sala en la primera y únete en la segunda. Cada piloto resuelve su reto y el anfitrión inicia. En la salida abre el chat y prueba enviando un emoji y un mensaje. Esta prueba se limita al equipo local y reinicia al parar el servidor con Ctrl+C. No necesita Supabase. Para repetir las pruebas automáticas: node test.mjs (con el servidor local detenido).

## Integrar en MathWallet
Haz una copia. Combina src y public con las carpetas de tu proyecto. Se espera la versión de Outfit Sigma con los módulos src/atelier/retrato.js, catalogo.js y api.js. No borres ni sustituyas el proyecto entero. El ZIP contiene dos archivos existentes, src/App.jsx y src/components/MathyHub.jsx. Si los editaste desde Outfit Sigma, usa el diff incluido (integration.patch, git apply --check integration.patch antes de aplicar) en lugar de sobrescribirlos. No apliques el diff además de copiar esos dos archivos. Los archivos nuevos de src/kart y public/kart son indispensables.
    
    cd ~/mathwallet
    npm run build

Sin configuración de salas, MathyKart aparece en Jugar con Mathy en modo práctica. Para instalar el servidor, conserva kart-server y src/kart en el mismo árbol; el servidor usa los módulos compartidos de src/kart. La app y el servidor pueden desplegarse por separado.

## Preparar las salas y premios del periodo
1. Revisa primero una copia de Supabase con el vestidor sin clave, el historial de movimientos y las metas. Ejecuta el archivo completo supabase/07_MathyKart.sql en una sola operación. No pegar fragmentos. Revisa que los poderes de docente estén restringidos a docentes reales, no simplemente a cualquier usuario autenticado. No crees cuentas de alumno con poderes de docente. El acceso de la app por ID no verifica identidad.
2. Vincula individualmente cuentas de alumno verificadas de Supabase Auth con los perfiles. Solo desde el panel de administración y con datos verificados. Ejemplo, sustituyendo los datos de muestra:
    
    insert into mw_kart.vinculos(alumno,uid) values (123,'00000000-0000-0000-0000-000000000000');

No pongas las cuentas de docentes como alumnos. No publiques datos personales ni claves en GitHub. El inicio de sesión del juego no se guarda como sesión de profesor.
3. Despliega UNA instancia persistente de Node que admita WebSocket seguro (WSS); no es una función de corta duración. Copia kart-server y src/kart manteniendo las rutas. En kart-server: npm install y npm start. Configura en el servidor privado:

    MATHYKART_ORIGIN=https://tu-app.example
    MATHYKART_PERIOD=2
    SUPABASE_URL=https://tu-proyecto.supabase.co
    SUPABASE_SERVICE_ROLE_KEY=tu_clave_privada
    PORT=8787

Sustituye 2 por el número real del próximo periodo (1–6) y los dominios por los reales. El dominio del juego deberá redirigir /kart a este proceso con TLS y WebSocket habilitado. /health devuelve ok. Nunca uses VITE_ para la clave privada. No pongas credenciales en la app.
4. En la app Vite, configura solo los valores públicos y vuelve a compilar:

    VITE_MATHYKART_WS=wss://tu-servidor.example/kart
    VITE_MATHYKART_PERIOD=2

El periodo debe coincidir en la app, servidor y configuracion_mathwallet. En el juego, entra a Jugar en grupo, con la cuenta vinculada. Para correr solo con premios, vuelve desde la sala al garaje y pulsa Correr en solitario. Si no hay cuentas verificadas, usa práctica. Las cuentas no requieren códigos por carrera.
5. En entorno de prueba, comprueba acceso de alumnos, salas, rechazo de un ID distinto, saldo, acumulado, historial y ausencia de doble pago. No se ha validado la migración en tu base real. No habilites el chat para menores sin supervisión y revisión de privacidad. Texto limitado a 80 caracteres, filtro básico de enlaces y datos personales, sin moderación humana automatizada.

## Reglas
- 50 carreras oficiales por alumno, ciclo y periodo. Una prueba fallida no gasta intento. La salida sí, incluso si se abandona. Todas las pistas se pueden repetir.
- 20 puestos. Los rivales automáticos cubren los lugares libres. Solo los primeros cinco que terminan acceden al reto final. Tiempo máximo 120 s.
- Monedas de 1 Mc, hasta 3 por carrera. Reto final correcto: 4 Mc adicionales. El pago se procesa al cerrar el resultado, no al recoger el objeto. Si se abandona o se pierde la conexión sin cerrar el resultado puede perderse el premio. Las salas y las carreras activas no sobreviven al reinicio del servidor. Los intentos y premios ya registrados permanecen.
- Primero: operaciones con fracciones, rectas y números mixtos. En suma y resta se exige el mínimo común denominador. No se puede comprobar qué método usó el alumno fuera de la app. Segundo: áreas y perímetros de rectángulos, cuadrados y triángulos rectángulos con expresiones algebraicas.
- Flechas izquierda y derecha o A y D. Turbo: espacio. Freno: flecha abajo o S. En móvil, usa los botones. El coche acelera solo. Las franjas azules impulsan; los rayos recargan turbo; las barreras rojas frenan. Pulsa el altavoz para activar el sonido.
- Perspectiva 2.5D generada en Canvas. La pantalla determina la resolución, con tope de 3840 × 2160. Los 50 circuitos comparten diez ambientes y los 15 coches usan cinco siluetas con acabados distintos. No se han probado 20 dispositivos reales simultáneamente.

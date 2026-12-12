# Classic Rock y Assgard — menú y cocina por roles

## 1. Archivos
- `index.html`: menú público, carrito, seguimiento propio, selección y ocupación de mesas.
- `cocina.html`: acceso de personal por correo y contraseña, comandas, caja, QR y control de mesas.
- `css/estilos.css`: estilos compartidos.
- `js/tailwind-config.js`: configuración visual de Tailwind.
- `js/datos.js`: carta base, logos, catálogo de mesas y utilidades.
- `js/firebase-config.js`: configuración de la aplicación web Firebase.
- `js/firebase.js`: conexión, autenticación y suscripciones compartidas.
- `js/cliente.js` y `js/cocina.js`: lógica específica de cada rol.
- `database.rules.json`: reglas propuestas para Firebase Realtime Database.

## 2. Configuración necesaria (una sola vez)
1. Haz una copia de seguridad: en Firebase Console > Realtime Database > Datos > menú de tres puntos > Exportar JSON. Conserva también las reglas anteriores y una copia de la página original. No apliques estas reglas en mitad de un turno.
2. En la consola del proyecto `classic-rock-bar`, abre Configuración del proyecto > General > Tus aplicaciones. Selecciona o registra una aplicación web y copia su objeto `firebaseConfig` completo en `js/firebase-config.js`. La URL de Realtime Database ya se tomó del archivo original. No uses credenciales de una cuenta de servicio.
3. En Authentication > Sign-in method, habilita **Anónimo** y **Correo electrónico/contraseña**. En Settings > Authorized domains, agrega el dominio donde publicarás el menú (y localhost si se necesita para pruebas). El cliente inicia sesión de forma anónima, sin formulario.
4. En Authentication > Users, crea una cuenta individual de correo y contraseña para cada trabajador. Copia su UID (identificador de usuario).
5. En Realtime Database > Datos, crea la siguiente estructura (desde la consola administrativa): `classicRock/v2/roles/UID_DEL_TRABAJADOR` con valor de texto `cocina`. Ejemplo de estructura (no pegues esto sobre la raíz de la base):
   ```json
   {"classicRock":{"v2":{"roles":{"UID_REAL_DEL_TRABAJADOR":"cocina"}}}}
   ```
   Repite para cada UID. No uses el correo como clave. Para retirar acceso, elimina el valor del UID y deshabilita la cuenta si corresponde.
6. En Realtime Database > Rules, revisa y publica `database.rules.json`. Las reglas deben negar el acceso general a la raíz; un permiso concedido en un ancestro no puede ser revocado por reglas inferiores. Si el proyecto tiene otros módulos, integra sus reglas sin conceder permisos amplios a la raíz. No publiques reglas de prueba abiertas. Prueba con Firebase Emulator Suite antes de aplicar a producción.
7. Conserva la estructura de carpetas y publica todos los archivos HTML, CSS y JS juntos (Netlify, Firebase Hosting o el alojamiento actual). Para probar localmente, usa Live Server en VS Code. No abras mediante `file://`. No publiques el JSON de respaldo. Puedes dejar las reglas y este LEEME fuera de la carpeta pública.
8. Abre `https://TU-DOMINIO/index.html` para clientes y `https://TU-DOMINIO/cocina.html` para personal. Entrega el enlace de cocina solo al personal. La URL no es el mecanismo de seguridad: el panel y la base comprueban el rol.

## 3. Cómo funciona la ocupación
- Escanear un QR selecciona la mesa. Pulsar **Ocupar mesa** o enviar el primer pedido crea un bloqueo mediante una transacción. Ver el menú o escanear el QR no ocupa automáticamente la mesa.
- Los demás clientes ven la opción marcada como Ocupada y deshabilitada, aunque abran el QR de esa mesa. El propietario puede seguir haciendo pedidos desde el mismo navegador. No es una reserva de restaurante a futuro.
- El personal ve las mesas libres y ocupadas, y puede liberarlas después de que los clientes se retiren. No se liberan por marcar un plato listo, por archivar, por cancelar ni por cerrar el navegador. El panel no permite liberar mientras haya pedidos pendientes o en preparación según la última consulta.
- Si se borra el almacenamiento del navegador o se cambia de dispositivo, el cliente pierde la identidad anónima previa. El personal debe verificar y liberar la mesa si corresponde. No se comparte una ocupación entre dos celulares del mismo grupo.
- Para Llevar no ocupa mesa. Se conservaron las ubicaciones originales, incluida Barra y los establecimientos especiales, como ubicaciones individuales. Si Barra tiene varias plazas, hay que definirlas por separado.
- La disponibilidad solo se puede confirmar con conexión. Los pedidos no se envían por una ruta local falsa si Firebase falla.

## 4. Datos y alcance
Se conservan las rutas originales `classicRock/menuItems` y `classicRock/customPhotos`. Los pedidos nuevos, roles, ocupaciones y fecha de turno se guardan en `classicRock/v2`. Los pedidos y totales históricos permanecen en las rutas originales, accesibles al personal autorizado según las reglas, pero NO aparecen automáticamente en el nuevo panel ni bloquean mesas. Termina el turno anterior antes de cambiar de versión. La caja nueva se calcula con los pedidos listos/archivados del turno nuevo; marcar listo no confirma un pago real. Archivar ya no elimina registros.

Las fotos locales referenciadas en la carta base (`picada-nugget.jpg`, `picada-chorizo.jpg`, `empanadas.jpg`, `sandwich.jpg`, `hamburguesa.jpg`) no se adjuntaron en el HTML recibido. Copia los archivos originales al lado de `index.html` si existen. Las fotos sincronizadas en Firebase y los logos incrustados siguen disponibles.

La protección del rol depende de publicar las reglas correctas. Los precios/totales enviados por el cliente aún requieren validación autoritativa de servidor para uso comercial; no consideres esta versión un sistema contable o de cobro certificado. La liberación consulta pedidos pendientes antes de ejecutar la transacción de mesa, pero esa consulta no es una transacción conjunta de pedidos y mesas. Para una garantía estricta frente a operaciones simultáneas de liberación y pedido, conviene trasladar ambas operaciones a un backend transaccional. Para reducir abusos de ocupación remota, considera App Check y controles de personal.

## 5. Prueba antes de publicar
- En una ventana normal y otra de incógnito, selecciona Mesa 1. Ocúpala en una, verifica que aparezca ocupada en la otra e intenta ocuparla simultáneamente. Solo una identidad debe conseguirla.
- Envía un pedido, comprueba que aparece en cocina y que el segundo cliente no puede leerlo. Comprueba que un usuario sin rol no entra al panel ni puede escribir pedidos ajenos, editar el menú o liberar mesas por API.
- Pasa el pedido de pendiente a preparación y listo; la mesa debe seguir ocupada. Archiva y libera la mesa después de verificar que los clientes se retiraron. Confirma que vuelve a estar disponible.
- Comprueba la impresión/descarga de QR y que apuntan al menú público, no a cocina. Prueba también pedidos para llevar y el reinicio del turno.
- Desconecta internet y comprueba que no se pueda confirmar un pedido nuevo ni ocupar una mesa.

No se accedió a la base real ni se cambiaron sus datos, cuentas, reglas o despliegue durante la preparación de este paquete.

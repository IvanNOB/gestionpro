# Caja V2 — GestiónPro
## Alcance
Rediseño del módulo existente (caja actual, movimientos, conteo, conciliación, historial) y sesión explícita por negocio. Una caja activa a la vez por cuenta; no se implementan múltiples cajas físicas concurrentes. La fecha operativa corresponde a America/Bogota al abrir. No se reinicia a medianoche. Los nuevos cobros y movimientos se enlazan mediante shiftId; el cierre conserva un snapshot y su impresión no recalcula ventas. Los cierres antiguos no se reconstruyen ni se alteran automáticamente.

## Antes de fusionar
- Crear copia de seguridad externa de Firestore. Verificar que las reglas permiten las subcolecciones cashState, cashOpenings, cashMovements y cashCloses. No cambiar reglas sin probar en emulador/proyecto de pruebas.
- Conciliar y cerrar la caja antigua antes de actualizar. No asignar ventas históricas ni una apertura anterior automáticamente a una nueva sesión. Si hay caja abierta del sistema anterior, documentar el efectivo y liquidarla con supervisión del dueño antes del corte.
- Usar un negocio de prueba, nunca Kaitse Coffee en vivo. Validar que no haya clientes ejecutando JS antiguo durante el corte.
- El modelo de roles actual usa sessionStorage y autenticación compartida. El cierre ciego oculta montos en UI, pero NO constituye una frontera de seguridad. Para autorización fuerte y confidencialidad, migrar a cuentas individuales, custom claims y operaciones de servidor con reglas restrictivas. No afirmar que estos permisos son resistentes a manipulación.
- Las transacciones necesitan conexión para confirmar cobros. No mostrar éxito offline. Comprobar reconexión y flujo con emulador.
- Los flujos de restauración, carga demo, administración remota y modificaciones manuales de Firestore pueden alterar datos originales fuera del flujo de caja. No utilizarlos en caja activa; falta endurecerlos con reglas de servidor. No cambiar ni borrar cierres históricos.
- Revisar el comportamiento de devoluciones de combos y productos preparados, y validar la vista de caja en móvil y escritorio contra las referencias. No hay garantía de fidelidad píxel a píxel sin pruebas de navegador.
- Gastos vinculados no se editan ni eliminan desde el formulario normal; queda pendiente un flujo específico de reversión auditada.
## Pruebas
Ejecutar `node --test tests/cash-core.test.cjs`. Las pruebas usan un doble de Firestore serial; no sustituyen las de concurrencia real, reglas ni E2E. Validar en emulador: dos cajeros, 23:59→00:01, venta POS con descuento, mesa, pago dividido, delivery cancelado, abono y devolución, doble clic, cierre simultáneo, reconteo y comprobante histórico.
## Puesta en producción
Solo después de pruebas y migración verificadas, fusionar y renovar la PWA. La rama de trabajo no modifica la publicación ni los datos de clientes.

## Seguimiento: permisos, legado y diseño
- El auditor de legado (`cash-legacy.js`) lee aperturas y cierres antiguos sin modificarlos. No deduce que una apertura quedó cerrada por compartir fecha. Requiere que el dueño documente la conciliación antes de la primera apertura V2 cuando existen registros antiguos. La marca se conserva al abrir y cerrar. Esto no sustituye verificar la conciliación real ni impide que un dispositivo antiguo escriba directamente.
- `security/cash-access.cjs` es un contrato probado de autorización para identidades independientes. Las reglas de ejemplo NO se han desplegado. El cliente actual sigue utilizando autenticación compartida; falta integrar cuentas individuales y operaciones financieras de servidor antes de considerar resueltos los permisos.
- La vista se refinó con pasos numerados, resumen, conteo/conciliación e historial; `tests/cash-preview.html` emplea exclusivamente datos ficticios y no se conecta a Firebase. El workflow `cash-validation.yml` ejecuta las pruebas y captura pantallas. Su primera ejecución superó lógica y sintaxis; Chromium falló al instalarse en Ubuntu 26.04, por lo cual se fijó Ubuntu 24.04.
- No fusionar a producción mientras falte la integración de seguridad, la validación con Firebase aislado y la revisión visual efectiva. No se ha modificado ningún dato real.

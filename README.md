# 📦 GestiónPro

Aplicación web para gestionar tu negocio: inventario, costos, precios de venta y mucho más. Usa Firebase Authentication y Firestore; las operaciones de Caja V2 requieren conexión para confirmar las transacciones.

## ✨ Funcionalidades

- **📋 Inventario** — Productos con costo, precio, stock, proveedor y stock mínimo
- **💡 Precio sugerido** — Calcula automáticamente el precio de venta según el margen
- **💰 Ventas** — Registra ventas y descuenta stock automáticamente
- **📊 Dashboard** — Gráficas de ventas, productos top y categorías
- **🧮 Calculadora** — Costos con envío, empaque, impuestos y comisiones + simulador de ganancias (ROI)
- **🔔 Alertas** — Stock bajo, productos a pérdida, sin movimiento
- **📈 Reportes** — Rentabilidad por producto, categoría y resumen mensual
- **📜 Historial** — Registro de todos los movimientos
- **🌙 Modo oscuro**
- **📥 Exportar/Importar CSV** y **💾 Backup/Restauración** (JSON)

## 🚀 Cómo usar

1. Abre GestiónPro desde su publicación HTTPS.
2. Inicia sesión y selecciona tu perfil.
3. Si tu negocio aún no migró a Caja V2, el propietario debe conciliar la caja anterior y abrir el primer turno según `CAJA-V2.md`.

La información comercial se conserva en Firestore. No se deben usar los archivos de versiones antiguas para registrar operaciones.

## 🛠️ Tecnologías

- HTML, CSS y JavaScript puro (sin frameworks)
- [Chart.js](https://www.chartjs.org/) para las gráficas


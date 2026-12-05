# Permisos de Caja: transición segura
El código actual inicia sesión con la misma cuenta de Firebase para dueño y empleados. Por tanto ninguna regla puede distinguirlos por UID; cambiar sessionStorage no es una prueba de identidad.

Se incorpora un contrato de autorización del servidor (cash-access.cjs) probado con identidades independientes, membresía activa y aislamiento de negocio. Las reglas de ejemplo muestran el destino de la migración. NO están desplegadas, no sustituyen las reglas actuales ni protegen todavía el cliente actual.

Para activar la seguridad real hay que completar: cuentas Auth individuales, alta y revocación de membresías desde un backend autorizado, rotar credenciales compartidas y revocar sesiones del dueño, reemplazar TODAS las escrituras financieras directas por endpoints de servidor que invoquen authorize, devolver vistas de arqueo sin totales a caja, y verificar reglas efectivas (incluyendo todas las cláusulas wildcard), pruebas de emulador y un negocio piloto. No activar en los clientes actuales hasta superar estos pasos.

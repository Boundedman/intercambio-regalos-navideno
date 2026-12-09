# Intercambio de regalos

Aplicación React para organizar el sorteo y consultar asignaciones desde distintos dispositivos. La interfaz y su API se publican en Cloudflare Workers; la base de datos vive en Supabase.

## Variables secretas del Worker en Cloudflare

`SUPABASE_URL` está definida en `wrangler.jsonc` como variable pública. Configura estos dos valores como secretos del Worker, también para las versiones Preview si las habilitas:

- `SUPABASE_SECRET_KEY`: clave secreta `sb_secret_…` de Supabase. Solo la usan las funciones del servidor de Cloudflare; nunca la expongas en el navegador ni en GitHub.
- `ORGANIZER_CODE`: código privado que la persona organizadora escribirá al confirmar el sorteo.

No uses `VITE_` como prefijo para estas variables.

## Preparación de Supabase

1. Crea un proyecto Supabase.
2. En **SQL Editor**, ejecuta el archivo `supabase/migrations/202612070001_gift_exchange.sql`.
3. Copia la URL del proyecto y su clave secreta en las variables secretas del Worker de Cloudflare.
4. Ejecuta también `supabase/migrations/202612080001_one_time_recipient_views.sql`. Esta migración limita cada asignación a una consulta y borra el sorteo existente de `gift_exchange_draws` para permitir crear uno nuevo. Si ya habías creado la tabla con la primera migración, ejecuta solo esta nueva. Si ya ejecutaste esta migración antes, puedes volver a ejecutarla para limpiar el sorteo actual.

La tabla tiene RLS habilitado y no concede acceso directo a `anon` ni a `authenticated`. Las funciones de Cloudflare usan la clave secreta del servidor. El endpoint de consulta responde con un solo destinatario, nunca con la lista completa de asignaciones.

## Conexión de Cloudflare Workers Builds

Conecta el repositorio `Boundedman/intercambio-regalos-navideno` desde **Workers & Pages → Create application → GitHub**. Usa `main` como rama de producción y `npm run build` como comando de compilación. El nombre del Worker debe coincidir con `intercambio-regalos-navideno` en `wrangler.jsonc`; el comando de despliegue predeterminado es `npx wrangler deploy`. Cloudflare necesita permiso de GitHub para leer este repositorio privado.

## Desarrollo local

```sh
npm install
npm run worker:dev
```

El comando compila la interfaz y ejecuta el Worker localmente. Copia `.dev.vars.example` a `.dev.vars` y agrega los valores del proyecto; `.dev.vars` está excluido de Git.

## Privacidad del sorteo

El sorteo se crea una sola vez y la base valida que nadie se asigne a sí mismo y que cada destinatario aparezca exactamente una vez. Cada llamada de consulta devuelve un solo resultado. Como el flujo identifica a cada participante por su nombre y no requiere iniciar sesión, cualquier persona con el enlace que conozca un nombre podría consultar ese resultado. Para confidencialidad fuerte habría que añadir un código privado individual por participante.

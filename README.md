# Intercambio de regalos

Aplicación React para organizar el sorteo y consultar asignaciones desde distintos dispositivos. La interfaz se publica en Cloudflare Pages; la base de datos vive en Supabase.

## Variables secretas de Cloudflare Pages

Configura estas variables para los entornos Production y Preview:

- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SECRET_KEY`: clave secreta `sb_secret_…` de Supabase. Solo la usan las funciones del servidor de Cloudflare; nunca la expongas en el navegador ni en GitHub.
- `ORGANIZER_CODE`: código privado que la persona organizadora escribirá al confirmar el sorteo.

No uses `VITE_` como prefijo para estas variables.

## Preparación de Supabase

1. Crea un proyecto Supabase.
2. En **SQL Editor**, ejecuta el archivo `supabase/migrations/202612070001_gift_exchange.sql`.
3. Copia la URL del proyecto y su clave secreta en las variables de Cloudflare Pages.

La tabla tiene RLS habilitado y no concede acceso directo a `anon` ni a `authenticated`. Las funciones de Cloudflare usan la clave secreta del servidor. El endpoint de consulta responde con un solo destinatario, nunca con la lista completa de asignaciones.

## Conexión de Cloudflare

Conecta el repositorio `Boundedman/intercambio-regalos-navideno` desde **Workers & Pages → Create application → Pages → Connect to Git**. Usa `main` como rama de producción, `npm run build` como comando de compilación y `dist` como directorio de salida. Cloudflare necesita permiso de GitHub para leer este repositorio privado.

## Desarrollo local

```sh
npm install
npm run pages:local
```

Las rutas `functions/api` son Cloudflare Pages Functions. El comando ejecuta la compilación y Wrangler en `http://localhost:8788`. Copia `.dev.vars.example` a `.dev.vars` y agrega los valores del proyecto; `.dev.vars` está excluido de Git.

## Privacidad del sorteo

El sorteo se crea una sola vez y la base valida que nadie se asigne a sí mismo y que cada destinatario aparezca exactamente una vez. Cada llamada de consulta devuelve un solo resultado. Como el flujo identifica a cada participante por su nombre y no requiere iniciar sesión, cualquier persona con el enlace que conozca un nombre podría consultar ese resultado. Para confidencialidad fuerte habría que añadir un código privado individual por participante.

# Publicar Musa en Vercel

La web de Musa se exporta como archivos estáticos desde Expo. Las solicitudes `/api/*` llegan a una función Node.js que reutiliza el backend actual. La base de datos PostgreSQL debe ser accesible desde internet.

## Crear el proyecto

1. Importa `smorsikda/Musa` en Vercel.
2. Deja **Root Directory** en la raíz del repositorio.
3. Selecciona `develop` como **Production Branch** mientras Musa está en desarrollo. Así la URL estable de Vercel muestra la versión integrada. Cuando se publique una versión estable, cambia esa opción a `main`.
4. Vercel leerá `vercel.json`. El comando de compilación exporta la web y usa la misma dirección del sitio para las solicitudes `/api`.

## Configurar PostgreSQL y el backend

Conecta PostgreSQL desde Vercel Marketplace, por ejemplo Neon o Supabase, y crea una base de datos nueva para el entorno remoto. No apuntes a la base de datos local de Docker. En las variables del proyecto configura:

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | Cadena PostgreSQL del endpoint con pool de conexiones y SSL del proveedor |
| `PG_POOL_MAX` | Opcional. Conexiones máximas por instancia de función. Usa `2` como valor inicial |
| `NODE_ENV` | `production` |
| `RESEND_API_KEY` | Clave privada de Resend |
| `RESEND_FROM_EMAIL` | Remitente verificado en Resend |
| `AUDIUS_API_KEY` | Opcional, aumenta los límites de lectura |
| `GOOGLE_CLIENT_IDS` | IDs de cliente Google separados por coma |
| `GOOGLE_WEB_CLIENT_ID` | ID OAuth web para Google |
| `GOOGLE_IOS_CLIENT_ID` | ID OAuth para iOS, si se configura |
| `GOOGLE_ANDROID_CLIENT_ID` | ID OAuth para Android, si se configura |
| `FACEBOOK_APP_ID` | ID público de la aplicación de Meta |
| `FACEBOOK_APP_SECRET` | Clave privada de Meta |
| `FACEBOOK_GRAPH_VERSION` | Versión Graph configurada en Meta |

Al iniciar la función, Musa crea o actualiza las tablas que requiere la API. La base nueva no recibe usuarios ni datos de la instalación local.

Google y Facebook deben permitir el dominio de Vercel en sus ajustes OAuth. Sin los IDs de proveedor, las opciones sociales quedan desactivadas.

## Verificar el despliegue

- Abre la URL de Vercel y confirma que carga el acceso de Musa.
- Abre `/api/health`. Debe responder con `ok: true` y `database: connected`.
- Registra una cuenta de prueba y confirma la llegada del código de correo.
- Inicia sesión, busca una canción y prueba la reproducción, favoritos y creación de playlist.
- Configura `EXPO_PUBLIC_API_URL` con la URL pública de Vercel en las builds móviles de producción. Para el desarrollo local, conserva la URL LAN de tu computadora.

## Desarrollo local

El entorno local sigue usando `docker compose up -d --build` para la API y PostgreSQL. Las variables de producción se guardan en Vercel y no se agregan al repositorio.

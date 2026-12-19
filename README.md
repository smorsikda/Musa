<div align="center">
  <img src="docs/musa-banner.svg" alt="Musa — música que conecta" width="100%" />
  <h3>Tu música cuenta una historia. Compártela.</h3>
  <p>Busca música, escucha pistas completas, guarda tus favoritas y personaliza tu espacio.</p>
  <img src="https://img.shields.io/badge/Expo-React_Native-713747?logo=expo&logoColor=white" alt="Expo y React Native" />
  <img src="https://img.shields.io/badge/TypeScript-App_móvil-49202D?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-API-A05F70?logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Estado-En_desarrollo-F0DDE0?labelColor=270F18" alt="En desarrollo" />
</div>

---

## 🎧 ¿Qué es Musa?

**Musa** es una app móvil social de música. Queremos que escuchar sea también una forma de conectar: encuentra canciones, guarda las que te gustan y descubre qué está sonando entre tus amigos.

Hecha para iOS y Android con una identidad propia en tonos ciruela y rosa.

## ✨ Explora Musa

| | Función | Qué puedes hacer |
|:--:|---|---|
| 🏠 | **Inicio** | Explorar una portada musical con recomendaciones y actividad. |
| 🔎 | **Buscar** | Buscar artistas y canciones disponibles en el catálogo abierto de Audius. |
| 💗 | **Me gusta** | Guardar canciones en una colección personal y persistente. |
| 📚 | **Biblioteca** | Crear playlists propias, agregar o quitar canciones y reproducirlas desde Musa. |
| 👤 | **Perfil** | Cuenta Musa, apariencia clara/oscura y compartir perfil. |
| ▶️ | **Reproductor** | Pantalla completa con progreso en vivo, tiempo transcurrido, pausa y navegación. |
| 🔗 | **Amigos** | Preparado en el modelo de datos; falta conectar cuentas e invitaciones. |
| 📡 | **En vivo** | La actividad entre amigos está en la hoja de ruta. |

> **Reproducción:** cada persona usa su propia cuenta Musa; no necesita una cuenta de Apple Music, Spotify ni Audius para escuchar desde Musa. La app busca y reproduce pistas completas disponibles mediante Audius. El catálogo es el contenido autorizado y accesible desde ese proveedor, por lo que no incluye necesariamente todos los lanzamientos comerciales. Para ofrecer cualquier canción de los grandes catálogos, Musa tendría que conseguir licencias directas de los titulares de derechos.

## 🎨 Una identidad hecha para la música

<p align="center"><img src="frontend/mobile/assets/musa-logo.svg" alt="Logo de Musa" width="112" /></p>

**Paleta Musa:** <span style="color:#270F18">●</span> #270F18 · <span style="color:#49202D">●</span> #49202D · <span style="color:#713747">●</span> #713747 · <span style="color:#A05F70">●</span> #A05F70 · <span style="color:#D0A0AA">●</span> #D0A0AA · <span style="color:#F0DDE0">●</span> #F0DDE0

## 🚀 Pruébala en tu equipo

Necesitas Node.js, npm y Docker Desktop. Desde la carpeta principal inicia PostgreSQL y la API:

<pre><code>npm install
npm run db:up</code></pre>

Cuando Docker muestre los servicios activos, abre Musa con Expo:

<pre><code>npm run mobile</code></pre>

Escanea el QR con Expo Go en tu teléfono. En iPhone, inicia sesión en Expo Go y en Expo CLI con la misma cuenta. Para abrir Musa en la PC, presiona <b>W</b> en la terminal de Expo.

La API queda en el puerto <code>4000</code> y PostgreSQL en el <code>5432</code>. Las credenciales de Compose son solo para desarrollo local. <code>npm run db:down</code> detiene los servicios y conserva los datos.

La búsqueda y transmisión usan el catálogo disponible en Audius. No hace falta crear una cuenta allí ni configurar una clave para empezar; <code>AUDIUS_API_KEY</code> queda como opción para aumentar los límites de lectura.

### Publicar la versión web en Vercel

La web se exporta como sitio estático y la API se ejecuta mediante una función Node.js. Sigue [la guía de despliegue en Vercel](docs/vercel-deploy.md) para conectar el repositorio y configurar la base de datos y las variables de entorno.

## 🧭 Cómo está organizado

<pre><code>Musa/
├── frontend/mobile/
│   ├── assets/                  Logo e iconos
│   ├── App.tsx / App.web.tsx    Entrada móvil y entrada web (navegador)
│   └── src/
│       ├── api.ts, useMusa.ts   Cliente de la API, sesión, favoritos y reproductor
│       ├── screens/             Inicio, buscar, biblioteca, playlists, favoritos y perfil
│       └── web/                 Pantallas y estilos de la versión web
├── design/                      Tableros de diseño (claro y oscuro, móvil y web)
├── backend/
│   ├── api/                     API HTTP, cuentas, búsqueda y favoritos
│   └── database/schema.sql      Esquema PostgreSQL
├── compose.yaml                 PostgreSQL + API
└── docs/musa-banner.svg         Banner musical</code></pre>

<details>
  <summary>🛠️ Tecnologías</summary>
  <ul>
    <li>App: React Native, Expo y TypeScript.</li>
    <li>API: Node.js con HTTP nativo.</li>
    <li>Datos: PostgreSQL en Docker con perfiles, sesiones y favoritos.</li>
    <li>Catálogo y reproducción: API de Audius para buscar y transmitir pistas completas disponibles; la cuenta de escucha sigue siendo la cuenta propia de Musa.</li>
  </ul>
</details>

## 🗺️ El camino de Musa

- [x] Primera interfaz navegable y marca Musa.
- [x] Registro, inicio de sesión y sesiones persistentes.
- [x] Buscar canciones y artistas, y reproducir pistas completas del catálogo disponible en Audius.
- [x] Crear playlists por cuenta, guardar o quitar canciones y reproducir la lista.
- [x] Reproductor de pantalla completa con barra de progreso y controles de audio.
- [x] Favoritos persistentes y apariencia clara/oscura por cuenta.
- [x] PostgreSQL y API con Docker Compose.
- [ ] Crear invitaciones y solicitudes de amistad.
- [ ] Mostrar en tiempo real lo que escuchan tus amigos.
- [ ] Ampliar el catálogo con acuerdos directos de licencia para lanzamientos comerciales.

## 🌱 Cómo trabajamos

Mantenemos **main** para versiones estables y usamos **develop** para integrar avances. Cada función nueva va en su propia rama:

<pre><code>git switch develop
git pull
git switch -c feature/nombre-de-la-funcion</code></pre>

La rama de función se integra en **develop** mediante un PR. Cuando un conjunto de cambios esté listo, se abre un PR de **develop** a **main**.

## 🔐 Cuentas y acceso social

El registro valida nombre, usuario único, correo y contraseña; Musa evita duplicados aunque cambien las mayúsculas. Al registrarte se solicita un código de verificación y solo una cuenta verificada puede iniciar sesión. Google y Facebook se activan al configurar OAuth; la API valida los tokens y conserva una única identidad por proveedor.

1. Copia .env.example a .env en la raíz y añade los IDs de cliente de Google y el ID/secreto de la app de Facebook.
2. Copia frontend/mobile/.env.example a frontend/mobile/.env y añade los IDs públicos. Para abrir Musa en un teléfono, usa la IP local de tu PC en EXPO_PUBLIC_API_URL.
3. Reinicia Docker y Expo después de editar los archivos de entorno.

Los archivos .env están excluidos de Git. Para enviar códigos de verificación desde producción, configura un proveedor de correo. Musa admite Resend (`RESEND_API_KEY` y `RESEND_FROM_EMAIL`) o SendWith (`SENDWITH_API_KEY` y `SENDWITH_FROM_EMAIL`). SendWith permite conectar Gmail sin configurar un dominio ni registros DNS: [integración de SendWith para Vercel](https://vercel.com/marketplace/sendwith). Vercel indica que esta integración comunitaria aún no ha sido revisada por Vercel; revisa sus permisos y política antes de conectarla. La clave se agrega como variable privada y el remitente debe ser la misma cuenta conectada a SendWith. Sin un proveedor, el código solo se muestra en desarrollo local; en producción el registro por correo se bloquea. OAuth en iOS/Android requiere configurar los URI y plataformas permitidos en Google Cloud Console o Meta for Developers.

---

<div align="center"><sub>Hecho con ♫ y mucho cariño · Musa está creciendo</sub></div>

<div align="center">
  <img src="docs/musa-banner.svg" alt="Musa — música que conecta" width="100%" />
  <h3>Tu música cuenta una historia. Compártela.</h3>
  <p>Descubre canciones, guarda tus favoritas y conecta con tus amigos a través de lo que escuchan.</p>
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
| 🔎 | **Buscar** | Encontrar canciones de muestra por título, artista o álbum. |
| 💗 | **Favoritos** | Guardar tus canciones preferidas en una colección. |
| 👤 | **Perfil** | Ver tu perfil y compartirlo desde el teléfono. |
| ▶️ | **Reproductor** | Probar la interfaz y el estado de reproducción. |
| 🔗 | **Amigos** | Preparado en el modelo de datos; falta conectar cuentas e invitaciones. |
| 📡 | **En vivo** | La actividad entre amigos está en la hoja de ruta. |

> **Prototipo:** el catálogo es de muestra, los favoritos son temporales y el reproductor no transmite audio. La API guarda su actividad en memoria. Para ofrecer música real, integraremos un proveedor autorizado.

## 🎨 Una identidad hecha para la música

<p align="center"><img src="frontend/mobile/assets/musa-logo.svg" alt="Logo de Musa" width="112" /></p>

**Paleta Musa:** <span style="color:#270F18">●</span> #270F18 · <span style="color:#49202D">●</span> #49202D · <span style="color:#713747">●</span> #713747 · <span style="color:#A05F70">●</span> #A05F70 · <span style="color:#D0A0AA">●</span> #D0A0AA · <span style="color:#F0DDE0">●</span> #F0DDE0

## 🚀 Pruébala en tu equipo

Necesitas Node.js y npm. Desde la carpeta principal del proyecto:

<pre><code>npm install
npm run mobile</code></pre>

Expo mostrará un código QR para abrir la app con Expo Go. Para iniciar la API, abre otra terminal en la carpeta principal:

<pre><code>npm run api</code></pre>

La API de demostración escucha en el puerto 4000:

- <code>GET /health</code> — estado del servicio.
- <code>GET /api/songs?q=luna</code> — búsqueda en el catálogo de muestra.
- <code>GET /api/playback</code> — estado de escucha de demostración.
- <code>POST /api/playback</code> — actualiza el estado temporal.

## 🧭 Cómo está organizado

<pre><code>Musa/
├── frontend/mobile/
│   ├── assets/                  Logo e iconos
│   └── src/
│       ├── components/          Componentes reutilizables
│       ├── data/                Catálogo de muestra
│       ├── screens/             Inicio, buscar, favoritos y perfil
│       └── theme/               Colores de Musa
├── backend/
│   ├── api/                     API HTTP
│   └── database/schema.sql      Esquema inicial de datos
└── docs/musa-banner.svg         Banner musical</code></pre>

<details>
  <summary>🛠️ Tecnologías</summary>
  <ul>
    <li>App: React Native, Expo y TypeScript.</li>
    <li>API: Node.js con HTTP nativo.</li>
    <li>Datos futuros: PostgreSQL con perfiles, favoritos, amistades, invitaciones y actividad musical.</li>
  </ul>
</details>

## 🗺️ El camino de Musa

- [x] Primera interfaz navegable y marca Musa.
- [x] Búsqueda y favoritos de demostración.
- [x] API inicial y esquema de datos.
- [ ] Conectar la app con la API y guardar datos de forma persistente.
- [ ] Añadir cuentas y edición del perfil.
- [ ] Crear invitaciones y solicitudes de amistad.
- [ ] Mostrar en tiempo real lo que escuchan tus amigos.
- [ ] Integrar un servicio autorizado para la música.

## 🌱 Cómo trabajamos

Mantenemos **main** para versiones estables y usamos **develop** para integrar avances. Cada función nueva va en su propia rama:

<pre><code>git switch develop
git pull
git switch -c codex/nombre-de-la-funcion</code></pre>

La rama de función se integra en **develop**; cuando una versión esté lista, se publica desde **main**.

---

<div align="center"><sub>Hecho con ♫ y mucho cariño · Musa está creciendo</sub></div>

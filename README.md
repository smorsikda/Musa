# Musa

App móvil social de música con Expo, React Native y TypeScript, más una API inicial en Node.js.

## Estructura

- frontend/mobile: app Expo; src/components, src/screens, src/data y src/theme.
- backend/api: API HTTP de catálogo de muestra y estado de reproducción demo.
- backend/database/schema.sql: modelo inicial para perfiles, canciones, favoritos, amistades, invitaciones y actividad.

## Arranque

- npm run mobile: abre Expo.
- npm run api: inicia la API en el puerto 4000.

El catálogo y los favoritos de la app son de muestra. El backend guarda el estado en memoria y se reinicia al detenerlo. El próximo paso será conectar búsqueda y perfiles con almacenamiento persistente y tiempo real.

La paleta usa #270F18, #49202D, #713747, #A05F70, #D0A0AA y #F0DDE0.

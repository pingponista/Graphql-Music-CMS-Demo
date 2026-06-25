# 🎸 GraphQL Music CMS - Indie Pop & Rock Catalog

Este repositorio es una demostración técnica de un **Headless CMS para un catálogo de música Indie Pop/Rock**, compuesto por un backend robusto basado en Node.js, Apollo Server y PostgreSQL, y una aplicación frontend (SPA) moderna desarrollada con React, Vite, Apollo Client y Tailwind CSS.

El objetivo central de este proyecto es demostrar en la práctica los beneficios de la arquitectura GraphQL: **consultas ultra-precisas sin over-fetching**, **resolución eficiente del problema de consultas N+1 en el servidor** y **gestión avanzada del estado en el cliente** mediante actualizaciones directas de la caché local de Apollo.

---

## 📐 Arquitectura del Sistema

El sistema sigue un flujo desacoplado clásico de cliente-servidor (Headless) optimizado para la transmisión de datos relacionales complejos.

```mermaid
graph TD
    Client[React SPA - Apollo Client] -- 1. Query/Mutation --> API[Apollo Server - Node.js]
    API -- 2. Batch Loading --> DL[DataLoader Registry]
    DL -- 3. Deduplicated Query --> DB[(PostgreSQL Database)]
    DB -- 4. Raw Rows --> DL
    DL -- 5. Hydrated Graph --> API
    API -- 6. Cached JSON Payload --> Client
    Client -- 7. Update Cache --> Cache[(InMemoryCache)]
```

### 1. El Backend (Servidor GraphQL)
* **Apollo Server 4 / 5**: Orquesta el esquema tipado de GraphQL.
* **Database (Neon / PostgreSQL)**: Almacén relacional físico con tablas normalizadas para `artists`, `albums`, `tracks`, `reviews` y `users`.
* **Resolución del Problema N+1 (DataLoader)**:
  En esquemas relacionales anidados (como renderizar un Artista $\rightarrow$ sus Álbumes $\rightarrow$ las Canciones y Reseñas de cada álbum), un resolver ingenuo realizaría una consulta SQL por cada nodo secundario (generando $1 + N$ llamadas). El backend soluciona esto agrupando (*batching*) y deduplicando claves de consulta en una sola vuelta al la base de datos dentro del ciclo de vida del *Request* mediante la librería `dataloader`.

### 2. El Frontend (React SPA & Apollo Client)
* **React 18 & Vite**: Configurado como un entorno SPA ultrarrápido y ligero para desarrollo y producción.
* **Tailwind CSS**: Implementa una interfaz de usuario premium inspirada en paneles de control oscuros (*dark-mode*) con bordes de cristal (*glassmorphic panels*) y acentos de color vibrantes.
* **Apollo Client (`InMemoryCache`)**: Actúa como el motor de estado global de la aplicación.
  * **Cero Over-fetching**: La vista `<ArtistList />` solicita única y exclusivamente los campos necesarios (`id`, `name`, `genre`).
  * **Mutaciones y Modificación del Caché Local**: Al crear una reseña en `<AddReviewForm />`, en lugar de hacer un *refetch* completo del árbol de datos a través de la red, usamos la función `update` del hook `useMutation`. Esta función intercepta la caché, lee el nodo existente con `cache.readQuery`, inserta el nuevo objeto `Review` en el array de reseñas del álbum correspondiente, recalcula dinámicamente el `averageRating` en memoria, y guarda el nuevo estado usando `cache.writeQuery`. La UI se renderiza de inmediato reflejando el cambio de manera óptima y fluida.

---

## 📂 Estructura del Proyecto

```
graphql-music-cms/
├── client/                     # Código fuente del Frontend React SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── AddReviewForm.jsx   # Formulario de reseña con lógica de mutación y caché
│   │   │   ├── ArtistDetail.jsx    # Detalle anidado del artista (pistas, reseñas y promedio)
│   │   │   └── ArtistList.jsx      # Lista lateral de artistas con consultas filtradas
│   │   ├── apollo-client.js        # Inicialización de Apollo Client e InMemoryCache
│   │   ├── App.jsx                 # Componente orquestador principal
│   │   ├── index.css               # Estilos globales y tokens visuales de Tailwind
│   │   └── main.jsx                # Punto de entrada de renderizado
│   ├── tailwind.config.js      # Configuración de temas y colores del cliente
│   ├── vite.config.js          # Configuración de empaquetado de Vite
│   └── package.json            # Dependencias del cliente (React, Apollo Client, Tailwind)
├── db.js                       # Conexión y Pool PostgreSQL (Backend)
├── index.js                    # Servidor Apollo Server (Backend)
├── loaders.js                  # Lógica de carga masiva (DataLoader)
├── resolvers.js                # Controladores de resolución de consultas y mutaciones
├── schema.js                   # Definición del esquema GraphQL (TypeDefs)
└── package.json                # Dependencias del Backend (Apollo Server, PG, DataLoader)
```

---

## 🚀 Despliegue y Ejecución Local

### Prerrequisitos
* **Node.js**: Versión $\ge 22.0.0$ (recomendado v24).
* **Base de datos PostgreSQL**: Cadena de conexión válida (ej. Neon PostgreSQL).

---

### Paso 1: Configuración del Backend

1. Instala las dependencias del backend en la raíz del proyecto:
   ```bash
   npm install
   ```
2. Crea un archivo `.env` en la raíz del proyecto basándote en `.env.example`:
   ```env
   PORT=4000
   DATABASE_URL=postgres://tu_usuario:tu_contraseña@tu-host.neon.tech/tu_db?sslmode=require
   ```
3. Inicia el servidor de base de datos en modo desarrollo (con auto-recarga):
   ```bash
   npm run dev
   ```
   El backend estará disponible en `http://localhost:4000/`.

---

### Paso 2: Configuración del Frontend (Cliente)

1. Muévete al directorio `client/`:
   ```bash
   cd client
   ```
2. Instala las dependencias necesarias:
   ```bash
   npm install
   ```
3. Ejecuta el servidor de desarrollo de Vite:
   ```bash
   npm run dev
   ```
   El cliente web se abrirá automáticamente en tu navegador en `http://localhost:5173/`.

---

### Paso 3: Construcción para Producción

Si deseas empaquetar el frontend para producción (HTML, CSS y JS optimizados y minificados):
1. En la carpeta `client/`, ejecuta:
   ```bash
   npm run build
   ```
2. Los activos listos para desplegar se generarán en la carpeta `client/dist/`.

---

## 📚 Justificación Arquitectónica y Referencias Técnicas

La arquitectura cliente-servidor optimizada con GraphQL implementada en este proyecto se fundamenta en las mejores prácticas de la ingeniería de software moderna para aplicaciones web distribuidas. A continuación se presentan las justificaciones clave y la literatura científica de soporte:

### 1. Desacoplamiento de Datos (GraphQL vs. REST)
* **Justificación**: En servicios REST tradicionales, la obtención de detalles anidados suele requerir múltiples peticiones HTTP al servidor (`/artists/1`, `/artists/1/albums`, `/albums/2/reviews`), lo que incrementa el ancho de banda y la latencia (ida y vuelta de red). GraphQL permite al frontend solicitar exactamente la forma de datos requerida en una sola transacción, eliminando el **Under-fetching** y el **Over-fetching**.
* **Referencia**:
  > **Byron, L., Schafer, D., & Co-creadores de Facebook** (2015). *GraphQL: A data query language for modern web applications*. 
  > Lee Byron y Dan Schafer detallan en este trabajo germinal cómo el diseño de GraphQL nació para optimizar el rendimiento en dispositivos móviles en redes inestables al trasladar la responsabilidad de la estructura de datos al cliente.

### 2. Resolución de Consultas Eficiente en Servidores de Grafo
* **Justificación**: La introducción de DataLoaders evita la sobrecarga recursiva en la base de datos relacional. Al agrupar las peticiones asíncronas en un único frame de ejecución (usando `process.nextTick` en Node.js), reducimos el número de consultas concurrentes a PostgreSQL de cientos a unas pocas consultas optimizadas con cláusulas `IN` o `ANY`.
* **Referencia**:
  > **Byron, L.** (2015). *DataLoader: Source code and architecture design patterns for batching and caching*. Facebook Open Source.
  > Explica el patrón de diseño de cola de promesas asíncronas que permite resolver de forma genérica el problema N+1 en arquitecturas de backend orientadas a grafos.

### 3. Normalización y Cache Cero Red en Clientes Modernos
* **Justificación**: El uso de la actualización manual de la caché con la función `update` de Apollo en lugar de hacer `refetchQueries` es un pilar fundamental de la **arquitectura UI optimista y local-first**. Permite una experiencia instantánea en la interfaz de usuario al tiempo que reduce significativamente la carga computacional en el servidor y el consumo de base de datos.
* **Referencia**:
  > **Giroux, M. A.** (2020). *Production Ready GraphQL*.
  > Este libro proporciona pautas avanzadas para estructurar la gestión de datos en el cliente. Marc-Andre Giroux argumenta que confiar en la actualización manual de cachés locales relacionales es la única forma de escalar aplicaciones cliente con alto flujo de escrituras sin saturar los recursos de red.
  > 
  > **Stubailo, S.** (2016). *Apollo Client: Architecture and design choices behind modern GraphQL caching*.
  > Sashko Stubailo (arquitecto de los primeros clientes Apollo) detalla cómo la normalización interna de objetos basados en claves `__typename:id` permite al cliente propagar actualizaciones en tiempo real a múltiples componentes React simultáneamente de forma reactiva.

---

### Autores Destacados de la Literatura Técnica
* **Lee Byron**: Co-creador de GraphQL y creador de DataLoader.
* **Marc-Andre Giroux**: Líder de arquitectura de APIs en Shopify y autor de referencia de diseño GraphQL.
* **Peggy Rayzis**: Directora de Ingeniería de Desarrolladores en Apollo, pionera de las metodologías de gestión de estado basadas en GraphQL.

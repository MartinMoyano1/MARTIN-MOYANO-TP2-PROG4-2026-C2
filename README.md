# Camaradas — Red social

TP #2 · Programación IV · 2026 C2 · Martín Moyano

Aplicación dividida en dos proyectos:

| Carpeta | Stack |
| --- | --- |
| [`client/`](client) | Angular 22 |
| [`server/`](server) | NestJS 12 + MongoDB (Mongoose) + JWT + Cloudinary |

## Funcionalidades

### Sprint 1
- **Front**: Registro, Login, Publicaciones y Mi perfil; navegación entre componentes; favicon propio; formularios con validaciones y mensajes en modales.
- **Back**: módulos Autenticación, Usuarios y Publicaciones. Registro con contraseña encriptada (bcrypt) e imagen de perfil en Cloudinary. Login por correo o nombre de usuario que devuelve los datos del usuario y un token JWT.

### Sprint 2
- **Publicaciones**: listado ordenado por fecha o por cantidad de me gusta, paginado; cada publicación es un componente; dar y quitar me gusta; eliminar mis publicaciones; crear publicaciones con imagen opcional.
- **Mi perfil**: datos del usuario, foto y últimas 3 publicaciones con sus comentarios. Botón **Editar perfil** (nombre, apellido, fecha de nacimiento, descripción y foto).
- **Back**: alta de publicaciones, listado con orden, filtro por usuario y paginación (offset/limit), baja lógica (autor o administrador), me gusta (uno por usuario) y comentarios.
- **Extras**: health check (`/health`), límite de pedidos (ThrottlerModule), logger con interceptor y barra de carga global.

### Sprint 3
- **Página publicación** (`/publicaciones/:id`): la publicación en grande con sus comentarios, escribir comentarios, "Cargar más" (sin perder los anteriores) y editar los propios (quedan marcados como editados).
- **Página cargando**: al abrir la app valida el token con `POST /auth/autorizar` y redirige a publicaciones o al login.
- **Sesión**: el token (15 minutos) se guarda en el navegador; a los 10 minutos un modal pregunta si se quiere extender la sesión (`POST /auth/refrescar`). Un 401 lleva al login. Guards: solo se accede logueado.
- **Back**: comentarios (alta, listado paginado, edición), rutas `autorizar` y `refrescar`.

### Sprint 4
- **Administrador**: puede dar de baja cualquier publicación (y sus comentarios dejan de estar disponibles).
- **Dashboard/usuarios**: listado, alta con perfil a elección (radio buttons) y habilitar / deshabilitar. Un usuario deshabilitado no puede ingresar y se le avisa.
- **Dashboard/estadísticas**: gráficos de barras, líneas y torta (Chart.js), cada uno con su lapso de tiempo.
- **PWA** (service worker + manifest), **3 pipes propios** (`tiempoRelativo`, `plural`, `nombreCompleto`) y **3 directivas propias** (`appImagenRespaldo`, `appAutoFoco`, `*appSiAdmin`).
- **Back**: `AdminGuard` (403 si el token no es de un administrador), rutas de usuarios y de estadísticas.

## API

| Método | Ruta | Descripción | Respuestas |
| --- | --- | --- | --- |
| GET | `/health` | Estado de MongoDB y memoria | 200 · 503 |
| POST | `/auth/registro` | Registro (multipart, campo `imagenPerfil`) | 201 · 400 · 409 |
| POST | `/auth/login` | `{ identificador, contrasena }` | 200 · 400 · 401 |
| GET | `/usuarios/me` | Mis datos | 200 · 401 |
| PATCH | `/usuarios/me` | Editar mi perfil (multipart, `imagenPerfil` opcional) | 200 · 400 · 401 |
| GET | `/publicaciones?orden=fecha\|meGusta&usuario=&offset=&limit=` | Listado paginado | 200 · 400 · 401 |
| POST | `/publicaciones` | Alta (multipart: `titulo`, `mensaje`, `imagen?`) | 201 · 400 · 401 |
| GET | `/publicaciones/:id` | Una publicación | 200 · 400 · 404 |
| DELETE | `/publicaciones/:id` | Baja lógica (autor o administrador) | 200 · 403 · 404 |
| POST | `/publicaciones/:id/me-gusta` | Dar me gusta | 201 · 404 · 409 |
| DELETE | `/publicaciones/:id/me-gusta` | Quitar me gusta | 200 · 404 · 409 |
| GET | `/publicaciones/:id/comentarios?offset=&limit=` | Comentarios (más recientes primero) | 200 · 404 |
| POST | `/publicaciones/:id/comentarios` | `{ mensaje }` | 201 · 400 · 404 |
| PUT | `/comentarios/:id` | Editar comentario (solo el autor) | 200 · 403 · 404 |
| POST | `/auth/autorizar` | Valida el token y devuelve el usuario | 200 · 401 |
| POST | `/auth/refrescar` | Token nuevo con la misma payload (15 min) | 200 · 401 |
| GET | `/usuarios` | Listado de usuarios (admin) | 200 · 401 · 403 |
| POST | `/usuarios` | Alta con perfil (multipart, admin) | 201 · 400 · 403 · 409 |
| DELETE | `/usuarios/:id` | Deshabilitar (baja lógica, admin) | 200 · 400 · 403 · 404 |
| POST | `/usuarios/:id/habilitar` | Habilitar (alta lógica, admin) | 200 · 403 · 404 |
| GET | `/estadisticas/publicaciones-por-usuario?desde=&hasta=` | Gráfico de barras (admin) | 200 · 400 · 403 |
| GET | `/estadisticas/comentarios-por-dia?desde=&hasta=` | Gráfico de líneas (admin) | 200 · 400 · 403 |
| GET | `/estadisticas/comentarios-por-publicacion?desde=&hasta=` | Gráfico de torta (admin) | 200 · 400 · 403 |

Las rutas de publicaciones, comentarios, usuarios y estadísticas requieren el token (`Authorization: Bearer <token>` o la cookie `token`). El primer administrador se define cambiando `perfil` a `administrador` en la base; después se pueden crear otros desde el dashboard.

## Correr en local

Requiere Node 22 o 24 y una base MongoDB.

```bash
# Back
cd server
cp .env.example .env     # completar MONGO_URI, JWT_SECRET y CLOUDINARY_*
npm install
npm run start:dev        # http://localhost:3000

# Front
cd client
npm install
npm start                # http://localhost:4200
```

## Tests

```bash
cd server && npm test && npm run test:e2e
cd client && npm test
```

## Deploy

- **Back**: Render (Web Service, root directory `server`, build `npm ci --include=dev && npm run build`, start `npm run start:prod`).
- **Front**: Vercel (root directory `client`, configuración en `client/vercel.json`).
- **Base de datos**: MongoDB Atlas · **Imágenes**: Cloudinary.

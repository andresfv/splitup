# SPEC 02 — Control de acceso por usuario

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-12-25
> **Issue:** #17
> **Objetivo:** Exigir login con Google y limitar a solo lectura a los correos con rol participante, según listas de correos en variables de entorno.

## Por qué existe este spec

Hoy la app y su API no tienen autenticación.
No se puede desplegar en Vercel (#31) sin que cualquiera con la URL pueda leer y modificar datos.
La solución es mínima a propósito: sin registro, sin contraseñas y sin tabla de usuarios.

## Alcance

**Incluye:**

- Módulo `nuxt-auth-utils` con OAuth de Google como único método de login.
- Página `/login` con un layout propio sin sidebar y el botón "Ingresar con Google".
- Roles `admin` y `viewer` (participante) asignados por las listas `ADMIN_EMAILS` y `VIEWER_EMAILS`.
- Rechazo de correos que no están en ninguna lista o que Google no marca como verificados, con un mensaje en `/login`.
- Middleware de ruta global en `app/middleware/` que exige sesión en todas las páginas.
- Middleware de servidor en `server/middleware/` que exige sesión en `/api/*` y bloquea escrituras del rol participante.
- Recalcular el rol desde las listas en cada request a la API.
- Sesión con duración de 30 días.
- Pie del sidebar con nombre, correo y botón "Cerrar sesión".
- Ocultar al participante el grupo "Administrar" y los controles de crear, editar, borrar y marcar como pagado.
- El participante conserva la selección de ítems y la exportación a PNG en `/billMembers`.
- Redirigir a `/bills` después del login y al entrar a `/`.
- Archivo `.env.example` versionado con todas las variables.
- Actualizar `CLAUDE.md` con la arquitectura de auth.

**Fuera de alcance (para futuros specs):**

- Que cada participante vea solo sus registros (vincular correo con `member`).
- Login con correo y contraseña, y pantalla de registro.
- Usuarios y roles en la base de datos, con pantallas de administración.
- Configurar las variables de entorno en Vercel (queda en #31).
- Contenido nuevo para la página `/`.

## Modelo de datos

Este spec no agrega tablas ni columnas. La base de datos no cambia.

### Sesión (`shared/types/auth.d.ts`)

```ts
type Role = 'admin' | 'viewer';

declare module '#auth-utils' {
    interface User {
        email: string;
        name: string;
    }

    interface UserSession {
        role: Role;
    }
}
```

El archivo va en `shared/types/auth.d.ts` porque Nuxt 4 incluye `shared/**/*.d.ts` en los tsconfig de `app/` y `server/`.

### Configuración (`nuxt.config.ts`)

```ts
runtimeConfig: {
    dbPath: process.env.DB_PATH,
    adminEmails: process.env.ADMIN_EMAILS,   // "a@x.com,b@y.com"
    viewerEmails: process.env.VIEWER_EMAILS,
    session: { maxAge: 60 * 60 * 24 * 30 },  // 30 días
}
```

`nuxt-auth-utils` lee `NUXT_OAUTH_GOOGLE_CLIENT_ID`, `NUXT_OAUTH_GOOGLE_CLIENT_SECRET` y `NUXT_APP_SECRET` por convención (`NUXT_SESSION_PASSWORD` está deprecada desde `nuxt-auth-utils` 0.6).
Las listas son privadas: no van en `runtimeConfig.public`.

### Variables de entorno (`.env.example`)

```
DB_PATH=
NUXT_OAUTH_GOOGLE_CLIENT_ID=
NUXT_OAUTH_GOOGLE_CLIENT_SECRET=
NUXT_APP_SECRET=                # mínimo 32 caracteres
ADMIN_EMAILS=                   # separados por comas
VIEWER_EMAILS=                  # separados por comas
```

### Asignación de rol (`server/utils/roles.ts`)

`getRoleForEmail(email: string): Role | null`

- Normaliza con `trim` y minúsculas el correo y cada entrada de las listas.
- Devuelve `'admin'` si el correo está en `ADMIN_EMAILS`, aunque también esté en `VIEWER_EMAILS`.
- Devuelve `'viewer'` si solo está en `VIEWER_EMAILS`.
- Devuelve `null` si no está en ninguna lista.

### Rutas nuevas

| Ruta | Archivo | Uso |
| --- | --- | --- |
| `GET /auth/google` | `server/routes/auth/google.get.ts` | Inicia y recibe el OAuth de Google. |
| `/login` | `app/pages/login.vue` | Pantalla de login. Lee `?error=no-autorizado`. |
| `GET/DELETE /api/_auth/session` | provista por `nuxt-auth-utils` | Lee y cierra la sesión. |

## Plan de implementación

1. **Módulo y configuración.** Instalar `nuxt-auth-utils` con `pnpm add`. Agregarlo a `modules`. Agregar `adminEmails`, `viewerEmails` y `session.maxAge` en `runtimeConfig`. Crear `shared/types/auth.d.ts` y `.env.example`. Completar `.env` local. Prueba manual: `pnpm dev` arranca sin errores y la app funciona igual que hoy.
2. **Rol y OAuth.** Crear `server/utils/roles.ts` con `getRoleForEmail`. Crear `server/routes/auth/google.get.ts` con `defineOAuthGoogleEventHandler`. En `onSuccess`: si `email_verified` es falso o el rol es `null`, redirigir a `/login?error=no-autorizado` sin crear sesión. Si no, llamar a `setUserSession({ user: { email, name }, role })` y redirigir a `/bills`. En `onError`, redirigir a `/login?error=oauth`. Prueba manual: visitar `/auth/google` con un correo de `ADMIN_EMAILS` y ver la cookie de sesión.
3. **Página de login.** Crear `app/layouts/auth.vue` (sin sidebar, con `Toaster` y `ThemeToggle`). Crear `app/pages/login.vue` con `definePageMeta({ layout: 'auth' })`, el botón "Ingresar con Google" que navega a `/auth/google` con `external: true`, y el mensaje según `?error`. Prueba manual: un correo fuera de las listas vuelve a `/login` con el mensaje de rechazo.
4. **Middleware de ruta.** Crear `app/middleware/auth.global.ts` con `useUserSession()`. Sin sesión y fuera de `/login`: redirigir a `/login`. Con sesión en `/login` o en `/`: redirigir a `/bills`. Rol `viewer` en `/manage/*`: redirigir a `/bills`. Prueba manual: sin cookie, `/bills` redirige a `/login`.
5. **Fetch con cookie en SSR.** En `app/stores/split-up.ts`, hacer que las llamadas a la API reenvíen la cookie de la request durante SSR (`useRequestFetch()`). Prueba manual: con sesión, recargar `/bills` muestra los datos igual que hoy.
6. **Middleware de API.** Crear `server/middleware/auth.ts`. Ignorar rutas fuera de `/api/` y las de `/api/_auth/`. Sin sesión: 401. Recalcular el rol con `getRoleForEmail`: si es `null`, llamar a `clearUserSession` y responder 401. Si el rol cambió, actualizar la sesión. Si el rol es `viewer` y el método no es `GET`: 403. Mensajes de error en español con `createError`. Prueba manual: `curl` a `/api/bills` sin cookie responde 401.
7. **Sidebar.** En `app/components/common/mySideBar/MySidebar.vue`, agregar un pie con nombre, correo y botón "Cerrar sesión" (`clear()` y navegar a `/login`). Ocultar el grupo `manageGroup` si el rol es `viewer`. Prueba manual: cerrar sesión lleva a `/login` y `/bills` vuelve a pedir login.
8. **Composable de rol.** Crear `app/composables/useRole.ts` que expone `isAdmin` a partir de `useUserSession()`. Usarlo en el paso 7.
9. **UI de solo lectura: facturas.** Con `isAdmin`, ocultar en `app/pages/bills.vue` y `BillsCard.vue` los botones de crear, editar, borrar y marcar como pagado. Prueba manual: con un correo de `VIEWER_EMAILS`, `/bills` no muestra esos controles.
10. **UI de solo lectura: facturas por participante.** Con `isAdmin`, ocultar en `app/pages/billMembers.vue` y en los componentes de `app/components/billMembers/billMemberCard/` la edición de montos, "marcar como pagado" y "Marcar todo como pagado". Mantener la selección de ítems y la exportación a PNG.
11. **Documentación.** Agregar a `CLAUDE.md` una sección de auth: módulo, roles, variables de entorno, rutas, middlewares y `useRole`.

## Criterios de aceptación

- [x] Sin sesión, abrir `/bills`, `/billMembers`, `/manage/members` o `/` redirige a `/login`.
- [x] Sin sesión, `GET /api/bills` responde 401.
- [x] `GET /api/_auth/session` responde sin sesión y no devuelve 401.
- [x] `/login` no muestra el sidebar y muestra el botón "Ingresar con Google".
- [x] Un correo de `ADMIN_EMAILS` entra y llega a `/bills`.
- [x] Un correo de `ADMIN_EMAILS` puede crear, editar, borrar y marcar como pagado facturas, participantes y comercios.
- [x] Un correo en ambas listas entra como admin.
- [x] Un correo de `VIEWER_EMAILS` entra y ve las facturas y la tarjeta de cada participante.
- [x] Un correo de `VIEWER_EMAILS` no ve el grupo "Administrar" en el sidebar.
- [x] Un correo de `VIEWER_EMAILS` que abre `/manage/members` por URL termina en `/bills`.
- [x] Un correo de `VIEWER_EMAILS` no ve botones de crear, editar, borrar ni marcar como pagado en `/bills` y `/billMembers`.
- [x] Un correo de `VIEWER_EMAILS` puede seleccionar ítems y exportar a PNG la tarjeta de un participante.
- [x] Con sesión de `VIEWER_EMAILS`, un `POST`, `PUT` o `DELETE` a `/api/*` responde 403.
- [x] Un correo fuera de ambas listas vuelve a `/login` con un mensaje de acceso no autorizado y no recibe cookie de sesión.
- [x] Un correo en mayúsculas en `ADMIN_EMAILS` coincide con el mismo correo en minúsculas de Google.
- [x] Quitar un correo de las listas y reiniciar el servidor hace que su siguiente llamada a `/api/*` responda 401.
- [x] Al entrar a `/` con sesión se redirige a `/bills`.
- [x] La cookie de sesión vence a los 30 días.
- [x] El sidebar muestra nombre y correo del usuario, sin rol.
- [x] "Cerrar sesión" lleva a `/login` y después `/bills` vuelve a pedir login.
- [x] Recargar `/bills` con sesión muestra los datos (el SSR envía la cookie a la API).
- [x] `.env.example` existe y lista las seis variables sin valores reales.
- [x] `CLAUDE.md` describe la arquitectura de auth.
- [x] `pnpm build` termina sin errores.

## Decisiones

- **Sí:** `nuxt-auth-utils` con Google. Sesión sellada en cookie, sin tabla de usuarios ni contraseñas.
- **No:** login con correo y contraseña. Requiere registro, hash y recuperación de contraseña.
- **Sí:** roles por listas en variables de entorno. Hoy solo usan la app unas pocas personas.
- **No:** usuarios y roles en la base de datos. Requiere pantallas de administración que no se necesitan aún.
- **Sí:** el middleware de servidor es la protección real. La UI solo oculta controles por comodidad.
- **Sí:** recalcular el rol en cada request a `/api/*`. Quitar un correo de las listas revoca el acceso al reiniciar o redesplegar, sin esperar a que venza la sesión.
- **No:** confiar en el rol guardado hasta que venza la sesión. Un correo revocado seguiría con acceso hasta 30 días.
- **Sí:** sesión de 30 días. Es una app personal de uso frecuente.
- **Sí:** normalizar correos con `trim` y minúsculas, y exigir `email_verified`. Evita fallos por mayúsculas o espacios en `.env`.
- **Sí:** si un correo está en ambas listas, gana admin.
- **Sí:** ocultar el grupo "Administrar" al participante y redirigir `/manage/*` a `/bills`. Esas páginas solo sirven para modificar.
- **No:** mostrar `/manage/*` en solo lectura al participante. No aporta información que no esté ya en las facturas.
- **Sí:** el participante puede seleccionar ítems y exportar PNG. Ninguna de las dos acciones escribe en la base.
- **Sí:** `/login` con layout propio sin sidebar. El sidebar no tiene sentido sin sesión.
- **Sí:** rechazo con `/login?error=no-autorizado`, sin crear sesión.
- **Sí:** pie del sidebar con nombre y correo, sin mostrar el rol.
- **Sí:** destino tras el login y al entrar a `/` es `/bills`. `index.vue` hoy está vacía.
- **No:** volver a la ruta pedida antes del login. Agrega estado para poco beneficio con tres páginas.
- **Sí:** `.env.example` versionado. Documenta las variables sin exponer valores.
- **Sí:** este spec va antes de #31 y se prueba sobre SQLite local. Auth no toca la base de datos.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Las llamadas `$fetch` del store durante SSR no envían la cookie y la API responde 401 | El paso 5 usa `useRequestFetch()` antes de activar el middleware de API en el paso 6. Criterio: recargar `/bills` con sesión muestra datos. |
| El middleware de API bloquea las rutas de `nuxt-auth-utils` | Excluir `/api/_auth/`. El OAuth vive en `/auth/google`, fuera de `/api/`. |
| La URL de callback no coincide con la registrada en Google Cloud Console | Registrar `http://localhost:3000/auth/google` para local. La URL de Vercel se registra en #31. |
| Algún control de escritura queda visible para el participante | La API responde 403 de todos modos. Revisar con `grep` los componentes que llaman a `add*`, `update*` y `delete*` del store. |
| El rol en la sesión del cliente queda desactualizado tras cambiar las listas | El servidor recalcula el rol en cada request y actualiza la sesión. La UI se corrige en la siguiente carga. |
| `NUXT_APP_SECRET` corto o filtrado | Mínimo 32 caracteres. `.env` está en `.gitignore`; `.env.example` no lleva valores. |

## Lo que **no** incluye este spec

- Filtrar registros por participante según su correo.
- Login con correo y contraseña, o registro.
- Usuarios y roles en la base de datos.
- Configuración de variables en Vercel (#31).
- Contenido nuevo para la página `/`.

Cada uno de estos puntos, si se implementa, va en su propio spec.

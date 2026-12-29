# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto
SplitUp: app Nuxt 4 para dividir facturas compartidas entre participantes. UI, comentarios, mensajes de error y commits en español.

## Comandos
Gestor de paquetes: **pnpm**.
- `pnpm dev` — servidor de desarrollo (http://localhost:3000)
- `pnpm build` / `pnpm preview` — build de producción y previsualización. `preview` requiere una URL de Turso: el build no incluye el binario nativo que necesita una base `file:`
- `node --env-file=<archivo> scripts/copy-db.mjs` — copia una base completa entre un archivo y Turso
- `pnpm reset` — borra `node_modules`, `.nuxt`, `.output`, `.nitro` y reinstala
- Agregar componentes shadcn: `pnpm dlx shadcn-vue@latest add <componente>` (se generan en `app/components/ui/`, config en `components.json`)

No hay linter ni suite de tests configurados.

## Base de datos
- libSQL vía `@libsql/client`: Turso en producción y un archivo SQLite en local. Cliente único en `server/utils/db.ts` (`await getDb()`): usa `@libsql/client` si la URL empieza por `file:` y `@libsql/client/web` para Turso, porque Nitro no incluye el binario nativo en el build.
- Conexión definida por `TURSO_DATABASE_URL` (`file:./data/splitup.db` en local, `libsql://...` en Turso) y `TURSO_AUTH_TOKEN` (vacía en local) → `runtimeConfig.tursoDatabaseUrl` y `runtimeConfig.tursoAuthToken`.
- Consultas con `db.execute({ sql, args })`: filas en `rows`, filas afectadas en `rowsAffected`. Convertir `lastInsertRowid` con `Number()`, porque es `bigint` y no se puede serializar a JSON.
- Claves foráneas en Turso: vienen activas en cada conexión y no hay que configurarlas. `PRAGMA foreign_keys = ON/OFF` solo afecta a su propia conexión. En una base nueva, comprobar que `PRAGMA foreign_keys` devuelve `1`.
- `scripts/copy-db.mjs` copia esquema y filas a una base vacía y compara ambas al final. Lee `SOURCE_DATABASE_URL`, `SOURCE_AUTH_TOKEN`, `TARGET_DATABASE_URL` y `TARGET_AUTH_TOKEN`. Se detiene si el destino ya tiene tablas o si el origen está en `%LOCALAPPDATA%\SplitUp\` (base original del piloto). Si se agrega una tabla, incluirla en `TABLES`.
- `*.db` está en `.gitignore`; `data/splitup.db.bk` sí se versiona y es la referencia del esquema (no hay migraciones ni archivo SQL).
- Tablas: `member`, `place`, `bill` (`place`, `amount`, `is_paid`, `date`), `bill_member` (`bill`, `member`, `amount`, `is_paid`). Columnas en snake_case; la API las mapea a camelCase (`placeId`, `billId`, `memberId`, `isPaid`) y convierte booleanos 0/1.

## Arquitectura
- **Server** (`server/api/<recurso>/`): rutas de archivo Nitro por recurso (`members`, `places`, `bills`, `bills-members`) con `index.get`, `index.post`, `[id].put`, `[id].delete`. Validación de body con `readValidatedBody` + esquemas zod en `server/schemas/`. Errores: `console.error` + `createError('<mensaje en español>')`.
- **Estado** (`app/stores/split-up.ts`): un único store Pinia `useSplitUpStore` concentra todo el CRUD (llamadas con `apiFetch = useRequestFetch()`, que reenvía la cookie de sesión en SSR; no usar `$fetch` directo), validaciones de cliente, toasts (`vue-sonner`) y lógica derivada (filtro por rango de fechas `fromDate`/`toDate`, resúmenes por miembro, `isBillPaid`). Las páginas llaman `initData()` dentro de `useAsyncData`; `initData` solo carga listas vacías.
- Reglas de negocio en el store, no en el servidor: p. ej. `deleteBill` borra primero sus `bill_member` uno por uno; el reparto de montos entre participantes se recalcula del lado del cliente.
- Errores de fetch en el cliente: `handleFetchError` (`app/utils/handleFetchError.ts`) → toast si status < 500, si no `showError`.
- **Tipos**: interfaces globales (`Member`, `Place`, `Bill`, `BillMember` y DTOs de UI `*DTO`) en `app/types/index.d.ts`, sin import. Tipos compartidos entre `app/` y `server/` en `shared/types/` (la carpeta `types/` de la raíz no entra en los tsconfig de Nuxt 4).
- **UI**: shadcn-vue (estilo new-york, reka-ui) en `app/components/ui/` — generados, no editar a mano salvo necesidad. Componentes propios por dominio en `app/components/<dominio>/<componente>/Componente.vue`; envoltorios reutilizables en `app/components/common/` (prefijo `My*`). Tailwind v4 vía `@tailwindcss/vite`, CSS en `app/assets/css/tailwind.css`. Modo oscuro con `@nuxtjs/color-mode`.
- Navegación del sidebar definida en `app/composables/useNavigation.ts`.
- Utilidades auto-importadas en `app/utils/` (formato de moneda/fecha, normalización de fechas, export a PNG con `html-to-image`).

## Autenticación
- Módulo `nuxt-auth-utils` con OAuth de Google como único login. Sesión sellada en cookie (`nuxt-auth-session`), 30 días (`runtimeConfig.session.maxAge`). Sin tabla de usuarios.
- **Roles** `admin` y `viewer` (participante, solo lectura) según las listas `ADMIN_EMAILS` y `VIEWER_EMAILS` (correos separados por comas). `getRoleForEmail` (`server/utils/roles.ts`) normaliza con `trim` y minúsculas; si un correo está en ambas listas gana `admin`; si no está en ninguna devuelve `null`.
- **Tipos** de sesión (`User { email, name }`, `UserSession { role }`, `Role` global) en `shared/types/auth.d.ts`.
- **Variables de entorno** (ver `.env.example`): `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `NUXT_OAUTH_GOOGLE_CLIENT_ID`, `NUXT_OAUTH_GOOGLE_CLIENT_SECRET`, `NUXT_APP_SECRET` (mín. 32 caracteres; `NUXT_SESSION_PASSWORD` está deprecada), `ADMIN_EMAILS`, `VIEWER_EMAILS`. Las listas van en `runtimeConfig` privado, nunca en `public`. Cambiar las listas requiere reiniciar o redesplegar.
- **Rutas**:
  - `GET /auth/google` (`server/routes/auth/google.get.ts`): inicia y recibe el OAuth. Rechaza correos no verificados o sin rol con `/login?error=no-autorizado` sin crear sesión; si falla el OAuth, `/login?error=oauth`. Si no, crea la sesión y redirige a `/bills`. Callback local registrado en Google Cloud: `http://localhost:3000/auth/google`.
  - `/login` (`app/pages/login.vue`, layout `app/layouts/auth.vue` sin sidebar).
  - `GET/DELETE /api/_auth/session`: provistas por el módulo.
- **Middleware de servidor** (`server/middleware/auth.ts`): es la protección real. En `/api/*` (excepto `/api/_auth/`) exige sesión (401), recalcula el rol en cada request (sin rol: `clearUserSession` + 401; si cambió, actualiza la sesión) y responde 403 a métodos distintos de `GET` del rol `viewer`.
- **Middleware de ruta** (`app/middleware/auth.global.ts`): sin sesión redirige a `/login`; con sesión, `/` y `/login` redirigen a `/bills`; el `viewer` en `/manage/*` va a `/bills`.
- **UI**: `useRole()` (`app/composables/useRole.ts`) expone `isAdmin` para ocultar controles de escritura (crear, editar, borrar, marcar como pagado) y el grupo "Administrar" del sidebar. Solo es comodidad: todo control nuevo que escriba en la API debe ocultarse con `isAdmin`. El `viewer` conserva la selección de ítems y la exportación a PNG. El pie del sidebar muestra nombre, correo y "Cerrar sesión" (`clear()` + `/login`).

## Despliegue
- Vercel (plan Hobby), configurado en `vercel.json`: funciones en `iad1`, junto a la base de Turso en `aws-us-east-1`, y despliegue solo desde `master`. Sin vistas previas por rama o PR.
- Las variables de entorno se configuran en Vercel solo para Production, con un `NUXT_APP_SECRET` distinto del local. Cambiarlas requiere redesplegar.
- Callback de Google en producción: `https://<dominio>.vercel.app/auth/google`.

## Convenciones de git
- Ramas: `<issue>-<descripcion-en-kebab>`; PRs contra `master`.
- Commits: Conventional Commits con número de issue, en español: `feat(#15): ...`, `fix(#18): ...`, `refactor(#16): ...`.

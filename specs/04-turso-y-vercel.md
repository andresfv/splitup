# SPEC 04 — Base de datos en Turso y despliegue en Vercel

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-28
> **Issue:** #31
> **Objetivo:** Usar SplitUp desde Vercel con los datos actuales del piloto guardados en Turso.

## Por qué existe este spec

Hoy la app guarda los datos en un archivo SQLite local.
Vercel no ofrece disco persistente, así que ese archivo no sirve allí.
Turso usa libSQL, compatible con SQLite, y permite conservar el esquema y las consultas SQL.
El login del SPEC 02 ya protege la app y su API, requisito para publicar la URL.

## Alcance

**Incluye:**

- Reemplazar `sqlite` y `sqlite3` por `@libsql/client`.
- Ajustar las 16 rutas de `server/api/` a la API de libSQL.
- Reemplazar `DB_PATH` por `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`.
- Desarrollo local con un archivo (`file:...`) y el mismo cliente.
- Script versionado que copia una base completa entre un archivo y Turso, en ambos sentidos.
- Activar las claves foráneas en la plataforma de Turso, y agregar triggers solo si eso no funciona.
- Base de ensayo en Turso para probar antes de usar los datos reales.
- Despliegue en Vercel (plan Hobby), solo desde `master`.
- Callback de Google para la URL de producción.
- Importar los datos del piloto y eliminar `SplitUp.bat` al final, con la app ya comprobada en Vercel.
- Actualizar `CLAUDE.md`, `README.md` y `.env.example`.

**Fuera de alcance (para futuros specs):**

- Despliegues de vista previa por rama o PR.
- Dominio propio.
- Respaldo manual de Turso desde la app (#36). Mientras tanto, `scripts/copy-db.mjs` permite hacerlo desde la terminal.
- Agrupar en una transacción las operaciones que el store hace en varias llamadas, como `deleteBill`.
- Migrar del cliente libSQL al motor nuevo de Turso.
- Sistema de migraciones de esquema.

## Modelo de datos

Este spec no cambia tablas ni columnas.
Si el paso 5 lo requiere, agrega triggers en `data/migrations/02-integridad-referencial.sql`.

### Configuración (`nuxt.config.ts`)

```ts
runtimeConfig: {
    tursoDatabaseUrl: process.env.TURSO_DATABASE_URL, // reemplaza a dbPath
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
    // adminEmails, viewerEmails y session no cambian
}
```

### Variables de entorno

| Variable | Local | Vercel (solo Production) |
| --- | --- | --- |
| `TURSO_DATABASE_URL` | `file:./data/splitup.db` | `libsql://...` |
| `TURSO_AUTH_TOKEN` | vacía | token de la base |
| `NUXT_OAUTH_GOOGLE_CLIENT_ID` | sin cambios | configurar |
| `NUXT_OAUTH_GOOGLE_CLIENT_SECRET` | sin cambios | configurar |
| `NUXT_APP_SECRET` | sin cambios | valor propio, distinto del local |
| `ADMIN_EMAILS`, `VIEWER_EMAILS` | sin cambios | configurar |

### Equivalencias en las rutas

| Hoy (`sqlite`) | Con `@libsql/client` |
| --- | --- |
| `db.all(sql)` | `(await db.execute(sql)).rows` |
| `db.run(sql, [..])` | `db.execute({ sql, args: [..] })` |
| `result.changes` | `result.rowsAffected` |
| `result.lastID` | `Number(result.lastInsertRowid)` |

`lastInsertRowid` es `bigint` y no se puede serializar a JSON sin convertirlo.

### Bases en Turso

| Base | Uso |
| --- | --- |
| `splitup-ensayo` | Pruebas de integridad, importación y primer despliegue. Se elimina al final. |
| `splitup` | Datos reales. |

Ambas van en `aws-us-east-1` (Virginia), junto a las funciones de Vercel en `iad1` (Washington, D.C.).

### Script `scripts/copy-db.mjs`

```
node --env-file=<archivo> scripts/copy-db.mjs
```

- Lee `SOURCE_DATABASE_URL`, `SOURCE_AUTH_TOKEN`, `TARGET_DATABASE_URL` y `TARGET_AUTH_TOKEN` del entorno. Los tokens no se pasan como argumentos.
- Solo lee del origen.
- Se detiene si el destino ya tiene tablas.
- Se detiene si el origen es el archivo original del piloto en `%LOCALAPPDATA%\SplitUp\`.
- Crea tablas, índices y triggers a partir de `sqlite_master`.
- Copia las filas en el orden `place`, `member`, `bill`, `bill_member`, con sus ids.
- Al final compara origen y destino: número de filas por tabla, suma de `amount` de `bill` por moneda, suma de `amount` de `bill_member`, y contenido fila por fila.
- Termina con código distinto de 0 si algo no coincide.

## Plan de implementación

Hasta el paso 9, los `pnpm build` de prueba se ejecutan en un `git worktree` aparte.
El piloto usa la carpeta `.output` de este repositorio, y un build nuevo ahí dejaría de leer `NUXT_DB_PATH`.

1. **Cliente y rutas.** Instalar `@libsql/client`. Cambiar `server/utils/db.ts` para que `getDb()` devuelva un cliente único creado con la configuración nueva, y falle con un mensaje claro si falta `TURSO_DATABASE_URL`. Ajustar las 16 rutas según la tabla de equivalencias. En `handleDbError`, reconocer todo código que empiece por `SQLITE_CONSTRAINT`. Actualizar `nuxt.config.ts`, `.env.example` y el `.env` local. Prueba manual: con `pnpm dev`, crear, editar y borrar un participante, un comercio y una factura con reparto.
2. **Limpieza de dependencias.** Quitar `sqlite` y `sqlite3` de `package.json`, y `sqlite3` de `pnpm-workspace.yaml`. Prueba manual: `pnpm install` y `pnpm build` terminan sin errores.
3. **Script de copia.** Crear `scripts/copy-db.mjs`. Prueba manual: copiar `data/splitup.db` a un archivo nuevo y ver la comparación correcta. Repetir sobre el mismo destino y ver que se detiene.
4. **Base de ensayo.** El usuario crea la cuenta de Turso, la base `splitup-ensayo` y su token. Cargarla con el script desde `data/splitup.db`. Prueba manual: `pnpm dev` apuntando a `splitup-ensayo` muestra los datos.
5. **Integridad referencial.** Activar las claves foráneas de `splitup-ensayo` en la plataforma de Turso. Después, borrar un comercio con facturas y crear una factura con un comercio inexistente.
   - Si ambas operaciones responden 409, no se agrega nada más. Anotar en `CLAUDE.md` cómo se activó la opción.
   - Si la opción no existe o alguna operación se completa, y no hay otra forma de activarlas, crear `data/migrations/02-integridad-referencial.sql`. Sus triggers cubren `INSERT`, `UPDATE` y `DELETE` en las tres relaciones, con `RAISE(ABORT, 'FOREIGN KEY constraint failed')`. Aplicarla a `data/splitup.db`, `data/splitup.db.bk` y `splitup-ensayo`, y repetir la prueba.
   - Registrar el resultado en la sección Decisiones de este spec.
6. **Configuración de Vercel.** Crear `vercel.json` con `regions: ["iad1"]` y `git.deploymentEnabled` en `false` para `**` y `true` para `master`. Prueba manual: un build con `NITRO_PRESET=vercel` termina sin errores.
7. **Documentación.** Actualizar `CLAUDE.md` (base de datos, variables y despliegue), `README.md` (configuración y tecnologías) y las instrucciones de uso de `scripts/copy-db.mjs`.
8. **Despliegue con la base de ensayo.** Fusionar el PR en `master`. El usuario conecta el repositorio a Vercel y configura las variables solo en Production, con `splitup-ensayo`. Registrar `https://<dominio>.vercel.app/auth/google` en Google Cloud. Prueba manual: login y CRUD completo desde la URL de Vercel.
9. **Cambio a los datos reales.** Requiere confirmación explícita del usuario al momento de ejecutarlo.
   1. Cerrar el piloto y comprobar que el puerto 3100 está libre.
   2. Copiar el `splitup.db` del piloto a una carpeta temporal y comparar el hash de ambos archivos.
   3. Aplicar a la copia la migración `02`, si existe.
   4. Crear la base `splitup`, activar sus claves foráneas igual que en el paso 5 y cargarla con el script desde la copia.
   5. Cambiar `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` en Vercel y redesplegar.
   6. Prueba manual: comparar en Vercel los totales de un mes con los del piloto.
10. **Cierre.** Copiar `splitup` desde Turso a un archivo local con el script, para comprobar la salida de datos. Cuando el usuario confirme que la app funciona bien en Vercel, eliminar `SplitUp.bat`, `SplitUp.ico` y `splitup-ensayo`. El `splitup.db` original se conserva sin cambios como respaldo.

## Criterios de aceptación

- [x] `package.json` no contiene `sqlite` ni `sqlite3`.
- [x] No quedan referencias a `DB_PATH` ni a `dbPath` en el código, `.env.example`, `README.md` ni `CLAUDE.md`.
- [x] `pnpm dev` funciona con `TURSO_DATABASE_URL=file:./data/splitup.db` y sin token.
- [x] Sin `TURSO_DATABASE_URL`, el log del servidor indica qué variable falta.
- [x] Crear un participante, un comercio, una factura y un reparto devuelve un `id` numérico en cada caso.
- [x] Editar o borrar un `id` inexistente responde 404.
- [x] Crear un comercio con nombre repetido responde 409, en local y en Turso.
- [x] Borrar un comercio con facturas responde 409, en local y en Turso.
- [x] Borrar un participante con facturas responde 409, en local y en Turso.
- [x] Crear una factura con un comercio inexistente responde 409, en local y en Turso.
- [x] El script de copia se detiene si el destino ya tiene tablas.
- [x] El script de copia se detiene si el origen es el archivo original del piloto.
- [x] El script reporta coincidencia de filas, sumas y contenido entre la copia del piloto y `splitup`.
- [x] El hash del `splitup.db` del piloto es el mismo antes y después de la migración.
- [x] `SplitUp.bat` ya no existe y el `splitup.db` original se conserva.
- [x] El script genera un archivo SQLite local a partir de `splitup`, y la comparación coincide.
- [x] En Vercel, un correo de `ADMIN_EMAILS` inicia sesión y completa el CRUD de participantes, comercios, facturas y reparto.
- [x] En Vercel, un correo de `VIEWER_EMAILS` inicia sesión y no puede modificar datos.
- [x] En Vercel, `GET /api/bills` sin sesión responde 401.
- [x] Un push a una rama distinta de `master` no crea un despliegue en Vercel.
- [x] Las funciones de Vercel se ejecutan en `iad1`.
- [x] Las variables de Turso existen solo en el entorno Production de Vercel.
- [x] Ningún token ni secreto aparece en archivos versionados.
- [x] `CLAUDE.md` describe la conexión a Turso, las variables y el despliegue.
- [x] `pnpm build` termina sin errores.

## Decisiones

- **Sí:** mantener Turso aunque Supabase anunció su compra el 2026-10-02. La plataforma sigue operando con plan gratuito y es la migración más corta desde SQLite.
- **Sí:** el script copia en ambos sentidos. Permite sacar los datos de Turso a un archivo SQLite si el servicio cambia.
- **Sí:** ajustar las rutas a la API de libSQL. Son cambios mecánicos y no queda una capa propia que mantener.
- **No:** adaptador en `db.ts` que imite a `sqlite`. El issue #31 lo sugería, pero también pedía ajustar las rutas.
- **No:** ejecutar `PRAGMA foreign_keys = ON` en `getDb()`, como pedía el issue. Cada `execute()` remoto abre su propio stream, así que el PRAGMA no persiste. En una prueba local con `@libsql/client` 0.18.0, tampoco tuvo efecto dentro de `batch()` ni de `transaction()`.
- **Sí:** activar las claves foráneas en la plataforma de Turso y comprobarlas con una prueba. La documentación indica que están desactivadas por defecto. Los triggers son la alternativa si no hay otra solución. En modo archivo, la misma prueba local mostró que están activas.
- **Resultado del paso 5 (2026-12-28):** las claves foráneas ya están activas en `splitup-ensayo` para cada conexión nueva, y todas las violaciones probadas responden 409. No se agregan triggers. `PRAGMA foreign_keys` solo afecta a su propia conexión: ejecutar `OFF` no cambió las conexiones siguientes, así que ejecutar `ON` en la consola de Turso tampoco es lo que las activa. En el paso 9 hay que comprobar que `PRAGMA foreign_keys` devuelve `1` en `splitup` antes de usarla.
- **No:** validar la integridad con consultas previas en las rutas. Agrega viajes de red y deja una ventana entre la consulta y la escritura.
- **Sí:** script de Node para importar. La CLI de Turso requiere WSL en Windows.
- **No:** subir el archivo con la Platform API. Requiere un token con permisos sobre toda la cuenta.
- **Sí:** ensayar con `splitup-ensayo` antes de cargar los datos reales. Las pruebas de CRUD no tocan datos reales.
- **Sí:** eliminar `SplitUp.bat` al final, después de comprobar la app en Vercel. Ya no será necesario y evita dos bases con datos distintos.
- **Sí:** conservar el `splitup.db` original. Es el respaldo de los datos previos a la migración.
- **Sí:** desplegar solo `master`. Las demás ramas no pueden tocar los datos reales.
- **No:** despliegues de vista previa. Su URL cambia y el login con Google no funcionaría.
- **Sí:** URL pública sin protección adicional de Vercel. El SPEC 02 ya exige sesión en páginas y API.
- **Sí:** no conservar los contadores de `sqlite_sequence`. Los ids existentes se mantienen; solo podría reutilizarse el id de un registro ya borrado.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un `pnpm build` en este repositorio reemplaza el `.output` del piloto, que pasaría a escribir en otra base | Compilar en un `git worktree` aparte hasta el paso 9. No usar `SplitUp.bat rebuild` durante la implementación. |
| Pérdida o alteración de los datos del piloto | Trabajar sobre una copia, comparar hashes y exigir confirmación en el paso 9. El script rechaza el archivo original. |
| Se registran facturas en el piloto después de la copia | Cerrar el piloto antes de copiar y no volver a abrirlo. Si se usó, repetir la importación en una base nueva. |
| Turso devuelve códigos de error distintos a los locales y los 409 pasan a ser 500 | `handleDbError` acepta todo código que empiece por `SQLITE_CONSTRAINT`. Se comprueba en el paso 5. |
| El binario nativo de libSQL no se incluye en la función de Vercel | Probar el preset `vercel` en el paso 6 y el despliegue en el paso 8. Si falla, usar `@libsql/client/web` para las URL remotas. |
| Los patrones de `git.deploymentEnabled` no bloquean alguna rama | Comprobarlo con un push a una rama de prueba. Las variables de Turso solo existen en Production. |
| El login falla en producción con `redirect_uri_mismatch` | Registrar la URL exacta en Google Cloud antes de probar. Si la URL detectada no coincide, definir `NUXT_OAUTH_GOOGLE_REDIRECT_URL`. |
| Turso cambia o elimina su plan gratuito | Exportar a SQLite con `scripts/copy-db.mjs`. |

## Lo que **no** incluye este spec

- Despliegues de vista previa.
- Dominio propio.
- Respaldo manual de Turso desde la app (#36). Mientras tanto, `scripts/copy-db.mjs` permite hacerlo desde la terminal.
- Transacciones para operaciones de varias llamadas.
- Migración al motor nuevo de Turso.
- Sistema de migraciones de esquema.

Cada uno de estos puntos, si se implementa, va en su propio spec.

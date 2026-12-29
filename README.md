# SplitUp

Aplicación web para administrar y dividir gastos familiares entre sus miembros.
Registra facturas por comercio, las reparte entre los participantes y lleva el
control de cuánto le corresponde a cada uno y si ya lo pagó.

## Pantallas

### Administrativas

- **Participantes**: permite agregar, modificar o eliminar a los participantes que serán enlazados a las facturas.
- **Comercios**: permite agregar, modificar o eliminar los comercios a los cuales pertenecen las facturas.

### Operativas

- **Facturas**: permite agregar, modificar o eliminar las facturas y enlazarlas a los participantes.
- **Facturas por Participante**: permite visualizar cada factura por participante, modificar el monto que le corresponde y su estado (pagado o no). También permite exportar como imagen la tarjeta del participante seleccionado.

## Tecnologías

- [Nuxt 4](https://nuxt.com) + Vue 3 + TypeScript
- Pinia (estado), Zod (validación)
- libSQL (`@libsql/client`): [Turso](https://turso.tech) en producción y un archivo SQLite en local
- [Vercel](https://vercel.com) (despliegue)
- Tailwind CSS v4 + shadcn-vue (reka-ui)

## Requisitos

- Node.js
- pnpm

## Configuración

1. Instalar dependencias:

   ```bash
   pnpm install
   ```

2. Crear la base de datos a partir del respaldo versionado:

   ```bash
   cp data/splitup.db.bk data/splitup.db
   ```

3. Crear un archivo `.env` en la raíz a partir de `.env.example` y completar sus variables:

   | Variable | Valor en local |
   | --- | --- |
   | `TURSO_DATABASE_URL` | `file:./data/splitup.db` |
   | `TURSO_AUTH_TOKEN` | vacía |
   | `NUXT_OAUTH_GOOGLE_CLIENT_ID` | id del cliente OAuth de Google |
   | `NUXT_OAUTH_GOOGLE_CLIENT_SECRET` | secreto del cliente OAuth de Google |
   | `NUXT_APP_SECRET` | texto aleatorio de al menos 32 caracteres |
   | `ADMIN_EMAILS` | correos con acceso completo, separados por comas |
   | `VIEWER_EMAILS` | correos de solo lectura, separados por comas |

4. Registrar `http://localhost:3000/auth/google` como URI de redirección en el cliente OAuth de Google.

## Desarrollo

Iniciar el servidor de desarrollo en `http://localhost:3000`:

```bash
pnpm dev
```

## Producción

```bash
pnpm build     # build de producción
pnpm preview   # previsualizar el build
```

`pnpm preview` requiere que `TURSO_DATABASE_URL` apunte a una base de Turso. Para usar un archivo local, usar `pnpm dev`.

La app se despliega en Vercel con cada cambio en `master`. Las demás ramas no se despliegan.
En Vercel se configuran las mismas variables, solo para el entorno Production, con la URL y el token de Turso
y un `NUXT_APP_SECRET` distinto del local. También hay que registrar
`https://<dominio>.vercel.app/auth/google` en el cliente OAuth de Google.

## Copiar la base de datos

`scripts/copy-db.mjs` copia una base completa entre un archivo SQLite y Turso, en ambos sentidos.
Sirve para cargar datos en Turso y para respaldarlos en un archivo local.

1. Crear un archivo de variables, por ejemplo `.env.respaldo` (Git ignora `.env.*`):

   ```env
   SOURCE_DATABASE_URL=libsql://<base>.turso.io
   SOURCE_AUTH_TOKEN=<token>
   TARGET_DATABASE_URL=file:./data/respaldo.db
   TARGET_AUTH_TOKEN=
   ```

2. Ejecutar el script:

   ```bash
   node --env-file=.env.respaldo scripts/copy-db.mjs
   ```

El destino debe estar vacío: el script se detiene si ya tiene tablas. Al final compara filas, sumas y contenido,
y termina con código 1 si algo no coincide.

## Otros comandos

```bash
pnpm reset     # borra node_modules, .nuxt, .output y .nitro, y reinstala
```

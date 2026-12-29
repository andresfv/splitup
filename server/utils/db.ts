import type { Client } from '@libsql/client';

let db: Client | null = null;

/** Devuelve el cliente único de la base de datos (archivo local o Turso). */
export async function getDb(): Promise<Client> {
    if (!db) {
        const { tursoDatabaseUrl, tursoAuthToken } = useRuntimeConfig();

        if (!tursoDatabaseUrl) {
            throw new Error('Falta la variable de entorno TURSO_DATABASE_URL');
        }

        // El cliente principal carga un binario nativo que Nitro no incluye en el build.
        // Solo hace falta para archivos locales; Turso funciona con el cliente web.
        const { createClient } = tursoDatabaseUrl.startsWith('file:')
            ? await import('@libsql/client')
            : await import('@libsql/client/web');

        db ??= createClient({
            url: tursoDatabaseUrl,
            authToken: tursoAuthToken || undefined
        });
    }

    return db;
}

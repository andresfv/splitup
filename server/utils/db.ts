import { createClient, type Client } from '@libsql/client';

let db: Client | null = null;

/** Devuelve el cliente único de la base de datos (archivo local o Turso). */
export function getDb(): Client {
    if (!db) {
        const { tursoDatabaseUrl, tursoAuthToken } = useRuntimeConfig();

        if (!tursoDatabaseUrl) {
            throw new Error('Falta la variable de entorno TURSO_DATABASE_URL');
        }

        db = createClient({
            url: tursoDatabaseUrl,
            authToken: tursoAuthToken || undefined
        });
    }

    return db;
}

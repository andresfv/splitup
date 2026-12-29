/**
 * Copia una base completa de SplitUp entre un archivo SQLite y Turso, en ambos sentidos.
 *
 * Uso: node --env-file=<archivo> scripts/copy-db.mjs
 *
 * Variables:
 * - SOURCE_DATABASE_URL y TARGET_DATABASE_URL: `file:./ruta.db` o `libsql://...`
 * - SOURCE_AUTH_TOKEN y TARGET_AUTH_TOKEN: solo para bases en Turso
 *
 * Solo lee del origen. Se detiene si el destino ya tiene tablas o si el origen es la base del piloto.
 * Al final compara ambas bases y termina con código 1 si algo no coincide.
 */
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';

// Orden que respeta las claves foráneas
const TABLES = ['place', 'member', 'bill', 'bill_member'];

/** Devuelve la ruta absoluta de una URL `file:`, o null si la base es remota. */
function getFilePath(url) {
    if (!/^file:/i.test(url)) return null;

    const filePath = decodeURIComponent(url.replace(/^file:(\/\/(localhost)?(?=\/))?/i, '').replace(/[?#].*$/, ''));

    // file:///C:/ruta queda como /C:/ruta
    return path.resolve(filePath.replace(/^\/(?=[a-z]:)/i, ''));
}

/** Evita usar como origen el archivo original del piloto: hay que trabajar sobre una copia. */
function assertNotPilot(filePath) {
    if (!process.env.LOCALAPPDATA) return;

    const pilotDir = path.join(process.env.LOCALAPPDATA, 'SplitUp');
    if (!existsSync(pilotDir)) return;

    const relative = path.relative(realpathSync.native(pilotDir), realpathSync.native(filePath));
    const isInside = !relative.startsWith('..') && !path.isAbsolute(relative);

    if (isInside) {
        throw new Error('El origen es la base original del piloto. Copia el archivo a otra carpeta y usa la copia.');
    }
}

function readConfig(prefix) {
    const url = process.env[`${prefix}_DATABASE_URL`];
    if (!url) throw new Error(`Falta la variable de entorno ${prefix}_DATABASE_URL`);

    return { url, authToken: process.env[`${prefix}_AUTH_TOKEN`] || undefined };
}

/** Con `bigint` se distinguen los enteros de los reales al copiar y al comparar. */
function connect(config) {
    return createClient({ ...config, intMode: 'bigint' });
}

/** Lee tablas, índices y triggers, sin los objetos internos de SQLite y libSQL. */
async function readSchema(db) {
    const { rows } = await db.execute('SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL');

    return rows.filter(({ name }) => !/^(sqlite|libsql)_/.test(name));
}

/** Lee las filas de todas las tablas en una sola transacción de lectura. */
async function readData(db) {
    const results = await db.batch(TABLES.map(table => `SELECT * FROM "${table}" ORDER BY id`), 'read');

    return Object.fromEntries(TABLES.map((table, i) => [table, {
        columns: results[i].columns,
        rows: results[i].rows.map(row => Array.from(row))
    }]));
}

function assertExpectedTables(schema) {
    const tables = schema.filter(({ type }) => type === 'table').map(({ name }) => name);
    const missing = TABLES.filter(table => !tables.includes(table));
    const unknown = tables.filter(table => !TABLES.includes(table));

    if (missing.length) throw new Error(`Al origen le faltan tablas: ${missing.join(', ')}`);
    if (unknown.length) throw new Error(`El origen tiene tablas que el script no copia: ${unknown.join(', ')}`);
}

/** Crea el esquema y copia las filas en una sola transacción: si algo falla, el destino queda vacío. */
async function copy(target, schema, data) {
    const definitions = type => schema.filter(object => object.type === type).map(({ sql }) => sql);

    const inserts = TABLES.flatMap((table) => {
        const { columns, rows } = data[table];
        const names = columns.map(column => `"${column}"`).join(', ');
        const placeholders = columns.map(() => '?').join(', ');

        return rows.map(args => ({ sql: `INSERT INTO "${table}" (${names}) VALUES (${placeholders})`, args }));
    });

    await target.batch([
        ...definitions('table'),
        ...definitions('index'),
        ...inserts,
        ...definitions('trigger')
    ], 'write');
}

/** Suma `amount` en total, o agrupado por el valor de otra columna. */
function sumAmounts({ columns, rows }, groupColumn) {
    const amount = columns.indexOf('amount');
    const group = columns.indexOf(groupColumn);
    const sums = {};

    for (const row of rows) {
        const key = groupColumn ? row[group] : 'total';
        sums[key] = (sums[key] ?? 0) + Number(row[amount]);
    }

    return Object.entries(sums).sort().map(([key, sum]) => `${key} ${sum}`).join(', ') || '0';
}

/** Representa las filas como texto, con el tipo de cada valor. */
function serializeRows({ columns, rows }) {
    return rows.map(row => JSON.stringify(row.map((value, i) => [columns[i], typeof value, String(value)])));
}

/** Compara filas, sumas y contenido. Devuelve true si todo coincide. */
function compare(source, target) {
    const checks = TABLES.map(table => [`Filas de ${table}`, source[table].rows.length, target[table].rows.length]);

    checks.push(
        ['Suma de bill por moneda', sumAmounts(source.bill, 'currency'), sumAmounts(target.bill, 'currency')],
        ['Suma de bill_member', sumAmounts(source.bill_member), sumAmounts(target.bill_member)]
    );

    let matches = true;

    for (const [label, expected, actual] of checks) {
        const ok = expected === actual;
        matches &&= ok;
        console.log(`${ok ? 'OK   ' : 'ERROR'} ${label}: ${ok ? expected : `origen ${expected}, destino ${actual}`}`);
    }

    for (const table of TABLES) {
        const expected = serializeRows(source[table]);
        const actual = serializeRows(target[table]);
        const total = Math.max(expected.length, actual.length);
        const different = Array.from({ length: total }, (_, i) => i).filter(i => expected[i] !== actual[i]).length;

        matches &&= different === 0;
        console.log(`${different ? 'ERROR' : 'OK   '} Contenido de ${table}: ${different ? `${different} filas distintas` : 'idéntico'}`);
    }

    return matches;
}

async function main() {
    const sourceConfig = readConfig('SOURCE');
    const targetConfig = readConfig('TARGET');
    const sourcePath = getFilePath(sourceConfig.url);

    if (sourcePath) {
        // El cliente crearía un archivo vacío si no existe
        if (!existsSync(sourcePath)) throw new Error(`No existe el archivo de origen: ${sourcePath}`);
        assertNotPilot(sourcePath);
    }

    const source = connect(sourceConfig);
    const target = connect(targetConfig);

    try {
        const targetTables = (await readSchema(target)).filter(({ type }) => type === 'table');
        if (targetTables.length) {
            throw new Error(`El destino ya tiene tablas: ${targetTables.map(({ name }) => name).join(', ')}`);
        }

        const schema = await readSchema(source);
        assertExpectedTables(schema);

        await copy(target, schema, await readData(source));

        if (!compare(await readData(source), await readData(target))) {
            throw new Error('La copia no coincide con el origen');
        }

        console.log('Copia completa: origen y destino coinciden.');
    } finally {
        source.close();
        target.close();
    }
}

main().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
});

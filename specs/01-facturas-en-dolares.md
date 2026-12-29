# SPEC 01 — Facturas en dólares

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-12-24
> **Issue:** #25
> **Objetivo:** Permitir registrar cada factura en colones (CRC) o dólares (USD) y totalizar cada moneda por separado.

## Por qué existe este spec

Hoy toda la app asume colones: el formato de moneda, el reparto en enteros, el redondeo a 0 decimales y la tolerancia de pago de 1 colón.
Agregar dólares toca esquema, API, store, utilidades y UI.
Por eso se define antes de escribir código.

## Alcance

**Incluye:**

- Columna `currency` en la tabla `bill`, con valor por defecto `'CRC'`.
- Script SQL manual para migrar bases existentes.
- Campo `currency` en los esquemas zod y en las rutas `server/api/bills/*`.
- Selector ₡/$ junto al monto en `BillsDialog`, por defecto CRC.
- Formato, decimales, reparto y tolerancia de pago según la moneda de la factura.
- Pie de la tarjeta de miembro con una fila por moneda presente en cada concepto (total, seleccionados, pagado, pendiente).
- Cambiar la moneda de una factura que ya tiene participantes, conservando los montos.
- La exportación PNG de la tarjeta de miembro refleja las dos monedas.

**Fuera de alcance (para futuros specs):**

- Conversión entre monedas o tipo de cambio.
- Filtro por moneda en `BillsFilterPanel` y `BillMembersFilterPanel`.
- Monedas distintas de CRC y USD.
- Migraciones automáticas al iniciar el servidor.

## Modelo de datos

### Base de datos

```sql
-- data/migrations/01-bill-currency.sql
ALTER TABLE bill ADD COLUMN currency TEXT NOT NULL DEFAULT 'CRC'
    CHECK (currency IN ('CRC', 'USD'));
```

- Solo `bill` lleva moneda. Cada `bill_member` hereda la moneda de su factura.
- Las facturas existentes quedan como `'CRC'` por el valor por defecto.

### Tipos (`app/types/index.d.ts`)

```ts
type Currency = 'CRC' | 'USD';

interface Bill {
    // ...campos actuales
    currency: Currency;
}

interface BillMemberDetailsDTO {
    // ...campos actuales
    currency: Currency; // tomada de la factura
}

interface BillDetailsDTO {
    // ...campos actuales
    currency: Currency;
}

/** Resumen por moneda. Solo contiene las monedas con ítems. */
type BillSummaryByCurrencyDTO = Partial<Record<Currency, BillSummaryDTO>>;
```

### Configuración por moneda

```ts
// Reemplaza PAYMENT_TOLERANCE en app/stores/split-up.ts
const CURRENCY_CONFIG: Record<Currency, { decimals: number; tolerance: number }> = {
    CRC: { decimals: 0, tolerance: 1 },
    USD: { decimals: 2, tolerance: 0.01 },
};
```

La constante vive en `app/utils/currencyConfig.ts` porque la usan el store, las utilidades y los componentes.

Convenciones:

- API y store usan `currency` en camelCase (en este caso igual al nombre de la columna).
- El orden de visualización de las monedas es CRC y luego USD.

## Plan de implementación

1. **Esquema.** Crear `data/migrations/01-bill-currency.sql` con el `ALTER TABLE`. Aplicarlo a `data/splitup.db.bk` y a la base de desarrollo. Verificar con `PRAGMA table_info(bill)`. No tocar la base piloto en este paso.
2. **API.** Agregar `currency: z.enum(['CRC','USD'])` en `server/schemas/bill.schema.ts`. Leer y escribir `currency` en `server/api/bills/index.get.ts`, `index.post.ts` y `[id].put.ts`. Prueba manual: `GET /api/bills` devuelve `currency: 'CRC'` en las facturas existentes.
3. **Tipos y configuración.** Agregar `Currency`, los campos `currency` y `BillSummaryByCurrencyDTO` en `app/types/index.d.ts`. Crear `app/utils/currencyConfig.ts` con `CURRENCY_CONFIG`.
4. **Utilidades.**
   - `myFormatCurrency(value, currency = 'CRC')` en `app/utils/formatCurrencyUtil.ts`. Para USD usa `currency: 'USD'` con locale `es-CR` y `currencyDisplay: 'narrowSymbol'`, para mostrar `$` en lugar de `USD`.
   - `splitAmount(amount, parts, decimals = 0)` en `app/utils/splitAmountUtil.ts`. Reparte en unidades mínimas (`10^decimals`) y asigna el residuo de a una unidad mínima a las primeras partes.
   - El valor por defecto conserva el comportamiento actual.
5. **Store: facturas.** `addBill` y `updateBill` envían `currency`. `getBillStatus` usa la tolerancia de la moneda de la factura. `splitBillAmountsEquallyBetweenMembers` pasa los decimales de la moneda a `splitAmount`. Los DTO de detalle incluyen `currency`.
6. **Store: resúmenes por moneda.** `getMemberBillSummary` devuelve `BillSummaryByCurrencyDTO`. El monto de ítems seleccionados también se agrupa por moneda.
7. **Cambio de moneda con participantes.** Al guardar una factura con otra moneda, los montos de `bill` y de sus `bill_member` se conservan. Si la moneda nueva es CRC, los montos se redondean a 0 decimales y cada `bill_member` modificado se actualiza.
8. **`BillsDialog`.** Agregar el toggle ₡/$ junto al `MoneyInput`, por defecto CRC. Pasar `currency` y `decimals` al `MoneyInput`. El redondeo de la línea 112 y el reparto inicial usan los decimales de la moneda. Al editar, se carga la moneda de la factura.
9. **Tarjeta de factura (`BillsCard`).** Formatear total, pagado y pendiente con la moneda de la factura.
10. **Tarjeta de miembro.**
    - `BillMemberCardRow` formatea cada ítem con su moneda.
    - `BillsMemberCard` redondea el borrador de edición con los decimales de la moneda del ítem (línea 113).
    - `BillMemberCardFooter` recibe los resúmenes por moneda y muestra una fila por moneda presente en cada concepto.
    - "Marcar todo como pagado" se habilita si alguna moneda tiene pendiente mayor a 0.

## Criterios de aceptación

- [x] `PRAGMA table_info(bill)` muestra la columna `currency` en `data/splitup.db.bk` con valor por defecto `'CRC'`.
- [x] Insertar en `bill` un `currency` distinto de `'CRC'` o `'USD'` falla por la restricción `CHECK`.
- [x] Después de migrar, todas las facturas existentes tienen `currency = 'CRC'` y sus montos no cambian.
- [x] `POST /api/bills` sin `currency` o con un valor inválido responde error de validación.
- [x] Crear una factura sin tocar el toggle la guarda en CRC.
- [x] Con $ seleccionado, el `MoneyInput` acepta 2 decimales y muestra el símbolo `$`.
- [x] Una factura de $10.00 entre 3 participantes se reparte en $3.34, $3.33 y $3.33.
- [x] Una factura de ₡10 000 entre 3 participantes sigue repartiéndose en ₡3 334, ₡3 333 y ₡3 333.
- [x] Una factura USD con diferencia de $0.01 entre monto y pagado se muestra como pagada.
- [x] Una factura USD con diferencia de $0.02 se muestra como pendiente.
- [x] Una factura CRC con diferencia de ₡1 se muestra como pagada (sin cambios respecto a hoy).
- [x] `BillsCard` de una factura USD muestra total, pagado y pendiente con `$`.
- [x] La tarjeta de un miembro con ítems en ambas monedas muestra dos filas (₡ y $) en total, pagado y pendiente.
- [x] La tarjeta de un miembro con ítems de una sola moneda muestra una sola fila por concepto.
- [x] Seleccionar ítems ₡ y $ muestra el monto seleccionado separado por moneda.
- [x] Cambiar una factura de CRC a USD conserva los montos de la factura y de sus participantes.
- [x] Cambiar una factura de USD a CRC redondea a entero los montos de la factura y de sus participantes.
- [x] El PNG exportado de una tarjeta con ambas monedas muestra las filas ₡ y $.
- [x] `pnpm build` termina sin errores.

## Decisiones

- **Sí:** cada moneda se totaliza por separado. Evita guardar y mantener tipos de cambio.
- **No:** tipo de cambio por factura con totales consolidados. Requiere otra columna, más UI y una fuente de tipo de cambio.
- **Sí:** columna `currency` solo en `bill`. La moneda de un ítem siempre es la de su factura.
- **No:** columna también en `bill_member`. Duplica datos y permite inconsistencias.
- **Sí:** dos filas por concepto en el pie de la tarjeta de miembro. Se ve todo sin clics y también sale completo en el PNG.
- **No:** tabs CRC/USD. Ocultan una moneda y el PNG exportaría solo el tab activo.
- **Sí:** se puede cambiar la moneda de una factura con participantes, conservando los montos. Permite corregir errores de captura.
- **No:** recalcular el reparto al cambiar de moneda. Perdería ajustes manuales de montos.
- **Sí:** CRC con 0 decimales y tolerancia ±1; USD con 2 decimales y tolerancia ±0.01.
- **No:** tolerancia de 1 dólar. Es demasiado alta para dar una factura por pagada.
- **Sí:** toggle ₡/$ junto al monto. Es compacto y deja claro a qué monto aplica.
- **No:** select de moneda separado. Ocupa otra fila del formulario para solo dos opciones.
- **Sí:** script SQL manual en `data/migrations/`. Es explícito y se aplica después de respaldar.
- **No:** migración automática en `getDb()`. Modificaría la base piloto sin un respaldo previo.
- **No:** filtro por moneda en este spec. Se puede agregar después sin cambiar el modelo.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La base piloto (`%LOCALAPPDATA%\SplitUp\splitup.db`) tiene datos reales | Respaldar el archivo antes de aplicar el script. Probar primero en una copia. No usar la base piloto en pruebas. |
| Errores de punto flotante al sumar montos USD | Repartir en unidades mínimas con `splitAmount`. Comparar estados con la tolerancia de la moneda. |
| Al pasar de USD a CRC, la suma redondeada de los participantes no coincide con el monto de la factura | La tolerancia de ±1 colón cubre diferencias de redondeo. Si no alcanza, el usuario ajusta montos en modo edición. |
| Algún llamado a `myFormatCurrency` o `splitAmount` queda sin moneda | Los parámetros tienen valor por defecto CRC. Revisar todos los usos con `grep` en el paso de UI. |

## Lo que **no** incluye este spec

- Conversión entre monedas o tipo de cambio.
- Filtro por moneda en los paneles de filtros.
- Monedas distintas de CRC y USD.
- Migraciones automáticas de esquema.

Cada uno de estos puntos, si se implementa, va en su propio spec.

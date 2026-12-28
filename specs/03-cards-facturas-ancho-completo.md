# SPEC 03 — Cards de facturas a ancho completo

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-26
> **Issue:** #34
> **Objetivo:** Rediseñar las cards de `/bills` para que ocupen todo el ancho disponible y se dividan en encabezado, cuerpo y pie.

## Alcance

**Incluye:**

- Una card por fila en `/bills` en todos los tamaños de pantalla, con márgenes.
- Skeleton de carga ajustado al nuevo tamaño.
- Card construida con `Card`, `CardHeader`, `CardContent` y `CardFooter` de `app/components/ui/card`.
- Encabezado con comercio y fecha a la izquierda, y estado y menú de acciones a la derecha.
- Componente nuevo `BillStatusLight` con la luz neón y el texto del estado.
- Cuerpo con total, pagado y pendiente en la moneda de la factura.
- "Sobrante" en positivo en lugar de "Pendiente" para facturas sobrepagadas.
- Pie con los participantes como etiquetas de solo lectura, o un mensaje si no hay.

**Fuera de alcance (para futuros specs):**

- Modo de visualización en tabla.
- Cambios en filtros, rango de fechas o lógica de cálculo.
- Cards de `/billMembers`.
- Estado de pago de cada participante en el pie de la card.

## Modelo de datos

Este spec no introduce estructuras de datos nuevas ni cambia la base de datos, la API o el store.
Reutiliza `Bill`, `BillSummaryDTO`, `BillStatus` y `Currency` de `app/types/index.d.ts`.

### Props de `BillStatusLight`

```ts
interface Props {
    status: BillStatus; // 'pending' | 'paid' | 'overpaid'
}
```

### Presentación por estado

| `BillStatus` | Luz | Texto | Tercera columna | Monto de la tercera columna |
| --- | --- | --- | --- | --- |
| `pending` | Roja | Pendiente | Pendiente | `pending` |
| `paid` | Verde | Pagada | Pendiente | `0` |
| `overpaid` | Amarilla | Sobrepagada | Sobrante | `Math.abs(pending)` |

Convenciones:

- `pending` viene de `getBillSumary` y el estado de `getBillStatus`, sin cambios en ninguno de los dos.
- La luz es fija, sin animación. El texto del estado usa el color normal de la app.
- La luz es decorativa y lleva `aria-hidden="true"`. El texto comunica el estado.
- Los montos se formatean con `myFormatCurrency(monto, bill.currency)`.

## Plan de implementación

1. **Luz de estado.** Crear `app/components/bills/billStatusLight/BillStatusLight.vue` con el punto de color, su resplandor y el texto según `status`. Usarlo en `BillsCard.vue` en lugar de los tres `span` de estado actuales. Prueba manual: `/bills` muestra la luz y el texto en cada factura.
2. **Estructura de la card.** En `app/components/bills/billsCard/BillsCard.vue`, reemplazar el `div` con `bg-secondary` por `Card` con sus tres secciones.
   - Encabezado: comercio con la fecha debajo, a la izquierda. `BillStatusLight` y `MyDropdownMenu`, a la derecha. El menú sigue condicionado a `isAdmin`.
   - El nombre del comercio salta de línea si no cabe. El estado y el menú no se encogen.
   - Los diálogos de editar y eliminar no cambian.
   - Prueba manual: editar y eliminar funcionan desde el menú.
3. **Cuerpo.** Mostrar total, pagado y pendiente. Por debajo de 640 px, una fila por concepto con la etiqueta a la izquierda y el monto a la derecha. Desde 640 px (`sm`), tres columnas. Calcular la etiqueta y el monto de la tercera columna según la tabla de presentación por estado. Prueba manual: una factura sobrepagada muestra "Sobrante" en positivo.
4. **Pie.** Reemplazar `MyTagsInput` por una etiqueta por participante, con salto de línea. Sin participantes, mostrar "No hay personas asignadas a la factura...". Prueba manual: ver una factura con participantes y otra sin ellos.
5. **Lista.** En `app/pages/bills.vue`, cambiar la cuadrícula de 1 a 3 columnas por una sola columna con margen. Quitar `col-span-4` del mensaje de lista vacía. Ajustar la altura de `Skeleton` a la de la card nueva en celular y en escritorio. Prueba manual: cada card ocupa todo el ancho a 375 px y a 1440 px.

## Criterios de aceptación

- [x] A 375 px y a 1440 px hay una sola card por fila, que ocupa el ancho disponible con márgenes a ambos lados.
- [x] El skeleton de carga muestra una sola columna del mismo ancho que las cards.
- [x] El encabezado muestra comercio y fecha a la izquierda, y el estado a la derecha.
- [x] Una factura pendiente muestra la luz roja y el texto "Pendiente".
- [x] Una factura pagada muestra la luz verde y el texto "Pagada".
- [x] Una factura sobrepagada muestra la luz amarilla y el texto "Sobrepagada".
- [x] La luz no tiene animación.
- [x] Desde 640 px, total, pagado y pendiente se ven en tres columnas.
- [x] Por debajo de 640 px, total, pagado y pendiente se ven en filas apiladas.
- [x] Una factura sobrepagada muestra "Sobrante" con monto positivo y no muestra "Pendiente" en el cuerpo.
- [x] Una factura CRC pagada con diferencia de ₡1 muestra "Pendiente" en cero.
- [x] Los montos de una factura USD se muestran con `$` y los de una CRC con `₡`.
- [x] El pie muestra una etiqueta por participante.
- [x] Una factura sin participantes muestra el mensaje en el pie.
- [x] A 375 px no hay scroll horizontal con un nombre de comercio de 40 caracteres y un monto de ₡1 250 000.
- [x] A 375 px ese nombre y ese monto se ven completos, sin cortes.
- [x] Un admin puede editar y eliminar una factura desde el menú del encabezado.
- [x] El rol `viewer` no ve el menú de acciones.
- [x] En modo claro y en modo oscuro se distinguen el borde de la card, los textos y el color de la luz.
- [x] Los filtros y el rango de fechas devuelven las mismas facturas que antes del cambio.
- [x] `pnpm build` termina sin errores.

## Decisiones

- **Sí:** una card por fila en todos los tamaños. Lo define el issue #34.
- **No:** modo de visualización en tabla. El issue #34 reemplaza esa propuesta.
- **Sí:** filas apiladas por debajo de 640 px. Tres columnas dejan unos 100 px por monto a 375 px. Esto precisa el issue, que pide tres columnas sin distinguir tamaños.
- **No:** tres columnas en celular con letra más pequeña. Los montos grandes quedarían justos o partidos.
- **Sí:** luz fija con texto neutro. El texto amarillo sobre fondo claro se lee mal.
- **No:** luz pulsante en facturas pendientes. Con muchas facturas en la lista distrae.
- **Sí:** una factura pagada muestra "Pendiente" en cero. Evita ver "Pendiente -₡1" junto a "Pagada" por la tolerancia del SPEC 01.
- **No:** cambiar `getBillSumary` para ocultar la diferencia. La lógica de cálculo está fuera de alcance; el ajuste es solo visual.
- **Sí:** etiquetas de solo lectura en el pie. `MyTagsInput` es un campo de formulario deshabilitado.
- **No:** estado de pago en cada etiqueta. El issue no lo pide.
- **Sí:** estado a la derecha del encabezado, junto al menú. Permite recorrer los estados de la lista en una misma columna.
- **Sí:** `Card` de shadcn. Ya existe en el proyecto y sus secciones coinciden con las del diseño.
- **No:** conservar el `div` con `bg-secondary` y `shadow-xl`. Obliga a separar las secciones a mano.
- **Sí:** `BillStatusLight` como componente propio. Deja `BillsCard` más corta y permite reutilizar la luz.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un nombre de comercio largo y sin espacios empuja el estado fuera de la card a 375 px | El bloque del nombre usa `min-w-0` y permite cortar palabras. El estado y el menú no se encogen. |
| Las cards de `/bills` y `/billMembers` quedan con estilos distintos | Aceptado en este spec. Las cards de `/billMembers` se rediseñan en otro spec si hace falta. |

## Lo que **no** incluye este spec

- Modo de visualización en tabla.
- Cambios en filtros, rango de fechas o lógica de cálculo.
- Cards de `/billMembers`.
- Estado de pago de cada participante en la card.

Cada uno de estos puntos, si se implementa, va en su propio spec.

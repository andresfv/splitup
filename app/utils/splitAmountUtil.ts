/**
 * Reparte un monto en partes cuya suma es exactamente el monto (redondeado a `decimals` decimales).
 * Trabaja en unidades mínimas (10^decimals) y asigna el residuo de a una unidad mínima a las primeras partes.
 * Ej.: 10000 entre 3 → [3334, 3333, 3333]; 10.00 entre 3 con 2 decimales → [3.34, 3.33, 3.33].
 * @param amount Monto total a repartir.
 * @param parts Cantidad de partes.
 * @param decimals Decimales de la moneda. Por defecto 0 (colones).
 * @returns Arreglo con el monto de cada parte. Vacío si `parts` no es mayor a 0.
 */
export const splitAmount = (amount: number, parts: number, decimals = 0): number[] => {
    if (parts <= 0) return [];

    const factor = 10 ** decimals;
    const total = Math.round(amount * factor);
    const base = Math.floor(total / parts);
    const remainder = total - base * parts;

    return Array.from({ length: parts }, (_, i) => (base + (i < remainder ? 1 : 0)) / factor);
};

/**
 * Reparte un monto en partes enteras cuya suma es exactamente el monto (redondeado a entero).
 * El residuo se asigna de a 1 colón a las primeras partes. Ej.: 10000 entre 3 → [3334, 3333, 3333].
 * @param amount Monto total a repartir.
 * @param parts Cantidad de partes.
 * @returns Arreglo con el monto de cada parte. Vacío si `parts` no es mayor a 0.
 */
export const splitAmount = (amount: number, parts: number): number[] => {
    if (parts <= 0) return [];

    const total = Math.round(amount);
    const base = Math.floor(total / parts);
    const remainder = total - base * parts;

    return Array.from({ length: parts }, (_, i) => base + (i < remainder ? 1 : 0));
};

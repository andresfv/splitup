interface ExportOptions {
    decimals?: number;
}

/**
 * Redondea un número a `decimals` decimales desplazando el exponente, para evitar errores de punto flotante
 * (ej. 1.005 → 1.01). Soporta números en notación exponencial (ej. -5.55e-17 → 0) y normaliza -0 a 0.
 */
export const roundNumber = (num: number, options: ExportOptions = {}): number => {
    const { decimals = 2 } = options;

    const shift = (value: number, exponent: number) => {
        const [mantissa, currentExponent = '0'] = String(value).split('e');
        return Number(`${mantissa}e${Number(currentExponent) + exponent}`);
    };

    // + 0 convierte -0 en 0 para que no se muestre como "-₡0,00"
    return shift(Math.round(shift(num, decimals)), -decimals) + 0;

};

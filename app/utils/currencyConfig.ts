/**
 * Configuración por moneda.
 * - decimals: decimales con los que se capturan, redondean y reparten los montos.
 * - tolerance: diferencia máxima entre monto y pagado para considerar una factura pagada.
 * El orden de las claves define el orden de visualización de las monedas (CRC y luego USD).
 */
export const CURRENCY_CONFIG: Record<Currency, { decimals: number; tolerance: number }> = {
    CRC: { decimals: 0, tolerance: 1 },
    USD: { decimals: 2, tolerance: 0.01 },
};

/**
 * Formatea un monto en la moneda indicada con locale es-CR.
 * Usa el símbolo corto (₡ o $): con es-CR, USD se mostraría como "USD" sin `narrowSymbol`.
 * @param value Monto a formatear.
 * @param currency Moneda del monto. Por defecto CRC.
 */
export const myFormatCurrency = (value: number, currency: Currency = 'CRC') => {
  return new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol'
  }).format(value)
}

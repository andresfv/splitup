import { billSchema } from '~~/server/schemas/bill.schema';
import { getDb } from '../../utils/db';

/**
 * Crea una nueva factura en la base de datos.
 */
export default defineEventHandler(async (event) => {
  const body = await validateBody(event, billSchema);

  try {
    const db = await getDb();

    const result = await db.run(
      'INSERT INTO bill (place, amount, currency, is_paid, date) VALUES (?, ?, ?, ?, ?)',
      [body.placeId, body.amount, body.currency, body.isPaid ? 1 : 0, body.date]
    )

    return {
      id: result.lastID,
      place: body.placeId,
      amount: body.amount,
      currency: body.currency,
      isPaid: body.isPaid,
      date: body.date
    }
  } catch (error) {
    handleDbError(error, 'Error al crear la factura', {
      foreignKey: 'El comercio no existe'
    });
  }
});

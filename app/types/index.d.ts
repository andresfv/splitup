/**
 * Definiciones de tipos TypeScript para la aplicación.
 * Estas definiciones son globales y pueden ser utilizadas en cualquier parte de la aplicación.
 * 
 */
export { };
declare global {

    /**
     * Representa un miembro que participa en las compras compartidas.
     */
    interface Member {
        id: number;
        name: string;
        active: boolean;
    }

    /**
     * Representa un lugar donde se realizan las compras.
     */
    interface Place {
        id: number;
        name: string;
    }

    /**
     * Moneda de una factura: colones (CRC) o dólares (USD).
     */
    type Currency = 'CRC' | 'USD';

    /**
     * Representa una compra realizada en un lugar específico durante una semana determinada.
     */
    interface Bill {
        id: number;
        placeId: number;
        amount: number;
        currency: Currency;
        date: Date;
    }

    /**
     * Representa la relación entre una compra y un miembro, incluyendo la cantidad que le corresponde pagar al miembro.
     */
    interface BillMember {
        id: number;
        billId: number;
        memberId: number;
        amount: number;
        isPaid: boolean;
    }

    /**
     * Representa un ítem de factura que se muestra en la UI, 
     * incluyendo el nombre del lugar, la fecha, el monto y si está pagado o no.
     */
    interface BillMemberDetailsDTO {
        id: number;
        placeId: number;
        placeName: string;
        date: Date;
        amount: number;
        currency: Currency; // tomada de la factura
        isPaid: boolean;
        isSelected: boolean;
    }

    /**
     * Valores editables de un ítem de factura mientras la tabla está en modo edición.
     * No BD, solo para la UI.
     */
    interface BillItemDraftDTO {
        amount: number;
        isPaid: boolean;
    }

    interface BillDetailsDTO {
        id: number;
        placeName: string;
        date: Date;
        totalAmount: number;
        paidAmount: number;
        pendingAmount: number;
        currency: Currency;
    }

    /**
     * Representa un resumen de las facturas por persona, incluyendo 
     * el total, lo pagado, lo pendiente y la cantidad de facturas.
     * No BD, solo para mostrar en la UI.
     */
    interface BillSummaryDTO {
        total: number;
        paid: number;
        pending: number;
        count: number;
    }

    /**
     * Resumen por moneda. Solo contiene las monedas con ítems.
     * No BD, solo para mostrar en la UI.
     */
    type BillSummaryByCurrencyDTO = Partial<Record<Currency, BillSummaryDTO>>;

    /**
     * Estado de pago por el cual se pueden filtrar las facturas.
     */
    type BillPaymentStatus = 'all' | 'pending' | 'paid';

    /**
     * Estado de pago de una factura, considerando la tolerancia de pago.
     */
    type BillStatus = 'pending' | 'paid' | 'overpaid';

    /**
     * Dirección de ordenamiento de las facturas por nombre de comercio.
     */
    type BillSortDirection = 'none' | 'asc' | 'desc';

    /**
     * Filtros aplicados a la lista de facturas.
     * memberId: null = todos los participantes, 'none' = facturas sin participantes.
     * currency: null = todas las monedas.
     * No BD, solo para la UI.
     */
    interface BillsFilterDTO {
        status: BillPaymentStatus;
        currency: Currency | null;
        placeId: number | null;
        memberId: number | 'none' | null;
        sortByPlace: BillSortDirection;
    }

    /**
     * Ordenamiento de los items de facturas por participante, por comercio o por fecha.
     */
    type BillMemberSortOption = 'none' | 'place-asc' | 'place-desc' | 'date-asc' | 'date-desc';

    /**
     * Filtros aplicados a la lista de facturas por participante.
     * memberId: null = todos los participantes.
     * currency: null = todas las monedas.
     * No BD, solo para la UI.
     */
    interface BillMembersFilterDTO {
        status: BillPaymentStatus;
        currency: Currency | null;
        placeId: number | null;
        memberId: number | null;
        sortBy: BillMemberSortOption;
    }
}
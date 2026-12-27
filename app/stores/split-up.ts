import { toast } from 'vue-sonner';

//TODO: Mejorar validaciones del lado del servidor, de forma que devuelva errores más especificos con status 400

export const useSplitUpStore = defineStore('split-up', () => {

    // En SSR reenvía la cookie de sesión de la request a la API; en el cliente equivale a $fetch.
    const apiFetch = useRequestFetch();

    // ***BILLS FILTER DATES***
    const fromDate = ref<Date | null>(normalizeDate(getFirstDayOfCurrentMonth()));
    const toDate = ref<Date | null>(normalizeDate(getLastDayOfCurrentMonth()));

    // ***BILLS FILTER***
    const DEFAULT_BILLS_FILTER: BillsFilterDTO = {
        status: 'all',
        currency: null,
        placeId: null,
        memberId: null,
        sortByPlace: 'none',
    };

    //Filtros aplicados en la pantalla de facturas, se mantienen al navegar entre pantallas
    const billsFilter = ref<BillsFilterDTO>({ ...DEFAULT_BILLS_FILTER });

    const applyBillsFilter = (filter: BillsFilterDTO) => {
        billsFilter.value = { ...filter };
    };

    const resetBillsFilter = () => {
        billsFilter.value = { ...DEFAULT_BILLS_FILTER };
    };

    // ***BILL MEMBERS FILTER***
    const DEFAULT_BILL_MEMBERS_FILTER: BillMembersFilterDTO = {
        status: 'all',
        currency: null,
        placeId: null,
        memberId: null,
        sortBy: 'none',
    };

    //Filtros aplicados en la pantalla de facturas por participante, se mantienen al navegar entre pantallas
    const billMembersFilter = ref<BillMembersFilterDTO>({ ...DEFAULT_BILL_MEMBERS_FILTER });

    //Al cambiar los filtros se deseleccionan los items para no sumar items ocultos
    const applyBillMembersFilter = (filter: BillMembersFilterDTO) => {
        billMembersFilter.value = { ...filter };
        clearBillMembersSelected();
    };

    const resetBillMembersFilter = () => {
        billMembersFilter.value = { ...DEFAULT_BILL_MEMBERS_FILTER };
        clearBillMembersSelected();
    };

    // ***MEMBERS***
    const members = ref<Member[]>([]);

    const getMembers = async () => {
        members.value = await apiFetch<Member[]>('/api/members');
    };

    const addMember = async (member?: Member) => {
        try {
            // Validar nombre
            const memberName = member?.name?.trim() || 'Nuevo Participante';
            if (memberName.length < 1) {
                toast.error('El nombre del miembro es requerido');
                return;
            }
            if (memberName.length > 50) {
                toast.error('El nombre no puede exceder 50 caracteres');
                return;
            }

            // Validar nombres duplicados
            const existingMember = members.value.find(m =>
                m?.name?.toLowerCase() === memberName.toLowerCase()
            );

            if (existingMember) {
                toast.error('Ya existe un miembro con ese nombre');
                return;
            }

            const newMember: Member = await apiFetch<Member>('/api/members', {
                method: 'POST',
                body: { name: memberName.trim(), active: member?.active ?? false }
            })

            members.value.push(newMember);
            toast.success('Miembro agregado correctamente');

        } catch (e) {
            console.error("Error al guardar miembro", e);
            toast.error('Error al agregar miembro');
        };
    };

    const updateMember = async (member: Member) => {
        try {
            // Validar que el miembro existe
            if (!member.id) {
                toast.error('ID del miembro es requerido');
                return;
            }

            // Validar nombre
            if (!member.name?.trim()) {
                toast.error('El nombre del miembro es requerido');
                return;
            }

            if (member.name.length > 50) {
                toast.error('El nombre no puede exceder 50 caracteres');
                return;
            }

            // Validar que el miembro existe en la lista local
            const existingMember = members.value.find(m => m.id === member.id);
            if (!existingMember) {
                toast.error('El miembro no existe');
                return;
            }

            await apiFetch(`/api/members/${member.id}`, {
                method: 'PUT',
                body: {
                    name: member.name.trim(),
                    active: member.active,
                }
            });

            const index = members.value.findIndex(m => m.id === member.id);

            if (index !== -1) {
                // members.value[index] = member;
                members.value = members.value.map(m =>
                    m.id === member.id ? member : m
                );
            }

            toast.success('Miembro actualizado correctamente');

        } catch (e) {
            console.error("Error al actualizar miembro", e);
            toast.error('Error al actualizar miembro');
        }
    };

    const deleteMember = async (member: Member) => {
        try {

            // Validar que el miembro existe
            if (!members.value.find(m => m.id === member.id)) {
                toast.error('El miembro no existe');
                return;
            }

            await apiFetch<string>(`/api/members/${member.id}`, {
                method: 'DELETE',
            });

            members.value = members.value.filter(m => m.id !== member.id);

            toast.success('Miembro eliminado correctamente');
        } catch (e) {
            handleFetchError(e);
        };
    };


    // ***PLACES***
    const places = ref<Place[]>([]);

    const getPlaces = async () => {
        places.value = await apiFetch<Place[]>('/api/places');
    };

    const addPlace = async (place?: Place) => {
        try {

            // Validar nombre
            const placeName = place?.name?.trim() || 'Nuevo comercio';
            if (placeName.length < 1) {
                toast.error('El nombre del comercio es requerido');
                return;
            }
            if (placeName.length > 50) {
                toast.error('El nombre no puede exceder 50 caracteres');
                return;
            }

            // Validar nombres duplicados
            const existingPlace = places.value.find(p =>
                p?.name?.toLowerCase() === placeName?.toLowerCase()
            );

            if (existingPlace) {
                toast.error('Ya existe un comercio con ese nombre');
                return;
            }

            const newPlace: Place = await apiFetch<Place>('/api/places', {
                method: 'POST',
                body: { name: placeName.trim() }
            })

            places.value.push(newPlace);
            toast.success('Comercio agregado correctamente');

            return newPlace;

        } catch (e) {
            console.error("Error al guardar comercio", e);
            handleFetchError(e);
        };
    };

    const updatePlace = async (place: Place) => {
        try {
            // Validar que el comercio existe
            if (!place.id) {
                toast.error('ID del comercio es requerido');
                return;
            }

            // Validar nombre
            if (!place.name?.trim()) {
                toast.error('El nombre del comercio es requerido');
                return;
            }

            if (place.name.length > 50) {
                toast.error('El nombre no puede exceder 50 caracteres');
                return;
            }

            // Validar que el comercio existe en la lista local
            const existingPlace = places.value.find(p => p.id === place.id);
            if (!existingPlace) {
                toast.error('El comercio no existe');
                return;
            }

            const updatedPlace = await apiFetch<Place>(`/api/places/${place.id}`, {
                method: 'PUT',
                body: {
                    name: place.name.trim(),
                }
            });

            const index = places.value.findIndex(p => p.id === place.id)

            if (index !== -1) {
                // places.value[index] = updatedPlace;
                places.value = places.value.map(p =>
                    p.id === updatedPlace.id ? updatedPlace : p
                );
            }

            toast.success('Comercio actualizado correctamente');
        } catch (e) {
            handleFetchError(e);
        }
    };

    const deletePlace = async (place: Place) => {
        try {

            // Validar que el comercio existe
            if (!places.value.find(p => p.id === place.id)) {
                toast.error('El comercio no existe');
                return;
            }

            await apiFetch<string>(`/api/places/${place.id}`, {
                method: 'DELETE',
            });

            places.value = places.value.filter(p => p.id !== place.id);
            toast.success('Comercio eliminado correctamente');
        } catch (e) {
            handleFetchError(e);
        };
    };

    // ***BILLS***
    const bills = ref<Bill[]>([]);

    const getBills = async () => {
        bills.value = await apiFetch<Bill[]>('/api/bills');

    };

    const addBill = async (bill: Bill) => {
        try {
            if (!bill == null) return;
            const newBill: Bill = await apiFetch<Bill>('/api/bills', {
                method: 'POST',
                body: {
                    placeId: bill.placeId,
                    date: bill.date,
                    amount: bill.amount,
                    currency: bill.currency,
                }
            })

            bills.value.push(newBill);
            toast.success('Factura agregada correctamente');

            return newBill;

        } catch (e) {
            console.error("Error al guardar factura", e);
            handleFetchError(e);
        };
    };

    /**
     * Actualiza una factura. Si cambia la moneda, se conservan los montos de la factura y de sus participantes,
     * redondeados a los decimales de la moneda nueva (p. ej. al pasar de USD a CRC quedan en enteros).
     * No se recalcula el reparto, para no perder ajustes manuales de montos.
     * @param bill La factura con los valores nuevos.
     */
    const updateBill = async (bill: Bill) => {
        try {
            // Validar que la factura existe
            if (!bill.id) {
                toast.error('ID de la factura es requerido');
                return;
            }

            const previousCurrency = bills.value.find(b => b.id === bill.id)?.currency;
            const currencyChanged = previousCurrency !== undefined && previousCurrency !== bill.currency;
            const { decimals } = CURRENCY_CONFIG[bill.currency];

            // Al cambiar de moneda el monto se redondea antes de validarlo, por si queda en 0
            if (currencyChanged) {
                bill = { ...bill, amount: roundNumber(bill.amount, { decimals }) };
            }

            // Validar monto
            if (!bill.amount) {
                toast.error('El monto de la factura es requerido');
                return;
            }

            const updatedBill = await apiFetch<Bill>(`/api/bills/${bill.id}`, {
                method: 'PUT',
                body: {
                    placeId: bill.placeId,
                    date: new Date (bill.date),
                    amount: bill.amount,
                    currency: bill.currency,
                }
            });

            const index = bills.value.findIndex(p => p.id === bill.id)

            if (index !== -1) {
                bills.value = bills.value.map(b =>
                    b.id === updatedBill.id ? updatedBill : b
                );
            }

            // Al cambiar de moneda solo se actualizan los participantes cuyo monto cambia al redondear
            if (currencyChanged) {
                const roundedBillMembers = getBillMembersByBillId(bill.id)
                    .filter(bm => roundNumber(bm.amount, { decimals }) !== bm.amount)
                    .map(bm => ({ ...bm, amount: roundNumber(bm.amount, { decimals }) }));

                await Promise.all(roundedBillMembers.map(bm => updateBillMember(bm)));
            }

            toast.success('Factura actualizada correctamente');
        } catch (e) {
            handleFetchError(e);
        }
    };

    const deleteBill = async (bill: Bill) => {
        try {

            // Validar que la factura existe
            if (!bills.value.find(p => p.id === bill.id)) {
                toast.error('La factura no existe');
                return;
            }

            //Busca miembros asociados a la factura y los elimina de ella antes de eliminarla
            const billMembersToDelete = getBillMembersByBillId(bill.id);
            for (const bm of billMembersToDelete) {
                await deleteBillMember(bm);
            }

            await apiFetch<string>(`/api/bills/${bill.id}`, {
                method: 'DELETE',
            });

            bills.value = bills.value.filter(p => p.id !== bill.id);
            toast.success('Factura eliminada correctamente');
        } catch (e) {
            handleFetchError(e);
        };
    };

    const getBillsBetweenDates = (fromDate: Date | null, toDate: Date | null) => {

        if(!fromDate || !toDate){
            return [];
        }

        // Normalizar fechas para comparar solo día/mes/año (sin hora)
        const fromDateNormalized = normalizeDate(fromDate);
        const toDateNormalized = normalizeDate(toDate);
        const filteredBills: Bill[] = [];

        for(const bill of bills.value){
            const billDateNormalized = normalizeDate(bill.date);

            // Si la fecha de la factura está fuera del rango, saltar a la siguiente iteración
            if(billDateNormalized < fromDateNormalized || billDateNormalized > toDateNormalized){
                continue;
            }

            filteredBills.push(bill);
        }

        filteredBills.sort((a, b) => normalizeDate(b.date).getTime() - normalizeDate(a.date).getTime());

        return filteredBills
    }

    /**
     * Obtiene las facturas dentro de un rango de fechas aplicando los filtros y el ordenamiento de billsFilter.
     * @param fromDate Fecha de inicio del rango.
     * @param toDate Fecha de fin del rango.
     * @returns Lista de facturas filtradas y ordenadas.
     */
    const getFilteredBills = (fromDate: Date | null, toDate: Date | null) => {
        const { status, currency, placeId, memberId, sortByPlace } = billsFilter.value;

        //IDs de facturas que tienen al menos un participante y las del participante seleccionado
        const billIdsWithMembers = new Set(billMembers.value.map(bm => bm.billId));
        const billIdsByMember = new Set(
            billMembers.value.filter(bm => bm.memberId === memberId).map(bm => bm.billId)
        );

        const filteredBills = getBillsBetweenDates(fromDate, toDate).filter(bill => {
            if (status === 'paid' && !isBillPaid(bill.id)) return false;
            if (status === 'pending' && isBillPaid(bill.id)) return false;

            if (currency !== null && bill.currency !== currency) return false;

            if (placeId !== null && bill.placeId !== placeId) return false;

            if (memberId === 'none' && billIdsWithMembers.has(bill.id)) return false;
            if (typeof memberId === 'number' && !billIdsByMember.has(bill.id)) return false;

            return true;
        });

        if (sortByPlace === 'none') {
            return filteredBills;
        }

        const placesMap = new Map(places.value.map(p => [p.id, p.name]));
        const direction = sortByPlace === 'asc' ? 1 : -1;

        //Ordena por nombre de comercio, en caso de empate se mantiene el orden por fecha
        return filteredBills.sort((a, b) => {
            const placeA = placesMap.get(a.placeId) ?? '';
            const placeB = placesMap.get(b.placeId) ?? '';
            return direction * placeA.localeCompare(placeB, 'es', { sensitivity: 'base' });
        });
    }

    /**
     * Obtiene un resumen de una factura específica, incluyendo el total, lo pagado, lo pendiente, la cantidad de miembros asociados y el total de los seleccionados.
     * @param billId El ID de la factura para la cual se desea obtener el resumen.
     * @returns Un objeto BillSummaryDTO con los detalles del resumen de la factura. Si la factura no existe, devuelve un resumen con valores en cero.
     */
    const getBillSumary = (billId: number): BillSummaryDTO => {
        const bill = bills.value.find(b => b.id === billId);
        if (!bill) {
            return {
                    total: 0,
                    paid: 0,
                    pending: 0,
                    count: 0
            }
        }

        const billMembersByBill = getBillMembersByBillId(billId);
        let paidAmount = 0;

        for (const bm of billMembersByBill) {
            if (bm.isPaid) {
                paidAmount += bm.amount;
            }
        }

        const billAmount = bill.amount ?? 0;
        const pendingAmount = billAmount - paidAmount;

        //Se redondea a los decimales de la moneda para evitar errores de punto flotante en USD (ej. mostrar -$0,00)
        const { decimals } = CURRENCY_CONFIG[bill.currency];

        return {
            total: billAmount,
            paid: roundNumber(paidAmount, { decimals }),
            pending: roundNumber(pendingAmount, { decimals }),
            count: billMembersByBill.length
        };
    }

    // ***BILL_MEMBERS***
    const billMembers = ref<BillMember[]>([]);

    //Se guardan solo los IDs para que los montos se tomen siempre de billMembers (incluso tras editar)
    const billMembersSelectedIds = ref<number[]>([]);

    const billMembersSelected = computed<BillMember[]>(() =>
        billMembers.value.filter(bm => billMembersSelectedIds.value.includes(bm.id))
    );

    const getBillMembers = async () => {
        billMembers.value = await apiFetch<BillMember[]>('/api/bills-members');
    };

    const getBillMembersByBillId = (billId: number) => {
        return billMembers.value.filter(bm => bm.billId === billId);
    }

    const addBillMember = async (billMember: BillMember) => {
        try {
            if (!billMember == null) return;
            const newBillMember: BillMember = await apiFetch<BillMember>('/api/bills-members', {
                method: 'POST',
                body: {
                    billId: billMember.billId,
                    memberId: billMember.memberId,
                    amount: billMember.amount,
                    isPaid: billMember.isPaid ?? false,
                }
            })

            billMembers.value.push(newBillMember);

            return newBillMember;

        } catch (e) {
            console.error("Error al guardar factura persona", e);
            handleFetchError(e);
        };
    };

    const updateBillMember = async (billMember: BillMember): Promise<boolean> => {
        try {
            const updatedBill = await apiFetch<BillMember>(`/api/bills-members/${billMember.id}`, {
                method: 'PUT',
                body: {
                    billId: billMember.billId,
                    memberId: billMember.memberId,
                    amount: billMember.amount,
                    isPaid: billMember.isPaid ?? false,
                }
            });

            const index = billMembers.value.findIndex(p => p.id === billMember.id)

            if (index !== -1) {
                // billMembers.value[index] = updatedBill;
                billMembers.value = billMembers.value.map(b =>
                    b.id === updatedBill.id ? updatedBill : b
                );
            }
            return true;
        } catch (e) {
            handleFetchError(e);
            return false;
        }
    };

    const deleteBillMember = async (billMember: BillMember) => {
        try {
            await apiFetch<string>(`/api/bills-members/${billMember.id}`, {
                method: 'DELETE',
            });

            billMembers.value = billMembers.value.filter(p => p.id !== billMember.id);
        } catch (e) {
            handleFetchError(e);
        };
    };

    /**
     * Obtiene el estado de pago de una factura. Una diferencia de hasta la tolerancia de su moneda
     * (CURRENCY_CONFIG: ₡1 o $0.01, por redondeo al repartir montos) se considera pagada.
     * @param billId El ID de la factura.
     * @returns 'pending' si falta más de la tolerancia, 'overpaid' si sobra más de la tolerancia, si no 'paid'.
     */
    const getBillStatus = (billId: number): BillStatus => {
        const currency = bills.value.find(b => b.id === billId)?.currency ?? 'CRC';
        const { decimals, tolerance } = CURRENCY_CONFIG[currency];

        //Se redondea a los decimales de la moneda para evitar errores de punto flotante (ej. 3.34 - 3.33 = 0.010000000000000231)
        const pending = roundNumber(getBillSumary(billId).pending, { decimals });

        if (pending > tolerance) return 'pending';
        if (pending < -tolerance) return 'overpaid';
        return 'paid';
    }

    //Las facturas sobrepagadas también se consideran pagadas
    const isBillPaid = (billId: number) => getBillStatus(billId) !== 'pending';

    /**
     * Inicializa los datos necesarios para la aplicación, como miembros, comercios, facturas y relaciones factura-miembro. 
     * Si alguna de las listas ya contiene datos, se omite la llamada a la API correspondiente para evitar cargas innecesarias.
     */
    const initData = async () => {
        await Promise.all([
            places.value.length === 0 ? getPlaces() : null,
            members.value.length === 0 ? getMembers() : null,
            bills.value.length === 0 ? getBills() : null,
            billMembers.value.length === 0 ? getBillMembers() : null
        ]);
    };

    /**
     * Actualiza los detalles de una relación factura-miembro específica, como el estado de pago y el monto correspondiente.
     * @param billMemberId El ID de la relación factura-miembro que se desea actualizar.
     */
    function updateBillItem(billItem: BillMemberDetailsDTO) {

        const billMember: BillMember|undefined = billMembers.value.find(
            b => b.id === billItem.id
        );

        if (!billMember) return;

        billMember.isPaid = billItem.isPaid;
        billMember.amount = billItem.amount;

        updateBillMember(billMember);
    }

    /**
     * Actualiza en bloque el monto y el estado de pago de varias facturas de un miembro.
     * Muestra un mensaje de éxito solo si todas las actualizaciones fueron correctas.
     * @param billItems Lista de facturas con los valores editados.
     */
    async function updateBillItems(billItems: BillMemberDetailsDTO[]) {
        if (!billItems.length) return;

        const results = await Promise.all(
            billItems.map(billItem => {
                const billMember = billMembers.value.find(b => b.id === billItem.id);
                if (!billMember) return Promise.resolve(false);

                return updateBillMember({
                    ...billMember,
                    amount: billItem.amount,
                    isPaid: billItem.isPaid,
                });
            })
        );

        if (results.every(Boolean)) {
            toast.success('Facturas actualizadas correctamente');
        }
    }

    /**
     * Permite marcar como pagadas todas las facturas asociadas a un miembro específico.
     * @param memberId El ID del miembro para el cual se desean marcar todas las facturas como pagadas.
     */
    function payAllBillMemberItems(memberBillItems: BillMemberDetailsDTO[]) {
        for (const billItem of memberBillItems) {
            billItem.isPaid = true;
            updateBillItem(billItem);
        }
    }

    // ***BillItem***

    /**
     * Obtiene una lista de facturas asociadas a un miembro específico dentro de un rango de fechas determinado.
     * @param memberId El ID del miembro para el cual se desean obtener las facturas.
     * @param fromDate Fecha de inicio del rango.
     * @param toDate Fecha de fin del rango.
     * @returns Lista de facturas asociadas al miembro dentro del rango de fechas. Si no hay facturas, devuelve una lista vacía.
     */
    function getMemberBillItemsBetweenDates(memberId: number, fromDate: Date, toDate: Date) : BillMemberDetailsDTO[] {
    
        const billMembersFiltered = billMembers.value.filter(
            bm => bm.memberId === memberId
        );
        
        const billItems: BillMemberDetailsDTO[] = [];

        const billsMap = new Map(
            bills.value.map(b => [b.id, b])
        );

        const placesMap = new Map(
            places.value.map(p => [p.id, p])
        );

        // Normalizar fechas para comparar solo día/mes/año (sin hora)
        const fromDateNormalized = normalizeDate(fromDate);
        const toDateNormalized = normalizeDate(toDate);
        
        for (const billMember of billMembersFiltered) {
            
            const bill = billsMap.get(billMember.billId);
            
            if (bill == null) {
                console.warn("Factura no encontrada para el miembro:", memberId, "Factura ID:", billMember.billId);
                continue;
            }
            
            // Normalizar la fecha de la factura para comparar solo la parte de fecha
            const billDateNormalized = normalizeDate(bill.date);
            
            // Si la fecha de la factura está fuera del rango, saltar a la siguiente iteración
            if(billDateNormalized < fromDateNormalized || billDateNormalized > toDateNormalized){
                continue;
            }
            
            const place = placesMap.get(bill.placeId);

            if (place == null) {
                console.warn("Lugar no encontrado para la factura:", bill.id, "Lugar ID:", bill.placeId);
                continue;
            }

            billItems.push({
                id: billMember.id,
                placeId: bill.placeId,
                placeName: place.name,
                date: new Date (bill.date),
                amount: billMember.amount,
                currency: bill.currency,
                isPaid: billMember.isPaid,
                isSelected: false
            });
        }

        return billItems;
    }

    /**
     * Obtiene los items de facturas de un miembro dentro de un rango de fechas aplicando los filtros y el ordenamiento de billMembersFilter.
     * @param memberId El ID del miembro para el cual se desean obtener los items.
     * @param fromDate Fecha de inicio del rango.
     * @param toDate Fecha de fin del rango.
     * @returns Lista de items filtrados y ordenados.
     */
    function getFilteredMemberBillItems(memberId: number, fromDate: Date, toDate: Date): BillMemberDetailsDTO[] {
        const { status, currency, placeId, sortBy } = billMembersFilter.value;

        const billItems = getMemberBillItemsBetweenDates(memberId, fromDate, toDate).filter(item => {
            if (status === 'paid' && !item.isPaid) return false;
            if (status === 'pending' && item.isPaid) return false;

            if (currency !== null && item.currency !== currency) return false;

            if (placeId !== null && item.placeId !== placeId) return false;

            return true;
        });

        switch (sortBy) {
            case 'place-asc':
                return billItems.sort((a, b) => a.placeName.localeCompare(b.placeName, 'es', { sensitivity: 'base' }));
            case 'place-desc':
                return billItems.sort((a, b) => b.placeName.localeCompare(a.placeName, 'es', { sensitivity: 'base' }));
            case 'date-asc':
                return billItems.sort((a, b) => a.date.getTime() - b.date.getTime());
            case 'date-desc':
                return billItems.sort((a, b) => b.date.getTime() - a.date.getTime());
            default:
                return billItems;
        }
    }

    /**
     * Calcula el resumen (total, pagado, pendiente y cantidad) de las facturas filtradas de un miembro
     * dentro de un rango de fechas, separado por moneda.
     * @param memberId El ID del miembro para el cual se desea calcular el resumen.
     * @param fromDate Fecha de inicio del rango.
     * @param toDate Fecha de fin del rango.
     * @returns Resumen por moneda. Solo contiene las monedas con ítems, en el orden de CURRENCY_CONFIG (CRC y luego USD).
     */
    function getMemberBillSummary(memberId: number, fromDate: Date, toDate: Date): BillSummaryByCurrencyDTO {
        const billItems = getFilteredMemberBillItems(memberId, fromDate, toDate);
        const summaryByCurrency: BillSummaryByCurrencyDTO = {};

        for (const item of billItems) {
            const summary = summaryByCurrency[item.currency] ??= { total: 0, paid: 0, pending: 0, count: 0 };

            summary.total += item.amount;
            summary.count++;

            if (item.isPaid) {
                summary.paid += item.amount;
            } else {
                summary.pending += item.amount;
            }
        }

        return sortAndRoundByCurrency(summaryByCurrency, (summary, decimals) => ({
            total: roundNumber(summary.total, { decimals }),
            paid: roundNumber(summary.paid, { decimals }),
            pending: roundNumber(summary.pending, { decimals }),
            count: summary.count
        }));
    }

    /**
     * Calcula el monto de los items seleccionados de un miembro, separado por moneda.
     * Solo se totalizan los items seleccionados que se muestran con los filtros vigentes
     * (p. ej. un item pagado con filtro "pendiente" ya no cuenta).
     * @param memberId El ID del miembro.
     * @param fromDate Fecha de inicio del rango.
     * @param toDate Fecha de fin del rango.
     * @returns Monto seleccionado por moneda. Solo contiene las monedas con items seleccionados, en el orden de CURRENCY_CONFIG.
     */
    function getMemberSelectedAmountByCurrency(memberId: number, fromDate: Date, toDate: Date): Partial<Record<Currency, number>> {
        const selectedIds = new Set(billMembersSelectedIds.value);
        const amountByCurrency: Partial<Record<Currency, number>> = {};

        for (const item of getFilteredMemberBillItems(memberId, fromDate, toDate)) {
            if (!selectedIds.has(item.id)) continue;
            amountByCurrency[item.currency] = (amountByCurrency[item.currency] ?? 0) + item.amount;
        }

        return sortAndRoundByCurrency(amountByCurrency, (amount, decimals) => roundNumber(amount, { decimals }));
    }

    /**
     * Ordena un objeto indexado por moneda según CURRENCY_CONFIG (CRC y luego USD) y aplica `round`
     * a cada valor con los decimales de su moneda, para evitar errores de punto flotante en las sumas.
     */
    function sortAndRoundByCurrency<T>(byCurrency: Partial<Record<Currency, T>>, round: (value: T, decimals: number) => T): Partial<Record<Currency, T>> {
        const sorted: Partial<Record<Currency, T>> = {};

        for (const currency of Object.keys(CURRENCY_CONFIG) as Currency[]) {
            const value = byCurrency[currency];
            if (value === undefined) continue;
            sorted[currency] = round(value, CURRENCY_CONFIG[currency].decimals);
        }

        return sorted;
    }
    
    /**
     * Calcula el monto que le corresponde pagar a cada miembro de forma equitativa para todas las facturas dentro de un rango de fechas determinado.
     * @param fromDate Fecha de inicio del rango.
     * @param toDate Fecha de fin del rango.
     */
    function splitBillAmountsEquallyBetweenMembers(fromDate: Date, toDate: Date) {
        if(!fromDate || !toDate){
            console.warn("Rango de fechas no válido");
            return;
        }

        // Normalizar fechas para comparar solo día/mes/año (sin hora)
        const fromDateNormalized = normalizeDate(fromDate);
        const toDateNormalized = normalizeDate(toDate);
        
        const billsInRange = bills.value.filter(b => {
            const billDateNormalized = normalizeDate(b.date);
            return billDateNormalized >= fromDateNormalized && billDateNormalized <= toDateNormalized;
        });
        
        for(const bill of billsInRange){
            const billMemberByBill = billMembers.value.filter(bm => bm.billId === bill.id);
            const membersCount = billMemberByBill.length;

            if (membersCount === 0) { continue; }
            
            //Montos con los decimales de la moneda cuya suma es exactamente el monto de la factura
            const amountsPerMember = splitAmount(bill.amount, membersCount, CURRENCY_CONFIG[bill.currency].decimals);
            billMemberByBill.forEach((billMember, i) => {
                billMember.amount = amountsPerMember[i]!;
                updateBillMember(billMember);
            });
        }
    }

    function addBillMemberToSelected(billMemberDto: BillMemberDetailsDTO) {
        if (billMemberDto.isSelected) {
            billMembersSelectedIds.value.push(billMemberDto.id);
        }else{
            billMembersSelectedIds.value = billMembersSelectedIds.value.filter(id => id !== billMemberDto.id);
        }
    }

    function clearBillMembersSelected() {
        billMembersSelectedIds.value = [];
    }

    //Al cambiar el rango de fechas se deseleccionan todas las facturas
    watch([fromDate, toDate], clearBillMembersSelected);

    return {
        //---properties---
        fromDate,
        toDate,
        billsFilter,
        billMembersFilter,
        members,
        places,
        bills,
        billMembers,
        billMembersSelectedIds,
        billMembersSelected,

        //---actions---
        //members
        getMembers,
        addMember,
        updateMember,
        deleteMember,

        //places
        getPlaces,
        addPlace,
        updatePlace,
        deletePlace,

        //bills
        getBills,
        addBill,
        updateBill,
        deleteBill,
        getBillsBetweenDates,
        getFilteredBills,
        applyBillsFilter,
        resetBillsFilter,
        getBillSumary,
        isBillPaid,
        getBillStatus,

        //billMembers
        getBillMembers,
        addBillMember,
        updateBillMember,
        deleteBillMember,
        updateBillItem,
        updateBillItems,
        addBillMemberToSelected,
        clearBillMembersSelected,

        //billItems
        getMemberBillItemsBetweenDates,
        getFilteredMemberBillItems,
        getMemberBillSummary,
        getMemberSelectedAmountByCurrency,
        applyBillMembersFilter,
        resetBillMembersFilter,
        splitBillAmountsEquallyBetweenMembers,
        payAllBillMemberItems,

        //init
        initData,
    };
},);
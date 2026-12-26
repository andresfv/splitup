<template>
    <Dialog :open="open" @update:open="handleClose">
        <DialogContent @pointer-down-outside.prevent>
            <DialogHeader>
                <DialogTitle>Agregar Factura</DialogTitle>
               <DialogDescription>
                    Complete los datos para agregar una nueva factura.
                </DialogDescription>
            </DialogHeader>
            
            <form @submit.prevent="handleSubmit">
                <div class="space-y-4">
                    <div>
                         <Label>
                            Comercio
                        </Label>

                        <PlaceAutoComplete v-model="billPlace"/>
                    </div>

                    <div>
                        <Label>
                            Fecha
                        </Label>

                        <DatePicker v-model="billDate" :placeholder="'Seleccione una fecha'" required="true"/>
                    </div>

                    <div>
                        <Label>
                            Monto
                        </Label>

                        <div class="flex items-center gap-2">
                            <!-- Toggle de moneda ₡/$ -->
                            <div class="flex shrink-0" role="group" aria-label="Moneda">
                                <Button v-for="option in currencyOptions" :key="option.value"
                                    type="button" size="sm"
                                    :variant="billCurrency === option.value ? 'default' : 'outline'"
                                    :class="option.value === 'CRC' ? 'rounded-r-none' : 'rounded-l-none'"
                                    :title="option.title"
                                    :aria-pressed="billCurrency === option.value"
                                    @click="billCurrency = option.value">
                                    {{ option.symbol }}
                                </Button>
                            </div>

                            <MoneyInput v-model="billAmount"
                            class="flex-1 min-w-0"
                            :currency="billCurrency"
                            :decimals="CURRENCY_CONFIG[billCurrency].decimals"
                            :placeholder="'Ingrese el monto de la factura'"
                            required="true"/>
                        </div>
                    </div>

                    <div>
                        <Label>
                            Personas
                        </Label>

                        <MembersMultiSelect v-model="members"/>
                    </div>
                </div>
                
                <DialogFooter class="mt-6">
                    <Button type="button" variant="outline" @click="handleClose">
                        Cerrar
                    </Button>
                    <Button type="submit">
                        Guardar
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
    </Dialog>
</template>

<script setup lang="ts">
import { toast } from 'vue-sonner';
import DatePicker from '~/components/common/datePicker/DatePicker.vue';
import MoneyInput from '~/components/common/moneyInput/MoneyInput.vue';
import MembersMultiSelect from '~/components/members/membersMultiSelect/MembersMultiSelect.vue';
import PlaceAutoComplete from '../placeAutoComplete/PlaceAutoComplete.vue';


interface Props {
    open: boolean;
    selectedBill?: Bill | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{
    'update:open': [value: boolean];
}>();

const splitUpStore = useSplitUpStore();

const billPlace = ref<Place>({} as Place);
const billDate = ref<Date | null>(null);
const billAmount = ref(0);
const billCurrency = ref<Currency>('CRC');
const members = ref<Member[]>([]);

const currencyOptions: { value: Currency; symbol: string; title: string }[] = [
    { value: 'CRC', symbol: '₡', title: 'Colones' },
    { value: 'USD', symbol: '$', title: 'Dólares' },
];

const handleClose = () => {
    emit('update:open', false);
    billPlace.value = {} as Place;
    billDate.value = null;
    billAmount.value = 0;
    billCurrency.value = 'CRC';
    members.value = [];
};

const handleSubmit = async () => {
    if (!billPlace.value?.id) {
        toast.error('El comercio es requerido');
        return;
    }
    if (!billDate.value) {
        toast.error('La fecha es requerida');
        return;
    }
    if (!billAmount.value || billAmount.value <= 0) {
        toast.error('El monto debe ser mayor a cero');
        return;
    }

    try {
        let bill = props.selectedBill;
        const isNewBill = bill == null;

        const { decimals } = CURRENCY_CONFIG[billCurrency.value];
        billAmount.value = roundNumber(billAmount.value, { decimals });

        //Copia de la selección, el monto y la moneda antes de cualquier await, para que una
        //actualización del store mientras se guarda no los sobrescriba
        const selectedMembers = [...members.value];
        const newAmount = billAmount.value;
        const newCurrency = billCurrency.value;

        //Al editar, los participantes solo se rehacen si cambió la selección o el monto.
        //Si solo cambió la moneda, el comercio o la fecha se conservan sus montos y pagos
        //(updateBill redondea los montos a los decimales de la moneda nueva)
        const shouldRebuildMembers = isNewBill
            || hasMembersSelectionChanged(selectedMembers, bill!.id)
            || newAmount !== roundNumber(bill!.amount, { decimals });

        if (bill == null) {
           bill = await splitUpStore.addBill({
                placeId: billPlace.value.id,
                date: billDate.value,
                amount: billAmount.value,
                currency: newCurrency,
            } as Bill);

        } else {
            await splitUpStore.updateBill({
                id: bill.id,
                placeId: billPlace.value.id,
                date: billDate.value,
                amount: billAmount.value,
                currency: newCurrency,
            } as Bill);
        }

        if (shouldRebuildMembers) {
            await addMemberToBill(selectedMembers, bill ? { ...bill, amount: newAmount, currency: newCurrency } : bill);
        }

        splitUpStore.getBills();

        if(isNewBill){
            //Limpia los campos del formulario después de guardar excepto el de fecha
            billPlace.value = {} as Place;
            billAmount.value = 0;
            billCurrency.value = 'CRC';
            members.value = [];
        }else {
            handleClose();
        }

    } catch (error) {
        console.error('Error agregando nuevo participante:', error);
    }
};

//Solo recarga el formulario al abrir el diálogo o cambiar de factura,
//no cuando el store reemplaza el objeto de la factura al guardar
watch(() => [props.open, props.selectedBill?.id], () => {
    const selectedBill = props.selectedBill;
    if(selectedBill){
        billPlace.value = splitUpStore.places.find(p => p.id === selectedBill.placeId) || {} as Place;
        billDate.value = selectedBill.date ? new Date(selectedBill.date) : null;
        billAmount.value = selectedBill.amount || 0;
        billCurrency.value = selectedBill.currency ?? 'CRC';
        members.value = loadSelectedMembers.value;
    }else {
        billPlace.value = {} as Place;
        billDate.value = null;
        billAmount.value = 0;
        billCurrency.value = 'CRC';
        members.value = [];
    }
});

/**
 * Indica si los miembros seleccionados en el formulario son distintos a los participantes guardados de la factura.
 * @param selectedMembers Miembros seleccionados en el formulario.
 * @param billId ID de la factura.
 */
const hasMembersSelectionChanged = (selectedMembers: Member[], billId: number) => {
    const savedIds = new Set(localBillMembers.value.filter(bm => bm.billId === billId).map(bm => bm.memberId));
    const selectedIds = new Set(selectedMembers.map(m => m.id));

    return savedIds.size !== selectedIds.size || [...selectedIds].some(id => !savedIds.has(id));
};

/**
 * Agrega o elimina miembros de una factura según la selección actual.
 * @param selectedMembers 
 * @param bill 
 */
const addMemberToBill = async (selectedMembers: Member[], bill: Bill | undefined) => {

    if(!selectedMembers || !bill) return;
    
    const dbSelectedMembers = localBillMembers.value.filter(bm => bm.billId === bill.id);
        
    if (selectedMembers.length === 0 && dbSelectedMembers.length === 0) return;

    //Primero eliminamos todos los miembros de la factura en DB
    for (const deletedBillMember of dbSelectedMembers) {
        await splitUpStore.deleteBillMember(deletedBillMember);
    }

    //Distribuye el monto de la factura entre los miembros seleccionados; el residuo del redondeo
    //se reparte de a una unidad mínima de la moneda (₡1 o $0.01)
    const amountsPerMember = splitAmount(bill.amount, selectedMembers.length, CURRENCY_CONFIG[bill.currency].decimals);

    //Luego agregamos todos los miembros seleccionados en interfaz a la factura en DB
    for (const [i, newBillMember] of selectedMembers.entries()) {
        await splitUpStore.addBillMember(
            {
                billId: bill.id,
                memberId: newBillMember.id,
                amount: amountsPerMember[i],
            } as BillMember
        );
    }

    await splitUpStore.getBillMembers();
}

const localBillMembers = computed(() => splitUpStore.billMembers);
const localMembers = computed(() => splitUpStore.members);

//Indice de miembros para mostrar los nombres de los miembros seleccionados
const membersMap = computed(() => {
    return new Map(localMembers.value.map(m => [m.id, m]));
});

const loadSelectedMembers = computed(() => {
    if(!props.selectedBill?.id) {
        return [];
    }

 return localBillMembers.value
        .filter(p => p.billId === props.selectedBill!.id)
        .map(p => membersMap.value.get(p.memberId))
        .filter(Boolean) as Member[];
});


</script>

<template>
    <template v-if="isAdmin">
    <BillsDialog v-model:open="modalOpen" :selectedBill="localBill" />

    <ConfirmDialog v-model:open="confirmOpen" title="Eliminar factura" description="La factura será eliminada definitivamente"
        @confirm="handleBillDelete(localBill)" />
    </template>

    <Card>
        <CardHeader class="border-b">
            <div class="min-w-0 space-y-1.5">
                <CardTitle class="text-lg leading-snug wrap-anywhere">{{ selectedPlace?.name || '-' }}</CardTitle>
                <CardDescription>{{ myFormatDate(localBill.date) }}</CardDescription>
            </div>

            <CardAction class="flex items-center gap-2">
                <BillStatusLight :status="billStatus" />

                <MyDropdownMenu v-if="isAdmin">
                    <DropdownMenuItem class="cursor-pointer" @select="modalOpen = true">
                        <EditIcon />
                        Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" class="cursor-pointer" @select="confirmOpen = true">
                        <TrashIcon />
                        Eliminar
                    </DropdownMenuItem>
                </MyDropdownMenu>
            </CardAction>
        </CardHeader>

        <CardContent>
            <dl class="grid gap-2 sm:grid-cols-3 sm:gap-6">
                <div v-for="item in amounts" :key="item.label"
                    class="flex items-baseline justify-between gap-4 sm:flex-col sm:justify-start sm:gap-1">
                    <dt class="text-sm text-muted-foreground">{{ item.label }}</dt>
                    <dd class="text-base tabular-nums sm:text-xl" :class="{ 'font-semibold': item.highlighted }">
                        {{ myFormatCurrency(item.amount, localBill.currency) }}
                    </dd>
                </div>
            </dl>
        </CardContent>

        <CardFooter class="border-t">
            <ul v-if="selectedMemberNames.length" class="flex min-w-0 flex-wrap gap-2" aria-label="Participantes">
                <li v-for="(name, index) in selectedMemberNames" :key="index"
                    class="min-w-0 rounded-md bg-secondary px-2.5 py-1 text-sm text-secondary-foreground wrap-anywhere">
                    {{ name }}
                </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">No hay personas asignadas a la factura...</p>
        </CardFooter>
    </Card>
</template>

<script setup lang="ts">
import { useSplitUpStore } from '../../../stores/split-up';
import ConfirmDialog from '~/components/common/confirmDialog/ConfirmDialog.vue';
import { TrashIcon, EditIcon } from '@lucide/vue';
import BillsDialog from '~/components/bills/billsDialog/BillsDialog.vue';
import BillStatusLight from '~/components/bills/billStatusLight/BillStatusLight.vue';
import MyDropdownMenu from '~/components/common/myDropdownMenu/MyDropdownMenu.vue';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

const props = defineProps<Props>();

interface Props {
    bill: Bill;
}

const modalOpen = ref(false);
const confirmOpen = ref(false);
const { isAdmin } = useRole();

const splitUpStore = useSplitUpStore();

const selectedPlace = computed(() => {
     if (!localBill.value.placeId) return null;
     
    return splitUpStore.places.find(p =>
        p.id === localBill.value.placeId
    ) || null;
});

//Indice de miembros para mostrar los nombres de los miembros seleccionados
const membersMap = computed(() => {
    return new Map(localMembers.value.map(m => [m.id, m]));
});

//Lista de nombres de miembros seleccionados para mostrar en la tarjeta
const selectedMemberNames = computed(() => {
 return localBillMembers.value
        .filter(p => p.billId === localBill.value.id)
        .map(p => membersMap.value.get(p.memberId))
        .filter(Boolean)
        .map(member => member!.name);
});

const localBillMembers = computed(() => splitUpStore.billMembers);
const localMembers = computed(() => splitUpStore.members);

const localBill = ref({ ...props.bill });

const billSumary = computed<BillSummaryDTO>(() => splitUpStore.getBillSumary(localBill.value.id));
const billStatus = computed<BillStatus>(() => splitUpStore.getBillStatus(localBill.value.id));

//Diferencia a mostrar: una factura pagada siempre queda en cero (tolerancia de redondeo) y una sobrepagada muestra el sobrante en positivo
const balance = computed(() => {
    if (billStatus.value === 'overpaid') return { label: 'Sobrante', amount: Math.abs(billSumary.value.pending) };
    if (billStatus.value === 'paid') return { label: 'Pendiente', amount: 0 };
    return { label: 'Pendiente', amount: billSumary.value.pending };
});

const amounts = computed(() => [
    { label: 'Total', amount: billSumary.value.total, highlighted: false },
    { label: 'Pagado', amount: billSumary.value.paid, highlighted: false },
    { ...balance.value, highlighted: true },
]);

const handleBillDelete = async (bill: Bill) => {
    await splitUpStore.deleteBill(bill);
};

watch(
    () => props.bill,
    (newValue) => {
        localBill.value = { ...newValue }
    },
    { immediate: true }
);


</script>

<style scoped></style>

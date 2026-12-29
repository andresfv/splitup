<template>

    <div>

        <!-- Una fila por moneda presente en cada concepto; la etiqueta solo en la primera fila -->
        <div v-for="(currency, i) in summaryCurrencies" :key="`total-${currency}`"
            class="grid grid-cols-2 font-bold text-base">
            <div>{{ i === 0 ? 'Monto total:' : '' }}</div>
            <div class="text-right">
                {{ myFormatCurrency(summaryOf(currency).total, currency) }}
            </div>
        </div>

        <div v-for="(currency, i) in selectedCurrencies" :key="`selected-${currency}`"
            class="grid grid-cols-2 font-bold text-blue-600 dark:text-blue-400">
            <div>{{ i === 0 ? 'Monto items seleccionados:' : '' }}</div>
            <div class="text-right">
                {{ myFormatCurrency(selectedAmountByCurrency[currency]!, currency) }}
            </div>
        </div>

        <div v-for="(currency, i) in summaryCurrencies" :key="`paid-${currency}`"
            class="grid grid-cols-2 font-bold text-base">
            <div>{{ i === 0 ? 'Monto Pagado:' : '' }}</div>
            <div class="text-right">
                {{ myFormatCurrency(summaryOf(currency).paid, currency) }}
            </div>
        </div>

        <div v-for="(currency, i) in summaryCurrencies" :key="`pending-${currency}`"
            class="grid grid-cols-2 font-bold text-base">
            <div>{{ i === 0 ? 'Monto Pendiente:' : '' }}</div>
            <div class="text-right">
                {{ myFormatCurrency(summaryOf(currency).pending, currency) }}
            </div>
        </div>

        <div v-if="editMode && !isExporting" class="grid grid-cols-2 gap-2 mt-4">
            <Button variant="outline"
                :size="'sm'"
                title="Cancelar"
                @click="$emit('cancel')">
                Cancelar
            </Button>
            <Button :size="'sm'"
                title="Guardar"
                @click="$emit('save')">
                Guardar
            </Button>
        </div>

    </div>

</template>

<script setup lang="ts">

interface Props {
    summaryByCurrency: BillSummaryByCurrencyDTO;
    selectedAmountByCurrency: Partial<Record<Currency, number>>;
    isExporting: boolean;
    editMode: boolean;
}

const props = defineProps<Props>();

defineEmits(['save', 'cancel'])

const EMPTY_SUMMARY: BillSummaryDTO = { total: 0, paid: 0, pending: 0, count: 0 };

//Monedas con ítems, en el orden de CURRENCY_CONFIG (CRC y luego USD). Sin ítems se muestra una fila en colones en 0
const summaryCurrencies = computed<Currency[]>(() => {
    const currencies = (Object.keys(CURRENCY_CONFIG) as Currency[]).filter(c => props.summaryByCurrency[c]);
    return currencies.length ? currencies : ['CRC'];
});

//Monedas con monto seleccionado mayor a 0
const selectedCurrencies = computed<Currency[]>(() =>
    (Object.keys(CURRENCY_CONFIG) as Currency[]).filter(c => (props.selectedAmountByCurrency[c] ?? 0) > 0)
);

const summaryOf = (currency: Currency): BillSummaryDTO => props.summaryByCurrency[currency] ?? EMPTY_SUMMARY;

</script>

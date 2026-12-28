<template>
    <span class="inline-flex items-center gap-2.5 whitespace-nowrap">
        <span aria-hidden="true" class="neon-light size-2.5 shrink-0 rounded-full" :class="presentation.color" />
        <span>{{ presentation.label }}</span>
    </span>
</template>

<script setup lang="ts">
const props = defineProps<Props>();

interface Props {
    status: BillStatus;
}

const presentationByStatus: Record<BillStatus, { label: string; color: string }> = {
    pending: { label: 'Pendiente', color: 'text-red-500' },
    paid: { label: 'Pagada', color: 'text-green-500' },
    overpaid: { label: 'Sobrepagada', color: 'text-yellow-500 dark:text-yellow-400' },
};

const presentation = computed(() => presentationByStatus[props.status]);
</script>

<style scoped>
/* El punto y su resplandor toman el color de texto asignado según el estado */
.neon-light {
    background-color: currentColor;
    box-shadow:
        0 0 4px currentColor,
        0 0 12px currentColor;
}
</style>

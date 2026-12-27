<template>
    <Card class="w-full max-w-sm">
        <CardHeader class="text-center">
            <CardTitle class="text-2xl">SplitUp</CardTitle>
            <CardDescription>Ingresa con tu cuenta de Google para continuar.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-col gap-4">
            <p v-if="errorMessage" role="alert"
                class="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {{ errorMessage }}
            </p>
            <Button class="w-full" @click="loginWithGoogle">
                Ingresar con Google
            </Button>
        </CardContent>
    </Card>
</template>


<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

definePageMeta({ layout: 'auth' });

const route = useRoute();

/** Mensajes según el parámetro ?error que envía /auth/google. */
const errorMessages: Record<string, string> = {
    'no-autorizado': 'Tu correo no tiene acceso a SplitUp. Pide al administrador que te agregue.',
    'oauth': 'No se pudo completar el ingreso con Google. Intenta de nuevo.',
};

const errorMessage = computed(() => {
    const error = route.query.error;
    return typeof error === 'string' ? errorMessages[error] ?? null : null;
});

function loginWithGoogle() {
    return navigateTo('/auth/google', { external: true });
}
</script>

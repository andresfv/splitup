<template>
    <div class="flex flex-1 flex-col">
        <!-- Signo de división: la barra es el botón de ingreso -->
        <div class="sign flex flex-1 flex-col items-center justify-center px-5 py-6">
            <span class="dot dot-top" aria-hidden="true" />
            <a href="/auth/google" class="bar">
                <span class="grid size-11 shrink-0 place-items-center rounded-full bg-white sm:size-14">
                    <GoogleIcon class="size-6 sm:size-7" />
                </span>
                Ingresar con Google
            </a>
            <span class="dot dot-bottom" aria-hidden="true" />
        </div>

        <div class="px-5 pb-8 sm:px-8 sm:pb-10">
            <h1 class="title">Cuentas claras entre todos</h1>
            <p class="detail">Las facturas compartidas y lo que le toca pagar a cada persona, en un solo lugar.</p>
        </div>
    </div>
</template>


<script setup lang="ts">
import { toast } from 'vue-sonner';
import GoogleIcon from '~/components/icons/GoogleIcon.vue';

definePageMeta({ layout: 'auth' });

const route = useRoute();

/** Mensajes según el parámetro ?error que envía /auth/google. */
const errorMessages: Record<string, { title: string; detail: string }> = {
    'no-autorizado': {
        title: 'Tu correo no tiene acceso',
        detail: 'Pide al administrador que te agregue o ingresa con otra cuenta de Google.',
    },
    'oauth': {
        title: 'No se pudo completar el ingreso',
        detail: 'Falló la conexión con Google. Intenta de nuevo.',
    },
};

onMounted(() => {
    const code = route.query.error;
    const error = typeof code === 'string' ? errorMessages[code] : undefined;
    if (error) {
        toast.error(error.title, { description: error.detail, duration: 10000 });
    }
});
</script>

<style scoped>
.sign {
    /* Medidas atadas al ancho y al alto para que el signo quepa completo en cualquier pantalla */
    --dot: clamp(4rem, min(26vw, 17svh), 9rem);
    --bar: clamp(4rem, 13svh, 6.5rem);
    --gap: clamp(1rem, 4.5svh, 2.5rem);

    gap: var(--gap);
}

.dot {
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background-color: var(--auth-ink);
    transition: translate 250ms cubic-bezier(0.2, 0.8, 0.2, 1), background-color 300ms;
}

.bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    width: min(100%, 42rem);
    height: var(--bar);
    background-color: var(--auth-ink);
    color: var(--auth-on-ink);
    font-size: clamp(1.375rem, 5.5vw, 2.25rem);
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    transition: background-color 300ms;
}

.bar:focus-visible {
    outline: 4px solid var(--auth-ink);
    outline-offset: 4px;
}

/* Al apuntar al botón, los puntos se separan */
.dot-top:has(+ .bar:is(:hover, :focus-visible)) {
    translate: 0 -0.5rem;
}

.bar:is(:hover, :focus-visible) + .dot-bottom {
    translate: 0 0.5rem;
}

.title {
    font-size: clamp(1.75rem, 4vw, 2.75rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.02em;
    text-wrap: balance;
}

.detail {
    margin-top: 0.625rem;
    font-size: 1.125rem;
    line-height: 1.45;
    text-wrap: pretty;
}

.dark .detail {
    color: #d5f5da;
}

/* Entrada: un punto se divide en dos y la barra se abre entre ambos */
@media (prefers-reduced-motion: no-preference) {
    .dot {
        --center: calc((var(--dot) + var(--bar)) / 2 + var(--gap));
        animation: divide 800ms 150ms cubic-bezier(0.7, 0, 0.2, 1) backwards;
    }

    .dot-top {
        --from: var(--center);
    }

    .dot-bottom {
        --from: calc(var(--center) * -1);
    }

    .bar {
        animation: open 600ms 450ms cubic-bezier(0.7, 0, 0.2, 1) backwards;
    }
}

@keyframes divide {
    from {
        transform: translateY(var(--from));
    }
}

@keyframes open {
    from {
        clip-path: inset(0 50%);
    }

    to {
        clip-path: inset(0);
    }
}
</style>

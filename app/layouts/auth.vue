<!--
  Layout para las páginas de autenticación (sin sidebar).
  Define la paleta propia del ingreso: verde de la marca y tinta, invertidos en modo oscuro.
-->
<template>

  <Toaster position="top-right" :expand="true" :close-button="true" close-button-position="top-right" rich-colors />

  <div class="auth flex min-h-svh flex-col transition-colors duration-300">
    <header class="flex items-center justify-between px-5 py-4 sm:px-8 sm:py-6">
      <p class="flex items-center gap-2 text-2xl font-bold tracking-tight">
        <AppLogo class="size-7 fill-current stroke-current" aria-hidden="true" />
        SplitUp
      </p>
      <ThemeToggle />
    </header>
    <main class="flex flex-1 flex-col">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import '@fontsource-variable/gabarito';
import { Toaster } from 'vue-sonner';
import ThemeToggle from '~/components/common/themeToggle/ThemeToggle.vue';
import AppLogo from '~/components/icons/AppLogo.vue';
</script>

<style scoped>
.auth {
  --auth-field: #00c721;
  --auth-ink: #06290f;
  --auth-on-ink: #ffffff;

  background-color: var(--auth-field);
  color: var(--auth-ink);
  font-family: 'Gabarito Variable', ui-sans-serif, system-ui, sans-serif;
}

.dark .auth {
  --auth-field: #0a3d18;
  --auth-ink: #2fdc4c;
  --auth-on-ink: #06290f;
}
</style>

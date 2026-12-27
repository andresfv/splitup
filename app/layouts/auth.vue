<!--
  Layout para las páginas de autenticación (sin sidebar).
-->
<template>

  <Toaster position="top-right" :expand="true" :close-button="true" close-button-position="top-right" rich-colors />

  <div class="min-h-screen flex flex-col transition-colors duration-300">
    <header class="flex items-center justify-end p-4">
      <ThemeToggle />
    </header>
    <main class="flex flex-1 items-center justify-center p-4">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { Toaster } from 'vue-sonner';
import ThemeToggle from '~/components/common/themeToggle/ThemeToggle.vue';
</script>

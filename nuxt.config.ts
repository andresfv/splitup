import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
    modules: [
      'shadcn-nuxt',
      '@pinia/nuxt',
      '@nuxtjs/color-mode',
      'nuxt-auth-utils',
    ],
  css: ['~/assets/css/tailwind.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  shadcn: {
    prefix: '',
    componentDir: '~/components/ui',
  },
  runtimeConfig: {
    dbPath: process.env.DB_PATH,
    adminEmails: process.env.ADMIN_EMAILS,   // "a@x.com,b@y.com"
    viewerEmails: process.env.VIEWER_EMAILS,
    session: { maxAge: 60 * 60 * 24 * 30 },  // 30 días
  },

})
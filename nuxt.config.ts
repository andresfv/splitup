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
  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },
  css: ['~/assets/css/tailwind.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  shadcn: {
    prefix: '',
    componentDir: '~/components/ui',
  },
  runtimeConfig: {
    tursoDatabaseUrl: process.env.TURSO_DATABASE_URL,
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
    adminEmails: process.env.ADMIN_EMAILS,   // "a@x.com,b@y.com"
    viewerEmails: process.env.VIEWER_EMAILS,
    session: { maxAge: 60 * 60 * 24 * 30 },  // 30 días
  },

})
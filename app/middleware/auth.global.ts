/**
 * Middleware de ruta global: exige sesión en todas las páginas.
 * - Sin sesión y fuera de /login: redirige a /login.
 * - Con sesión en /login o en /: redirige a /bills.
 * - Rol viewer en /manage/*: redirige a /bills.
 */
export default defineNuxtRouteMiddleware((to) => {
    const { loggedIn, session } = useUserSession();

    if (!loggedIn.value) {
        if (to.path !== '/login') return navigateTo('/login');
        return;
    }

    if (to.path === '/login' || to.path === '/') return navigateTo('/bills');

    if (session.value?.role === 'viewer' && to.path.startsWith('/manage')) {
        return navigateTo('/bills');
    }
});

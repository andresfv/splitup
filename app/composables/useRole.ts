/**
 * Expone el rol del usuario de la sesión actual.
 * Solo sirve para ocultar controles en la UI: la protección real está en server/middleware/auth.ts.
 */
export function useRole() {
    const { session } = useUserSession();

    const isAdmin = computed(() => session.value?.role === 'admin');

    return { isAdmin };
}

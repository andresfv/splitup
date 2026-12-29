/**
 * Middleware de servidor: protege /api/*.
 * - Ignora rutas fuera de /api/ y las de /api/_auth/ (nuxt-auth-utils).
 * - Sin sesión: 401.
 * - Recalcula el rol con las listas de correos en cada request: si ya no tiene rol, cierra la sesión y responde 401;
 *   si el rol cambió, actualiza la sesión.
 * - Rol viewer con un método distinto de GET: 403.
 */
export default defineEventHandler(async (event) => {
    const path = event.path;

    if (!path.startsWith('/api/') || path.startsWith('/api/_auth/')) return;

    const session = await getUserSession(event);

    if (!session.user) {
        throw createError({
            status: 401,
            statusText: 'No autenticado',
            message: 'Debes iniciar sesión para continuar'
        });
    }

    const role = getRoleForEmail(session.user.email);

    if (!role) {
        await clearUserSession(event);
        throw createError({
            status: 401,
            statusText: 'No autorizado',
            message: 'Tu correo ya no tiene acceso a SplitUp'
        });
    }

    if (role !== session.role) {
        await setUserSession(event, { role });
    }

    if (role === 'viewer' && event.method !== 'GET') {
        throw createError({
            status: 403,
            statusText: 'Acceso denegado',
            message: 'No tienes permiso para modificar datos'
        });
    }
});

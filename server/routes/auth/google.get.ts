export default defineOAuthGoogleEventHandler({
    // Muestra siempre el selector de cuentas, aunque haya una sola sesión de Google activa
    config: { authorizationParams: { prompt: 'select_account' } },
    async onSuccess(event, { user }) {
        const role = user.email ? getRoleForEmail(user.email) : null;

        if (!user.email_verified || !role) {
            return sendRedirect(event, '/login?error=no-autorizado');
        }

        await setUserSession(event, {
            user: {
                email: user.email.trim().toLowerCase(),
                name: user.name ?? user.email,
            },
            role,
        });

        return sendRedirect(event, '/bills');
    },
    onError(event, error) {
        console.error('Error en el login con Google:', error);
        return sendRedirect(event, '/login?error=oauth');
    },
});

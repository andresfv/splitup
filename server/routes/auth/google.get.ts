export default defineOAuthGoogleEventHandler({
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

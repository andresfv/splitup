/** Convierte una lista de correos separada por comas en un arreglo normalizado. */
function parseEmails(list: string | undefined): string[] {
    return (list ?? '')
        .split(',')
        .map(email => email.trim().toLowerCase())
        .filter(Boolean);
}

/**
 * Devuelve el rol de un correo según ADMIN_EMAILS y VIEWER_EMAILS.
 * Si el correo está en ambas listas gana 'admin'. Si no está en ninguna devuelve null.
 */
export function getRoleForEmail(email: string): Role | null {
    const config = useRuntimeConfig();
    const normalized = email.trim().toLowerCase();

    if (parseEmails(config.adminEmails).includes(normalized)) return 'admin';
    if (parseEmails(config.viewerEmails).includes(normalized)) return 'viewer';

    return null;
}

declare global {
    type Role = 'admin' | 'viewer';
}

declare module '#auth-utils' {
    interface User {
        email: string;
        name: string;
    }

    interface UserSession {
        role: Role;
    }
}

export {};

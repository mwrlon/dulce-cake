import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let active = true;

        api.get('/auth/me')
            .then((data) => active && setUser(data.user))
            .catch(() => {})
            .finally(() => active && setReady(true));

        // Sessão expirou em algum pedido: volta ao estado "visitante".
        const onExpired = () => setUser(null);
        window.addEventListener('auth:expired', onExpired);

        return () => {
            active = false;
            window.removeEventListener('auth:expired', onExpired);
        };
    }, []);

    const login = useCallback(async (payload) => {
        const data = await api.post('/auth/login', payload);
        setUser(data.user);

        return data.user;
    }, []);

    const register = useCallback(async (payload) => {
        const data = await api.post('/auth/register', payload);
        setUser(data.user);

        return data.user;
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post('/auth/logout');
        } catch {
            // Mesmo que falhe, o front volta ao estado de visitante.
        }

        setUser(null);
    }, []);

    const value = useMemo(
        () => ({ user, ready, login, register, logout, setUser, isOwner: user?.role === 'owner' }),
        [user, ready, login, register, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

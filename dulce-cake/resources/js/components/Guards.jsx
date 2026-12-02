import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';

/** Exige login; quem não está logado vai para /entrar e volta depois. */
export function RequireAuth({ children }) {
    const { user, ready } = useAuth();
    const location = useLocation();

    if (!ready) {
        return <Spinner />;
    }

    if (!user) {
        const next = encodeURIComponent(location.pathname + location.search);

        return <Navigate to={`/entrar?next=${next}`} replace />;
    }

    return children;
}

/** Só a dona / o dono entra no painel (o servidor valida de novo em toda chamada). */
export function RequireOwner({ children }) {
    const { user, ready, isOwner } = useAuth();
    const location = useLocation();

    if (!ready) {
        return <Spinner />;
    }

    if (!user) {
        return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname)}`} replace />;
    }

    if (!isOwner) {
        return <Navigate to="/" replace />;
    }

    return children;
}

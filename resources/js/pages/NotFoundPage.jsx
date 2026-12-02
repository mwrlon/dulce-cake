import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { EmptyState } from '../components/ui';

export default function NotFoundPage() {
    return (
        <EmptyState
            icon={SearchX}
            title="Página não encontrada"
            action={
                <Link to="/" className="btn btn-primary">
                    Voltar ao início
                </Link>
            }
        >
            O endereço pode ter mudado ou não existe mais.
        </EmptyState>
    );
}

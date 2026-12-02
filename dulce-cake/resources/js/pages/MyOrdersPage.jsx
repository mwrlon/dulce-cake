import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ReceiptText } from 'lucide-react';
import { EmptyState, ErrorState, PageHeader, PaymentBadge, Spinner, StatusBadge } from '../components/ui';
import { api } from '../lib/api';
import { formatDate, money, plural } from '../lib/format';

export default function MyOrdersPage() {
    const [orders, setOrders] = useState(null);
    const [error, setError] = useState(null);

    const load = () => {
        setError(null);
        api.get('/orders').then((data) => setOrders(data.data)).catch(setError);
    };

    useEffect(load, []);

    if (error) {
        return <ErrorState error={error} onRetry={load} />;
    }

    if (!orders) {
        return <Spinner />;
    }

    return (
        <div className="container-page max-w-3xl py-10 sm:py-14">
            <PageHeader title="Meus pedidos">Acompanhe suas encomendas e veja o histórico.</PageHeader>

            {orders.length === 0 ? (
                <EmptyState
                    icon={ReceiptText}
                    title="Você ainda não fez pedidos"
                    action={
                        <Link to="/cardapio" className="btn btn-primary">
                            Ver cardápio
                        </Link>
                    }
                >
                    Quando fizer a primeira encomenda, ela aparece aqui.
                </EmptyState>
            ) : (
                <ul className="space-y-3">
                    {orders.map((order) => {
                        const units = order.items.reduce((sum, item) => sum + item.quantity, 0);

                        return (
                            <li key={order.code}>
                                <Link
                                    to={`/pedido/${order.code}`}
                                    className="card flex items-center gap-4 p-4 transition hover:border-strawberry hover:shadow-lg sm:p-5"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-display text-lg">{order.code}</span>
                                            <StatusBadge status={order.status} />
                                            {order.status !== 'cancelled' && (
                                                <PaymentBadge status={order.payment_status} label={order.payment_status_label} />
                                            )}
                                        </div>
                                        <p className="mt-1.5 text-sm text-caramel">
                                            {plural(units, 'potinho', 'potinhos')} para{' '}
                                            {formatDate(order.delivery_date, { day: 'numeric', month: 'long' })}
                                        </p>
                                    </div>
                                    <p className="font-display text-lg whitespace-nowrap">{money(order.total_cents)}</p>
                                    <ChevronRight className="size-5 shrink-0 text-caramel" aria-hidden="true" />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

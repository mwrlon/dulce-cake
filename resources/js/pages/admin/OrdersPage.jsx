import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ReceiptText, Search } from 'lucide-react';
import OrderDetailModal from '../../components/OrderDetailModal';
import { Button, EmptyState, ErrorState, PageHeader, PaymentBadge, Spinner, StatusBadge } from '../../components/ui';
import { api, query } from '../../lib/api';
import { formatDate, formatDateTime, money } from '../../lib/format';
import { STATUS } from '../../lib/statuses';

export default function OrdersPage() {
    const [filters, setFilters] = useState({ status: 'open', delivery_date: '', q: '' });
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [selected, setSelected] = useState(null);

    // Espera a pessoa parar de digitar antes de buscar.
    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters((current) => (current.q === search ? current : { ...current, q: search.trim() }));
            setPage(1);
        }, 350);

        return () => clearTimeout(timer);
    }, [search]);

    const load = useCallback(() => {
        setError(null);
        api.get(`/admin/orders${query({ ...filters, page })}`).then(setResult).catch(setError);
    }, [filters, page]);

    useEffect(load, [load]);

    const change = (field) => (event) => {
        setFilters((current) => ({ ...current, [field]: event.target.value }));
        setPage(1);
    };

    return (
        <>
            <PageHeader title="Pedidos">Todos os pedidos feitos no site. Toque em um pedido para ver os detalhes.</PageHeader>

            <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_12rem_11rem]">
                <div className="relative">
                    <label htmlFor="busca" className="sr-only">
                        Buscar por código, nome ou celular
                    </label>
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-caramel" aria-hidden="true" />
                    <input id="busca" className="input pl-10" placeholder="Buscar por código, nome ou celular" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={60} />
                </div>
                <div>
                    <label htmlFor="status" className="sr-only">
                        Status
                    </label>
                    <select id="status" className="input" value={filters.status} onChange={change('status')}>
                        <option value="open">Em aberto</option>
                        <option value="">Todos</option>
                        {Object.entries(STATUS).map(([value, item]) => (
                            <option key={value} value={value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="data" className="sr-only">
                        Data de entrega
                    </label>
                    <input id="data" type="date" className="input" value={filters.delivery_date} onChange={change('delivery_date')} />
                </div>
            </div>

            {error ? (
                <ErrorState error={error} onRetry={load} />
            ) : !result ? (
                <Spinner />
            ) : result.data.length === 0 ? (
                <EmptyState icon={ReceiptText} title="Nenhum pedido encontrado">
                    Tente mudar os filtros ou limpar a busca.
                </EmptyState>
            ) : (
                <>
                    <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[40rem] text-left text-[0.95rem]">
                                <thead className="border-b border-line bg-blush/60 text-sm text-caramel">
                                    <tr>
                                        <th scope="col" className="px-5 py-3 font-medium">Pedido</th>
                                        <th scope="col" className="px-3 py-3 font-medium">Cliente</th>
                                        <th scope="col" className="px-3 py-3 font-medium">Entrega</th>
                                        <th scope="col" className="px-3 py-3 font-medium">Status</th>
                                        <th scope="col" className="px-5 py-3 text-right font-medium">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {result.data.map((order) => (
                                        <tr key={order.code} className="transition hover:bg-blush/40">
                                            <td className="px-5 py-3.5">
                                                <button type="button" onClick={() => setSelected(order)} className="cursor-pointer text-left font-display text-lg text-terracotta-deep hover:underline">
                                                    {order.code}
                                                </button>
                                                <span className="block text-xs text-caramel">{formatDateTime(order.created_at)}</span>
                                            </td>
                                            <td className="px-3 py-3.5">{order.customer.name}</td>
                                            <td className="px-3 py-3.5">
                                                {formatDate(order.delivery_date)}
                                                <span className="block text-xs text-caramel">{order.delivery_type_label}</span>
                                            </td>
                                            <td className="px-3 py-3.5">
                                                <div className="flex flex-wrap gap-1.5">
                                                    <StatusBadge status={order.status} />
                                                    {order.status !== 'cancelled' && <PaymentBadge status={order.payment_status} label={order.payment_status_label} />}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-right font-display text-lg whitespace-nowrap">{money(order.total_cents)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                        <p className="text-sm text-caramel">
                            {result.meta.total} {result.meta.total === 1 ? 'pedido' : 'pedidos'}, página {result.meta.current_page} de {result.meta.last_page}
                        </p>
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                                <ChevronLeft className="size-4" aria-hidden="true" />
                                Anterior
                            </Button>
                            <Button variant="secondary" size="sm" disabled={page >= result.meta.last_page} onClick={() => setPage(page + 1)}>
                                Próxima
                                <ChevronRight className="size-4" aria-hidden="true" />
                            </Button>
                        </div>
                    </div>
                </>
            )}

            <OrderDetailModal
                order={selected}
                onClose={() => setSelected(null)}
                onChanged={(updated) => {
                    setSelected(updated);
                    load();
                }}
            />
        </>
    );
}

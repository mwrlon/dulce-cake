import { useCallback, useEffect, useState } from 'react';
import { ChefHat, MapPin } from 'lucide-react';
import OrderDetailModal from '../../components/OrderDetailModal';
import { Button, EmptyState, ErrorState, PageHeader, PaymentBadge, Segmented, Spinner, StatusBadge } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDateLong, plural, relativeDay } from '../../lib/format';
import { NEXT_ACTION } from '../../lib/statuses';

const RANGES = [
    { value: 7, label: '7 dias' },
    { value: 14, label: '14 dias' },
    { value: 30, label: '30 dias' },
];

function DayGroup({ group, onAdvance, onOpen, busyCode }) {
    const relative = relativeDay(group.date);

    return (
        <section className="card overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-blush/60 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl first-letter:uppercase">{formatDateLong(group.date)}</h2>
                    {group.overdue && <span className="rounded-full bg-danger px-2.5 py-0.5 text-xs font-semibold text-white">Atrasado</span>}
                    {relative && <span className="tag">{relative}</span>}
                </div>
                <p className="text-sm text-caramel">
                    {plural(group.orders_count, 'pedido', 'pedidos')}, {plural(group.units, 'potinho', 'potinhos')}
                </p>
            </header>

            <div className="grid gap-0 md:grid-cols-[15rem_1fr]">
                <div className="border-b border-line p-5 md:border-r md:border-b-0">
                    <h3 className="mb-3 text-base font-semibold">Lista de produção</h3>
                    <ul className="space-y-2">
                        {group.totals.map((flavor) => (
                            <li key={flavor.name} className="flex items-baseline justify-between gap-3">
                                <span className="text-[0.95rem]">{flavor.name}</span>
                                <span className="font-display text-xl tabular-nums">{flavor.quantity}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <ul className="divide-y divide-line">
                    {group.orders.map((order) => {
                        const next = NEXT_ACTION[order.status];

                        return (
                            <li key={order.code} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <button type="button" onClick={() => onOpen(order)} className="min-w-0 flex-1 cursor-pointer text-left">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <span className="font-display text-lg">{order.code}</span>
                                        <StatusBadge status={order.status} />
                                        <PaymentBadge status={order.payment_status} label={order.payment_status_label} />
                                    </span>
                                    <span className="mt-1 block text-[0.95rem]">{order.customer.name}</span>
                                    <span className="block text-sm text-caramel">
                                        {order.items.map((item) => `${item.quantity}× ${item.product_name}`).join(', ')}
                                    </span>
                                    <span className="mt-1 flex items-center gap-1.5 text-sm text-caramel">
                                        <MapPin className="size-3.5" aria-hidden="true" />
                                        {order.address ? `Entrega em ${order.address.neighborhood}` : 'Retirada'}
                                    </span>
                                </button>

                                {next && (
                                    <Button size="sm" loading={busyCode === order.code} onClick={() => onAdvance(order, next)}>
                                        {next.label}
                                    </Button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}

export default function ProductionPage() {
    const { toast } = useToast();
    const [days, setDays] = useState(14);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [selected, setSelected] = useState(null);
    const [busyCode, setBusyCode] = useState(null);

    const load = useCallback(() => {
        setError(null);
        api.get(`/admin/production?days=${days}`).then(setData).catch(setError);
    }, [days]);

    useEffect(load, [load]);

    const advance = async (order, next) => {
        setBusyCode(order.code);

        try {
            await api.patch(`/admin/orders/${order.code}/status`, { status: next.status });
            toast(`${order.code}: ${next.label.toLowerCase()}.`);
            load();
        } catch (err) {
            toast(err.errors?.status?.[0] || err.message, 'error');
        } finally {
            setBusyCode(null);
        }
    };

    if (error) {
        return <ErrorState error={error} onRetry={load} />;
    }

    return (
        <>
            <PageHeader title="Encomendas para fazer" action={<Segmented label="Período" value={days} onChange={setDays} options={RANGES} />}>
                Pedidos que ainda não ficaram prontos, separados por data de entrega.
            </PageHeader>

            {!data ? (
                <Spinner />
            ) : data.groups.length === 0 ? (
                <EmptyState icon={ChefHat} title="Nada para fazer por enquanto">
                    Quando entrar uma encomenda nova, ela aparece aqui.
                </EmptyState>
            ) : (
                <>
                    <p className="mb-5 text-caramel">
                        {plural(data.summary.orders, 'pedido', 'pedidos')} e {plural(data.summary.units, 'potinho', 'potinhos')} para produzir.
                    </p>
                    <div className="space-y-6">
                        {data.groups.map((group) => (
                            <DayGroup key={group.date} group={group} onAdvance={advance} onOpen={setSelected} busyCode={busyCode} />
                        ))}
                    </div>
                </>
            )}

            <OrderDetailModal
                order={selected}
                onClose={() => setSelected(null)}
                onChanged={() => {
                    setSelected(null);
                    load();
                }}
            />
        </>
    );
}

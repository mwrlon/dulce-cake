import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Alert, Button, Modal, PaymentBadge, StatusBadge } from './ui';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatDate, formatDateTime, maskPhone, money, whatsappLink } from '../lib/format';
import { NEXT_ACTION } from '../lib/statuses';

/** Detalhes de um pedido no painel, com as ações do(a) dono(a). */
export default function OrderDetailModal({ order, onClose, onChanged }) {
    const { toast } = useToast();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    if (!order) {
        return <Modal open={false} onClose={onClose} title="" />;
    }

    const next = NEXT_ACTION[order.status];
    const canCancel = order.status !== 'delivered' && order.status !== 'cancelled';
    const link = whatsappLink(order.customer.phone, `Olá ${order.customer.name.split(' ')[0]}! Sobre o seu pedido ${order.code} na Dulce Cake.`);

    const run = async (request, success) => {
        setBusy(true);
        setError(null);

        try {
            const updated = await request();
            toast(success);
            onChanged(updated);
        } catch (err) {
            setError(err.errors?.status?.[0] || err.message);
        } finally {
            setBusy(false);
        }
    };

    const setStatus = (status, success) =>
        run(() => api.patch(`/admin/orders/${order.code}/status`, { status }), success);

    const togglePayment = () =>
        run(
            () => api.patch(`/admin/orders/${order.code}/payment`, { payment_status: order.payment_status === 'paid' ? 'unpaid' : 'paid' }),
            order.payment_status === 'paid' ? 'Pagamento marcado como pendente.' : 'Pagamento confirmado.',
        );

    return (
        <Modal open onClose={onClose} title={`Pedido ${order.code}`} size="lg">
            {error && <Alert className="mb-4">{error}</Alert>}

            <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={order.status} />
                <PaymentBadge status={order.payment_status} label={order.payment_status_label} />
                <span className="text-sm text-caramel">Feito em {formatDateTime(order.created_at)}</span>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <section>
                    <h3 className="text-lg">Cliente</h3>
                    <p className="mt-1">{order.customer.name}</p>
                    <p className="text-sm text-caramel">{maskPhone(order.customer.phone)}</p>
                    {link && (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-deep hover:underline">
                            <MessageCircle className="size-4" aria-hidden="true" />
                            Chamar no WhatsApp
                        </a>
                    )}
                </section>

                <section>
                    <h3 className="text-lg">{order.delivery_type_label}</h3>
                    <p className="mt-1 first-letter:uppercase">{formatDate(order.delivery_date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                    {order.address && (
                        <p className="text-sm text-caramel">
                            {order.address.street}, {order.address.number}
                            {order.address.complement ? ` (${order.address.complement})` : ''}
                            <br />
                            {order.address.neighborhood}
                            {order.address.reference ? ` — ${order.address.reference}` : ''}
                        </p>
                    )}
                </section>
            </div>

            <section className="mt-5">
                <h3 className="text-lg">Itens</h3>
                <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                    {order.items.map((item) => (
                        <li key={item.product_name} className="flex justify-between gap-3 px-4 py-2.5">
                            <span>
                                {item.quantity}× {item.product_name}
                            </span>
                            <span className="whitespace-nowrap text-caramel">{money(item.line_total_cents)}</span>
                        </li>
                    ))}
                    {order.delivery_fee_cents > 0 && (
                        <li className="flex justify-between px-4 py-2.5 text-caramel">
                            <span>Taxa de entrega</span>
                            <span>{money(order.delivery_fee_cents)}</span>
                        </li>
                    )}
                    <li className="flex items-baseline justify-between px-4 py-3">
                        <span className="font-medium">Total</span>
                        <span className="font-display text-2xl">{money(order.total_cents)}</span>
                    </li>
                </ul>
            </section>

            <p className="mt-4 text-sm text-caramel">
                Pagamento: {order.payment_method_label}
                {order.change_for_cents ? ` (troco para ${money(order.change_for_cents)})` : ''}
            </p>
            {order.notes && (
                <p className="mt-2 rounded-xl bg-blush px-4 py-3 text-sm">
                    <strong>Observações:</strong> {order.notes}
                </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2">
                {order.status !== 'cancelled' && (
                    <Button variant="secondary" loading={busy} onClick={togglePayment}>
                        {order.payment_status === 'paid' ? 'Marcar como não pago' : 'Confirmar pagamento'}
                    </Button>
                )}
                {canCancel && (
                    <Button variant="danger" loading={busy} onClick={() => setStatus('cancelled', 'Pedido cancelado.')}>
                        Cancelar pedido
                    </Button>
                )}
                {next && (
                    <Button loading={busy} onClick={() => setStatus(next.status, `${next.label}: feito.`)}>
                        {next.label}
                    </Button>
                )}
            </div>
        </Modal>
    );
}

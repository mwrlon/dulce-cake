import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Check, Copy, MessageCircle, PartyPopper } from 'lucide-react';
import { Alert, Button, ConfirmModal, ErrorState, PaymentBadge, Spinner, StatusBadge } from '../components/ui';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatDate, formatDateTime, money, whatsappLink } from '../lib/format';
import { STATUS, STATUS_FLOW } from '../lib/statuses';

function Timeline({ status }) {
    if (status === 'cancelled') {
        return null;
    }

    const current = STATUS_FLOW.indexOf(status);

    return (
        <ol className="grid grid-cols-5 gap-1" aria-label="Andamento do pedido">
            {STATUS_FLOW.map((step, index) => {
                const done = index <= current;

                return (
                    <li key={step} className="flex flex-col items-center gap-2 text-center" aria-current={index === current ? 'step' : undefined}>
                        <span
                            className={`grid size-8 place-items-center rounded-full border-2 transition ${
                                done ? 'border-terracotta bg-terracotta text-white' : 'border-line bg-vanilla text-transparent'
                            }`}
                        >
                            <Check className="size-4" aria-hidden="true" />
                        </span>
                        <span className={`text-xs leading-tight sm:text-sm ${index === current ? 'font-semibold text-cocoa' : 'text-caramel'}`}>
                            {STATUS[step].label}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

export default function OrderPage() {
    const { code } = useParams();
    const location = useLocation();
    const { shop } = useShop();
    const { toast } = useToast();

    const [order, setOrder] = useState(null);
    const [error, setError] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [busy, setBusy] = useState(false);

    const load = useCallback(() => {
        setError(null);
        api.get(`/orders/${encodeURIComponent(code)}`).then(setOrder).catch(setError);
    }, [code]);

    useEffect(load, [load]);

    const copyPix = async () => {
        try {
            await navigator.clipboard.writeText(order.pix_key);
            toast('Chave Pix copiada.');
        } catch {
            toast('Não deu para copiar. Selecione a chave e copie manualmente.', 'error');
        }
    };

    const cancel = async () => {
        setBusy(true);

        try {
            setOrder(await api.post(`/orders/${encodeURIComponent(code)}/cancel`));
            toast('Pedido cancelado.');
        } catch (err) {
            toast(err.errors?.status?.[0] || err.message, 'error');
        } finally {
            setBusy(false);
            setConfirmOpen(false);
        }
    };

    if (error) {
        return <ErrorState error={error} onRetry={error.status === 404 ? undefined : load} />;
    }

    if (!order) {
        return <Spinner />;
    }

    const whats = whatsappLink(shop?.whatsapp, `Olá! Sobre o pedido ${order.code}.`);
    const fresh = location.state?.fresh;

    return (
        <div className="container-page max-w-3xl py-10 sm:py-14">
            {fresh && (
                <div className="mb-8 flex items-start gap-4 rounded-2xl bg-blush p-5 sm:p-6">
                    <PartyPopper className="mt-1 size-7 shrink-0 text-terracotta" aria-hidden="true" />
                    <div>
                        <h1 className="text-2xl">Pedido recebido!</h1>
                        <p className="mt-1 text-caramel">
                            A confeitaria vai confirmar sua encomenda em breve. Guarde o código <strong className="text-cocoa">{order.code}</strong>.
                        </p>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    {!fresh && <h1 className="text-3xl">Pedido {order.code}</h1>}
                    {fresh && <p className="font-display text-2xl">Pedido {order.code}</p>}
                    <p className="mt-1 text-sm text-caramel">Feito em {formatDateTime(order.created_at)}</p>
                </div>
                <div className="flex gap-2">
                    <StatusBadge status={order.status} />
                    <PaymentBadge status={order.payment_status} label={order.payment_status_label} />
                </div>
            </div>

            {order.status === 'cancelled' ? (
                <Alert tone="info" className="mt-6">
                    Este pedido foi cancelado.
                </Alert>
            ) : (
                <div className="card mt-6 p-5 sm:p-6">
                    <Timeline status={order.status} />
                </div>
            )}

            {order.pix_key && (
                <div className="card mt-6 border-strawberry p-5 sm:p-6">
                    <h2 className="text-xl">Pague com Pix</h2>
                    <p className="mt-1 text-sm text-caramel">
                        Faça o Pix de {money(order.total_cents)} para a chave abaixo. A confeitaria confirma o pagamento no painel.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-blush p-3 pl-4">
                        <code className="min-w-0 flex-1 font-mono text-sm break-all select-all">{order.pix_key}</code>
                        <Button size="sm" variant="secondary" onClick={copyPix}>
                            <Copy className="size-4" aria-hidden="true" />
                            Copiar
                        </Button>
                    </div>
                </div>
            )}

            <div className="card mt-6 divide-y divide-line">
                <section className="p-5 sm:p-6">
                    <h2 className="text-xl">Itens</h2>
                    <ul className="mt-3 space-y-2">
                        {order.items.map((item) => (
                            <li key={item.product_name} className="flex justify-between gap-3">
                                <span>
                                    {item.quantity}× {item.product_name}
                                </span>
                                <span className="whitespace-nowrap">{money(item.line_total_cents)}</span>
                            </li>
                        ))}
                    </ul>
                    <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[0.95rem]">
                        <div className="flex justify-between">
                            <dt className="text-caramel">Subtotal</dt>
                            <dd>{money(order.subtotal_cents)}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-caramel">Entrega</dt>
                            <dd>{order.delivery_fee_cents ? money(order.delivery_fee_cents) : 'Grátis'}</dd>
                        </div>
                        <div className="flex items-baseline justify-between pt-1">
                            <dt className="font-medium">Total</dt>
                            <dd className="font-display text-2xl">{money(order.total_cents)}</dd>
                        </div>
                    </dl>
                </section>

                <section className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
                    <div>
                        <h2 className="text-lg">{order.delivery_type === 'delivery' ? 'Entrega' : 'Retirada'}</h2>
                        <p className="mt-1 first-letter:uppercase">{formatDate(order.delivery_date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                        {order.address ? (
                            <p className="mt-1 text-sm text-caramel">
                                {order.address.street}, {order.address.number}
                                {order.address.complement ? ` (${order.address.complement})` : ''}
                                <br />
                                {order.address.neighborhood}
                                {order.address.reference ? ` — ${order.address.reference}` : ''}
                            </p>
                        ) : (
                            shop?.pickup_address && <p className="mt-1 text-sm text-caramel">{shop.pickup_address}</p>
                        )}
                    </div>
                    <div>
                        <h2 className="text-lg">Pagamento</h2>
                        <p className="mt-1">{order.payment_method_label}</p>
                        {order.change_for_cents && <p className="mt-1 text-sm text-caramel">Troco para {money(order.change_for_cents)}</p>}
                    </div>
                    {order.notes && (
                        <div className="sm:col-span-2">
                            <h2 className="text-lg">Observações</h2>
                            <p className="mt-1 text-caramel">{order.notes}</p>
                        </div>
                    )}
                </section>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/meus-pedidos" className="btn btn-secondary">
                    Meus pedidos
                </Link>
                {whats && (
                    <a href={whats} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                        <MessageCircle className="size-4" aria-hidden="true" />
                        Falar sobre este pedido
                    </a>
                )}
                {order.can_cancel && (
                    <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                        Cancelar pedido
                    </Button>
                )}
            </div>

            <ConfirmModal
                open={confirmOpen}
                title="Cancelar este pedido?"
                confirmLabel="Cancelar pedido"
                loading={busy}
                onConfirm={cancel}
                onClose={() => setConfirmOpen(false)}
            >
                Você só consegue cancelar enquanto a confeitaria ainda não confirmou. Essa ação não pode ser desfeita.
            </ConfirmModal>
        </div>
    );
}

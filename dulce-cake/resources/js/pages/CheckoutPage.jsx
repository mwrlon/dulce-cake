import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Banknote, CreditCard, QrCode, Store, Truck } from 'lucide-react';
import { Alert, Button, SelectField, Spinner, TextAreaField, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useShop } from '../context/ShopContext';
import { api, fieldError, generalError } from '../lib/api';
import { formatDate, maskPhone, money, parseMoney } from '../lib/format';

const FIELDS = [
    'delivery_type', 'neighborhood_id', 'street', 'number', 'complement', 'reference',
    'delivery_date', 'payment_method', 'change_for_cents', 'phone', 'notes',
];

const paymentOptions = [
    { value: 'pix', label: 'Pix', icon: QrCode },
    { value: 'cash', label: 'Dinheiro', icon: Banknote },
    { value: 'card', label: 'Cartão', icon: CreditCard },
];

function Choice({ checked, onChange, icon: Icon, title, text, name, value }) {
    return (
        <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-terracotta-deep ${
                checked ? 'border-terracotta bg-blush' : 'border-line bg-vanilla hover:border-strawberry'
            }`}
        >
            <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
            <Icon className={`mt-0.5 size-5 shrink-0 ${checked ? 'text-terracotta' : 'text-caramel'}`} aria-hidden="true" />
            <span>
                <span className="block font-semibold">{title}</span>
                {text && <span className="block text-sm text-caramel">{text}</span>}
            </span>
        </label>
    );
}

export default function CheckoutPage() {
    const { user } = useAuth();
    const cart = useCart();
    const { shop, loading } = useShop();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        delivery_type: 'delivery',
        neighborhood_id: '',
        street: '',
        number: '',
        complement: '',
        reference: '',
        delivery_date: '',
        payment_method: 'pix',
        change: '',
        phone: maskPhone(user?.phone ?? ''),
        notes: '',
    });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const neighborhood = useMemo(
        () => shop?.neighborhoods.find((item) => String(item.id) === String(form.neighborhood_id)),
        [shop, form.neighborhood_id],
    );

    if (loading || !shop) {
        return <Spinner />;
    }

    if (cart.lines.length === 0) {
        return <Navigate to="/carrinho" replace />;
    }

    const isDelivery = form.delivery_type === 'delivery';
    const feeCents = isDelivery ? neighborhood?.fee_cents ?? 0 : 0;
    const totalCents = cart.subtotalCents + feeCents;
    const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);

        const payload = {
            // Só ids e quantidades: o servidor calcula preços, taxa e total.
            items: cart.lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
            delivery_type: form.delivery_type,
            delivery_date: form.delivery_date,
            payment_method: form.payment_method,
            phone: form.phone,
            notes: form.notes.trim() || null,
        };

        if (isDelivery) {
            Object.assign(payload, {
                neighborhood_id: form.neighborhood_id ? Number(form.neighborhood_id) : null,
                street: form.street.trim(),
                number: form.number.trim(),
                complement: form.complement.trim() || null,
                reference: form.reference.trim() || null,
            });
        }

        if (form.payment_method === 'cash' && form.change.trim() !== '') {
            const cents = parseMoney(form.change);

            if (cents === null) {
                setBusy(false);
                setError({ message: 'Revise o valor do troco.', errors: { change_for_cents: ['Informe um valor como 50,00.'] } });

                return;
            }

            payload.change_for_cents = cents;
        }

        try {
            const order = await api.post('/orders', payload);
            cart.clear();
            navigate(`/pedido/${order.code}`, { replace: true, state: { fresh: true } });
        } catch (err) {
            setError(err);
            setBusy(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const message = generalError(error, FIELDS);
    const changeError = fieldError(error, 'change_for_cents');

    return (
        <div className="container-page py-10 sm:py-14">
            <h1 className="mb-8 text-3xl sm:text-4xl">Finalizar pedido</h1>

            {message && <Alert className="mb-6">{message}</Alert>}

            <form onSubmit={submit} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
                <div className="space-y-6">
                    <section className="card p-5 sm:p-6">
                        <h2 className="text-xl">Como você quer receber?</h2>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <Choice
                                name="delivery_type" value="delivery" icon={Truck} title="Entrega"
                                text="Levamos até o seu endereço"
                                checked={isDelivery} onChange={set('delivery_type')}
                            />
                            <Choice
                                name="delivery_type" value="pickup" icon={Store} title="Retirada"
                                text={shop.pickup_address ? shop.pickup_address : 'Você busca com a gente, sem taxa'}
                                checked={!isDelivery} onChange={set('delivery_type')}
                            />
                        </div>

                        {isDelivery && (
                            <div className="mt-5 grid gap-4 sm:grid-cols-6">
                                <div className="sm:col-span-6">
                                    <SelectField
                                        label="Bairro"
                                        value={form.neighborhood_id}
                                        onChange={set('neighborhood_id')}
                                        error={fieldError(error, 'neighborhood_id')}
                                    >
                                        <option value="">Escolha o bairro</option>
                                        {shop.neighborhoods.map((item) => (
                                            <option key={item.id} value={item.id}>
                                                {item.name} (taxa {money(item.fee_cents)})
                                            </option>
                                        ))}
                                    </SelectField>
                                    {shop.neighborhoods.length === 0 && (
                                        <p className="mt-2 text-sm text-danger">
                                            Nenhum bairro está atendido por enquanto. Escolha a retirada.
                                        </p>
                                    )}
                                </div>
                                <div className="sm:col-span-4">
                                    <TextField label="Rua" autoComplete="address-line1" value={form.street} onChange={set('street')} error={fieldError(error, 'street')} maxLength={160} />
                                </div>
                                <div className="sm:col-span-2">
                                    <TextField label="Número" value={form.number} onChange={set('number')} error={fieldError(error, 'number')} maxLength={20} />
                                </div>
                                <div className="sm:col-span-3">
                                    <TextField label="Complemento (opcional)" value={form.complement} onChange={set('complement')} error={fieldError(error, 'complement')} maxLength={80} />
                                </div>
                                <div className="sm:col-span-3">
                                    <TextField label="Ponto de referência (opcional)" value={form.reference} onChange={set('reference')} error={fieldError(error, 'reference')} maxLength={160} />
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="card p-5 sm:p-6">
                        <h2 className="text-xl">Para quando?</h2>
                        <div className="mt-4 max-w-xs">
                            <TextField
                                label="Data da entrega ou retirada"
                                type="date"
                                min={shop.earliest_date}
                                max={shop.latest_date}
                                value={form.delivery_date}
                                onChange={set('delivery_date')}
                                error={fieldError(error, 'delivery_date')}
                                hint={`A partir de ${formatDate(shop.earliest_date, { day: 'numeric', month: 'long' })}.`}
                            />
                        </div>
                    </section>

                    <section className="card p-5 sm:p-6">
                        <h2 className="text-xl">Pagamento</h2>
                        <p className="mt-1 text-sm text-caramel">O pagamento é feito direto com a confeitaria, sem cobrança no site.</p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                            {paymentOptions.map(({ value, label, icon }) => (
                                <Choice
                                    key={value} name="payment_method" value={value} icon={icon} title={label}
                                    checked={form.payment_method === value} onChange={set('payment_method')}
                                />
                            ))}
                        </div>

                        {form.payment_method === 'pix' && (
                            <p className="mt-4 text-sm text-caramel">Depois de finalizar, mostramos a chave Pix para você pagar.</p>
                        )}
                        {form.payment_method === 'cash' && (
                            <div className="mt-4 max-w-xs">
                                <TextField
                                    label="Precisa de troco para quanto? (opcional)"
                                    inputMode="decimal"
                                    placeholder="50,00"
                                    value={form.change}
                                    onChange={set('change')}
                                    error={changeError}
                                />
                            </div>
                        )}
                    </section>

                    <section className="card space-y-4 p-5 sm:p-6">
                        <h2 className="text-xl">Contato</h2>
                        <div className="max-w-xs">
                            <TextField
                                label="Celular com DDD"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                value={form.phone}
                                onChange={(event) => setForm((current) => ({ ...current, phone: maskPhone(event.target.value) }))}
                                error={fieldError(error, 'phone')}
                            />
                        </div>
                        <TextAreaField
                            label="Observações (opcional)"
                            placeholder="Ex.: é para um aniversário, sem nozes, tocar o interfone..."
                            value={form.notes}
                            onChange={set('notes')}
                            error={fieldError(error, 'notes')}
                            maxLength={500}
                        />
                    </section>
                </div>

                <aside className="card p-5 lg:sticky lg:top-24">
                    <h2 className="text-xl">Seu pedido</h2>

                    <ul className="mt-4 space-y-2 text-[0.95rem]">
                        {cart.lines.map(({ product, quantity, totalCents: line }) => (
                            <li key={product.id} className="flex justify-between gap-3">
                                <span>
                                    {quantity}× {product.name}
                                </span>
                                <span className="whitespace-nowrap">{money(line)}</span>
                            </li>
                        ))}
                    </ul>

                    <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[0.95rem]">
                        <div className="flex justify-between">
                            <dt className="text-caramel">Subtotal</dt>
                            <dd>{money(cart.subtotalCents)}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-caramel">Entrega</dt>
                            <dd>{!isDelivery ? 'Grátis' : neighborhood ? money(feeCents) : 'Escolha o bairro'}</dd>
                        </div>
                    </dl>

                    <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
                        <span className="font-medium">Total</span>
                        <span className="font-display text-3xl">{money(totalCents)}</span>
                    </div>

                    <Button type="submit" loading={busy} className="mt-5 w-full py-3 text-base">
                        Finalizar pedido
                    </Button>
                    <Link to="/carrinho" className="mt-4 block text-center text-sm font-medium text-terracotta-deep hover:underline">
                        Voltar ao carrinho
                    </Link>
                </aside>
            </form>
        </div>
    );
}

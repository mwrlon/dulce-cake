import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { ProductThumb } from '../components/ProductCard';
import { Alert, Button, EmptyState, PageHeader, QtyStepper, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useShop } from '../context/ShopContext';
import { money, plural } from '../lib/format';

export default function CartPage() {
    const cart = useCart();
    const { shop, loading } = useShop();
    const { user } = useAuth();
    const navigate = useNavigate();

    if (loading) {
        return <Spinner />;
    }

    if (cart.lines.length === 0) {
        return (
            <EmptyState
                icon={ShoppingBag}
                title="Seu pedido está vazio"
                action={
                    <Link to="/cardapio" className="btn btn-primary">
                        Escolher sabores
                    </Link>
                }
            >
                Adicione alguns bolos de pote do cardápio para começar.
            </EmptyState>
        );
    }

    const closed = shop && !shop.is_open;

    return (
        <div className="container-page py-10 sm:py-14">
            <PageHeader title="Meu pedido">{plural(cart.count, 'potinho', 'potinhos')} no pedido.</PageHeader>

            <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
                <ul className="card divide-y divide-line">
                    {cart.lines.map(({ product, quantity, totalCents }) => (
                        <li key={product.id} className="flex gap-4 p-4 sm:p-5">
                            <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-blush sm:size-24">
                                <ProductThumb product={product} className="h-[86%]" />
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col gap-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h2 className="text-lg leading-snug">{product.name}</h2>
                                        <p className="text-sm text-caramel">{money(product.price_cents)} cada</p>
                                    </div>
                                    <p className="font-display text-lg whitespace-nowrap">{money(totalCents)}</p>
                                </div>

                                <div className="flex items-center justify-between">
                                    <QtyStepper
                                        value={quantity}
                                        max={cart.maxQty}
                                        min={1}
                                        label={`Quantidade de ${product.name}`}
                                        onChange={(value) => cart.setQty(product.id, value)}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => cart.remove(product.id)}
                                        className="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-caramel hover:bg-blush hover:text-danger"
                                    >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                        Remover
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>

                <aside className="card p-5 lg:sticky lg:top-24">
                    <h2 className="text-xl">Resumo</h2>

                    <dl className="mt-4 space-y-2.5 text-[0.95rem]">
                        <div className="flex justify-between">
                            <dt className="text-caramel">Subtotal</dt>
                            <dd>{money(cart.subtotalCents)}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-caramel">Entrega</dt>
                            <dd className="text-caramel">Calculada no próximo passo</dd>
                        </div>
                    </dl>

                    <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
                        <span className="font-medium">Total parcial</span>
                        <span className="font-display text-2xl">{money(cart.subtotalCents)}</span>
                    </div>

                    {closed && (
                        <Alert tone="info" className="mt-4">
                            Não estamos recebendo encomendas agora. Seu carrinho fica salvo.
                        </Alert>
                    )}

                    <Button
                        className="mt-5 w-full py-3 text-base"
                        disabled={closed}
                        onClick={() => navigate(user ? '/finalizar' : '/entrar?next=%2Ffinalizar')}
                    >
                        Finalizar pedido
                    </Button>

                    {!user && (
                        <p className="mt-3 text-center text-sm text-caramel">
                            Você vai entrar ou criar uma conta antes de finalizar.
                        </p>
                    )}

                    <Link to="/cardapio" className="mt-4 block text-center text-sm font-medium text-terracotta-deep hover:underline">
                        Continuar escolhendo
                    </Link>
                </aside>
            </div>
        </div>
    );
}

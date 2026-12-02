import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CakeSlice, ShoppingBag } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui';
import { useCart } from '../context/CartContext';
import { useShop } from '../context/ShopContext';
import { money, plural } from '../lib/format';

export default function MenuPage() {
    const { products, loading, error, reload } = useShop();
    const cart = useCart();
    const [category, setCategory] = useState('all');

    const categories = useMemo(() => [...new Set(products.map((product) => product.category))], [products]);
    const visible = category === 'all' ? products : products.filter((product) => product.category === category);

    return (
        <div className="container-page py-10 pb-28 sm:py-14">
            <PageHeader title="Cardápio">
                Todos os bolos de pote são feitos na hora da sua encomenda. Escolha seus favoritos e adicione ao pedido.
            </PageHeader>

            {loading ? (
                <Spinner />
            ) : error ? (
                <ErrorState error={error} onRetry={reload} />
            ) : products.length === 0 ? (
                <EmptyState icon={CakeSlice} title="O cardápio está sendo preparado">
                    Ainda não há sabores disponíveis. Volte em breve!
                </EmptyState>
            ) : (
                <>
                    {categories.length > 1 && (
                        <div role="group" aria-label="Filtrar por categoria" className="mb-8 flex flex-wrap gap-2">
                            {['all', ...categories].map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => setCategory(item)}
                                    aria-pressed={category === item}
                                    className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                                        category === item
                                            ? 'border-terracotta bg-terracotta text-white'
                                            : 'border-line bg-vanilla text-caramel hover:border-strawberry hover:text-cocoa'
                                    }`}
                                >
                                    {item === 'all' ? 'Todos' : item}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {visible.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </>
            )}

            {cart.count > 0 && (
                <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
                    <Link
                        to="/carrinho"
                        className="btn btn-primary w-full max-w-md justify-between px-6 py-3.5 text-base shadow-xl"
                    >
                        <span className="flex items-center gap-2">
                            <ShoppingBag className="size-5" aria-hidden="true" />
                            Ver meu pedido ({plural(cart.count, 'potinho', 'potinhos')})
                        </span>
                        <span>{money(cart.subtotalCents)}</span>
                    </Link>
                </div>
            )}
        </div>
    );
}

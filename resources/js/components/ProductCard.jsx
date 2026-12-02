import { Plus } from 'lucide-react';
import JarArt from './JarArt';
import { Button, QtyStepper } from './ui';
import { useCart } from '../context/CartContext';
import { useShop } from '../context/ShopContext';
import { money } from '../lib/format';

export function ProductThumb({ product, className = '' }) {
    return product.image_url ? (
        <img src={product.image_url} alt={product.name} loading="lazy" className={`size-full object-cover ${className}`} />
    ) : (
        <JarArt name={product.name} className={`h-full w-auto ${className}`} />
    );
}

export default function ProductCard({ product }) {
    const cart = useCart();
    const { shop } = useShop();
    const quantity = cart.quantityOf(product.id);
    const closed = shop && !shop.is_open;

    return (
        <article className="card @container flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
            <div className="grid h-52 place-items-center bg-blush">
                {product.image_url ? (
                    <img src={product.image_url} alt={product.name} loading="lazy" className="size-full object-cover" />
                ) : (
                    <JarArt name={product.name} className="h-44 w-auto" />
                )}
            </div>

            <div className="flex flex-1 flex-col p-5">
                <span className="tag self-start">{product.category}</span>
                <h3 className="mt-3 text-xl leading-snug">{product.name}</h3>

                {product.description && <p className="mt-2 text-[0.95rem] leading-relaxed">{product.description}</p>}
                {product.ingredients && <p className="mt-2 text-sm text-caramel">{product.ingredients}</p>}

                {/* Card estreito: preço em cima e ação embaixo. Card largo: lado a lado. */}
                <div className="mt-auto flex flex-col gap-3 pt-5 @xs:flex-row @xs:items-center @xs:justify-between">
                    <p className="font-display text-2xl">{money(product.price_cents)}</p>

                    {quantity > 0 ? (
                        <div className="self-start @xs:self-auto">
                            <QtyStepper
                                value={quantity}
                                max={cart.maxQty}
                                label={`Quantidade de ${product.name}`}
                                onChange={(value) => cart.setQty(product.id, value)}
                            />
                        </div>
                    ) : (
                        <Button size="sm" className="w-full whitespace-nowrap @xs:w-auto" disabled={closed} onClick={() => cart.add(product.id)}>
                            <Plus className="size-4" aria-hidden="true" />
                            Adicionar ao pedido
                        </Button>
                    )}
                </div>
            </div>
        </article>
    );
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useShop } from './ShopContext';

const CartContext = createContext(null);
const STORAGE_KEY = 'dulce.cart.v1';

// O carrinho guarda SÓ ids e quantidades. Preços e nomes vêm sempre do
// cardápio carregado do servidor; o total real é recalculado no servidor.
function readStored() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        const clean = {};

        Object.entries(raw).forEach(([id, qty]) => {
            const quantity = Number.parseInt(qty, 10);

            if (/^\d+$/.test(id) && quantity > 0 && quantity <= 99) {
                clean[id] = quantity;
            }
        });

        return clean;
    } catch {
        return {};
    }
}

export function CartProvider({ children }) {
    const { products, shop, loading } = useShop();
    const [items, setItems] = useState(readStored);

    const maxQty = shop?.max_quantity_per_item ?? 50;

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch {
            // Sem armazenamento disponível: o carrinho vale só nesta visita.
        }
    }, [items]);

    // Remove do carrinho o que saiu do cardápio.
    useEffect(() => {
        if (loading || products.length === 0) {
            return;
        }

        const available = new Set(products.map((p) => String(p.id)));

        setItems((current) => {
            const next = Object.fromEntries(Object.entries(current).filter(([id]) => available.has(id)));

            return Object.keys(next).length === Object.keys(current).length ? current : next;
        });
    }, [products, loading]);

    const setQty = useCallback(
        (id, quantity) => {
            setItems((current) => {
                const next = { ...current };
                const value = Math.min(Math.max(0, Math.floor(quantity)), maxQty);

                if (value <= 0) {
                    delete next[String(id)];
                } else {
                    next[String(id)] = value;
                }

                return next;
            });
        },
        [maxQty],
    );

    const add = useCallback((id) => setQty(id, (items[String(id)] || 0) + 1), [items, setQty]);
    const remove = useCallback((id) => setQty(id, 0), [setQty]);
    const clear = useCallback(() => setItems({}), []);

    const value = useMemo(() => {
        const lines = products
            .filter((product) => items[String(product.id)])
            .map((product) => {
                const quantity = items[String(product.id)];

                return { product, quantity, totalCents: product.price_cents * quantity };
            });

        return {
            lines,
            count: lines.reduce((sum, line) => sum + line.quantity, 0),
            subtotalCents: lines.reduce((sum, line) => sum + line.totalCents, 0),
            quantityOf: (id) => items[String(id)] || 0,
            maxQty,
            add,
            setQty,
            remove,
            clear,
        };
    }, [products, items, maxQty, add, setQty, remove, clear]);

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);

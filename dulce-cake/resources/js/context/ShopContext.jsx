import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const ShopContext = createContext(null);

export function ShopProvider({ children }) {
    const [shop, setShop] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const [shopData, productData] = await Promise.all([api.get('/shop'), api.get('/products')]);
            setShop(shopData);
            setProducts(productData.data);
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const value = useMemo(
        () => ({ shop, products, loading, error, reload: load }),
        [shop, products, loading, error, load],
    );

    return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export const useShop = () => useContext(ShopContext);

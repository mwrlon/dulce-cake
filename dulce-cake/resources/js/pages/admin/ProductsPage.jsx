import { useCallback, useEffect, useState } from 'react';
import { CakeSlice, Pencil, Plus, Trash2 } from 'lucide-react';
import { ProductThumb } from '../../components/ProductCard';
import { Alert, Button, ConfirmModal, EmptyState, ErrorState, Modal, PageHeader, Spinner, TextAreaField, TextField } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { api, fieldError, generalError } from '../../lib/api';
import { centsToInput, money, parseMoney } from '../../lib/format';
import { useShop } from '../../context/ShopContext';

const FIELDS = ['name', 'category', 'price_cents', 'description', 'ingredients', 'sort_order', 'image'];

function ProductForm({ product, categories, onSaved, onClose }) {
    const { toast } = useToast();
    const { reload } = useShop();
    const [form, setForm] = useState({
        name: product?.name ?? '',
        category: product?.category ?? categories[0] ?? 'Clássicos',
        price: product ? centsToInput(product.price_cents) : '',
        description: product?.description ?? '',
        ingredients: product?.ingredients ?? '',
        sort_order: product?.sort_order ?? 0,
        is_active: product?.is_active ?? true,
        remove_image: false,
    });
    const [file, setFile] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

    const submit = async (event) => {
        event.preventDefault();
        setError(null);

        const cents = parseMoney(form.price);

        if (cents === null) {
            setError({ message: '', errors: { price_cents: ['Informe o preço, por exemplo 14,00.'] } });

            return;
        }

        const body = new FormData();
        body.set('name', form.name.trim());
        body.set('category', form.category.trim());
        body.set('price_cents', String(cents));
        body.set('description', form.description.trim());
        body.set('ingredients', form.ingredients.trim());
        body.set('sort_order', String(form.sort_order || 0));
        body.set('is_active', form.is_active ? '1' : '0');
        if (file) {
            body.set('image', file);
        }
        if (form.remove_image) {
            body.set('remove_image', '1');
        }

        setBusy(true);

        try {
            const saved = await api.postForm(product ? `/admin/products/${product.id}` : '/admin/products', body);
            toast(product ? 'Sabor atualizado.' : 'Sabor criado.');
            reload();
            onSaved(saved);
        } catch (err) {
            setError(err);
            setBusy(false);
        }
    };

    const message = generalError(error, FIELDS);

    return (
        <form onSubmit={submit} noValidate className="space-y-4">
            {message && <Alert>{message}</Alert>}

            <TextField label="Nome do sabor" value={form.name} onChange={set('name')} error={fieldError(error, 'name')} maxLength={120} />

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <TextField label="Categoria" list="categorias" value={form.category} onChange={set('category')} error={fieldError(error, 'category')} maxLength={60} />
                    <datalist id="categorias">
                        {categories.map((item) => (
                            <option key={item} value={item} />
                        ))}
                    </datalist>
                </div>
                <TextField label="Preço (R$)" inputMode="decimal" placeholder="14,00" value={form.price} onChange={set('price')} error={fieldError(error, 'price_cents')} />
            </div>

            <TextAreaField label="Descrição" value={form.description} onChange={set('description')} error={fieldError(error, 'description')} maxLength={1000} />
            <TextField label="Ingredientes" value={form.ingredients} onChange={set('ingredients')} error={fieldError(error, 'ingredients')} maxLength={500} />

            <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Ordem no cardápio" type="number" min="0" max="9999" value={form.sort_order} onChange={set('sort_order')} error={fieldError(error, 'sort_order')} hint="Números menores aparecem primeiro." />
                <div>
                    <label htmlFor="foto" className="label">
                        Foto (opcional)
                    </label>
                    <input
                        id="foto"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                        className="input file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-blush file:px-3 file:py-1 file:text-sm file:font-medium"
                        aria-invalid={fieldError(error, 'image') ? 'true' : undefined}
                    />
                    <p className={`mt-1.5 text-sm ${fieldError(error, 'image') ? 'text-danger' : 'text-caramel'}`}>
                        {fieldError(error, 'image') || 'JPG, PNG ou WEBP, até 2 MB.'}
                    </p>
                </div>
            </div>

            {product?.image_url && !file && (
                <label className="flex cursor-pointer items-center gap-2 text-sm text-caramel">
                    <input type="checkbox" checked={form.remove_image} onChange={(e) => setForm({ ...form, remove_image: e.target.checked })} className="size-4 accent-terracotta" />
                    Remover a foto atual
                </label>
            )}

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-blush px-4 py-3">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="size-4 accent-terracotta" />
                <span>
                    <span className="block font-medium">Disponível no cardápio</span>
                    <span className="block text-sm text-caramel">Desmarque para esconder o sabor sem apagar.</span>
                </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={onClose}>
                    Cancelar
                </Button>
                <Button type="submit" loading={busy}>
                    {product ? 'Salvar alterações' : 'Criar sabor'}
                </Button>
            </div>
        </form>
    );
}

export default function ProductsPage() {
    const { toast } = useToast();
    const { reload } = useShop();
    const [products, setProducts] = useState(null);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(undefined); // undefined = fechado, null = novo
    const [removing, setRemoving] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(() => {
        setError(null);
        api.get('/admin/products').then((data) => setProducts(data.data)).catch(setError);
    }, []);

    useEffect(load, [load]);

    const remove = async () => {
        setBusy(true);

        try {
            await api.delete(`/admin/products/${removing.id}`);
            toast('Sabor removido do cardápio.');
            reload();
            load();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setBusy(false);
            setRemoving(null);
        }
    };

    const categories = [...new Set((products ?? []).map((product) => product.category))];

    return (
        <>
            <PageHeader
                title="Cardápio"
                action={
                    <Button onClick={() => setEditing(null)}>
                        <Plus className="size-4" aria-hidden="true" />
                        Novo sabor
                    </Button>
                }
            >
                Cadastre os sabores, ajuste preços e escolha o que aparece para os clientes.
            </PageHeader>

            {error ? (
                <ErrorState error={error} onRetry={load} />
            ) : !products ? (
                <Spinner />
            ) : products.length === 0 ? (
                <EmptyState icon={CakeSlice} title="Nenhum sabor cadastrado" action={<Button onClick={() => setEditing(null)}>Criar o primeiro sabor</Button>}>
                    Adicione os bolos de pote para eles aparecerem no site.
                </EmptyState>
            ) : (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {products.map((product) => (
                        <li key={product.id} className={`card flex gap-4 p-4 ${product.is_active ? '' : 'opacity-70'}`}>
                            <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-blush">
                                <ProductThumb product={product} className="h-[88%]" />
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-lg leading-snug">{product.name}</h2>
                                    <span className="font-display text-lg whitespace-nowrap">{money(product.price_cents)}</span>
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                    <span className="tag">{product.category}</span>
                                    {!product.is_active && <span className="text-xs font-semibold text-caramel">Escondido</span>}
                                </div>
                                <div className="mt-auto flex gap-1.5 pt-3">
                                    <Button size="sm" variant="secondary" onClick={() => setEditing(product)}>
                                        <Pencil className="size-3.5" aria-hidden="true" />
                                        Editar
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => setRemoving(product)} aria-label={`Remover ${product.name}`}>
                                        <Trash2 className="size-3.5" aria-hidden="true" />
                                    </Button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Editar sabor' : 'Novo sabor'} size="lg">
                {editing !== undefined && (
                    <ProductForm
                        product={editing}
                        categories={categories}
                        onClose={() => setEditing(undefined)}
                        onSaved={() => {
                            setEditing(undefined);
                            load();
                        }}
                    />
                )}
            </Modal>

            <ConfirmModal
                open={Boolean(removing)}
                title="Remover este sabor?"
                confirmLabel="Remover sabor"
                loading={busy}
                onConfirm={remove}
                onClose={() => setRemoving(null)}
            >
                {removing?.name} sai do cardápio. Os pedidos antigos continuam com o nome e o preço da época.
            </ConfirmModal>
        </>
    );
}

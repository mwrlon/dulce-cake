import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Truck } from 'lucide-react';
import { Alert, Button, ConfirmModal, EmptyState, ErrorState, Modal, PageHeader, Spinner, TextField } from '../../components/ui';
import { useShop } from '../../context/ShopContext';
import { useToast } from '../../context/ToastContext';
import { api, fieldError, generalError } from '../../lib/api';
import { centsToInput, money, parseMoney } from '../../lib/format';

function NeighborhoodForm({ item, onSaved, onClose }) {
    const { toast } = useToast();
    const { reload } = useShop();
    const [form, setForm] = useState({
        name: item?.name ?? '',
        fee: item ? centsToInput(item.fee_cents) : '',
        is_active: item?.is_active ?? true,
    });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setError(null);

        const cents = parseMoney(form.fee);

        if (cents === null) {
            setError({ message: '', errors: { fee_cents: ['Informe a taxa, por exemplo 7,00 (ou 0 para grátis).'] } });

            return;
        }

        const body = { name: form.name.trim(), fee_cents: cents, is_active: form.is_active };
        setBusy(true);

        try {
            if (item) {
                await api.put(`/admin/neighborhoods/${item.id}`, body);
            } else {
                await api.post('/admin/neighborhoods', body);
            }

            toast(item ? 'Bairro atualizado.' : 'Bairro adicionado.');
            reload();
            onSaved();
        } catch (err) {
            setError(err);
            setBusy(false);
        }
    };

    const message = generalError(error, ['name', 'fee_cents']);

    return (
        <form onSubmit={submit} noValidate className="space-y-4">
            {message && <Alert>{message}</Alert>}
            <TextField label="Nome do bairro" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fieldError(error, 'name')} maxLength={120} />
            <TextField label="Taxa de entrega (R$)" inputMode="decimal" placeholder="7,00" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} error={fieldError(error, 'fee_cents')} />
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-blush px-4 py-3">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="size-4 accent-terracotta" />
                <span>
                    <span className="block font-medium">Atendemos este bairro</span>
                    <span className="block text-sm text-caramel">Desmarque para pausar as entregas nele.</span>
                </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={onClose}>
                    Cancelar
                </Button>
                <Button type="submit" loading={busy}>
                    {item ? 'Salvar alterações' : 'Adicionar bairro'}
                </Button>
            </div>
        </form>
    );
}

export default function NeighborhoodsPage() {
    const { toast } = useToast();
    const { reload } = useShop();
    const [items, setItems] = useState(null);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(undefined);
    const [removing, setRemoving] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(() => {
        setError(null);
        api.get('/admin/neighborhoods').then((data) => setItems(data.data)).catch(setError);
    }, []);

    useEffect(load, [load]);

    const remove = async () => {
        setBusy(true);

        try {
            await api.delete(`/admin/neighborhoods/${removing.id}`);
            toast('Bairro removido.');
            reload();
            load();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setBusy(false);
            setRemoving(null);
        }
    };

    return (
        <>
            <PageHeader
                title="Entregas"
                action={
                    <Button onClick={() => setEditing(null)}>
                        <Plus className="size-4" aria-hidden="true" />
                        Novo bairro
                    </Button>
                }
            >
                Cadastre os bairros atendidos e a taxa de cada um. A taxa entra automaticamente no total do pedido.
            </PageHeader>

            {error ? (
                <ErrorState error={error} onRetry={load} />
            ) : !items ? (
                <Spinner />
            ) : items.length === 0 ? (
                <EmptyState icon={Truck} title="Nenhum bairro cadastrado" action={<Button onClick={() => setEditing(null)}>Adicionar bairro</Button>}>
                    Sem bairros, os clientes só conseguem escolher a retirada.
                </EmptyState>
            ) : (
                <div className="card overflow-hidden">
                    <ul className="divide-y divide-line">
                        {items.map((item) => (
                            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <div>
                                    <p className="font-medium">{item.name}</p>
                                    <p className="text-sm text-caramel">{item.is_active ? 'Atendido' : 'Entrega pausada'}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-display text-xl">{money(item.fee_cents)}</span>
                                    <Button size="sm" variant="secondary" onClick={() => setEditing(item)}>
                                        <Pencil className="size-3.5" aria-hidden="true" />
                                        Editar
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => setRemoving(item)} aria-label={`Remover ${item.name}`}>
                                        <Trash2 className="size-3.5" aria-hidden="true" />
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Editar bairro' : 'Novo bairro'}>
                {editing !== undefined && (
                    <NeighborhoodForm
                        item={editing}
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
                title="Remover este bairro?"
                confirmLabel="Remover bairro"
                loading={busy}
                onConfirm={remove}
                onClose={() => setRemoving(null)}
            >
                {removing?.name} deixa de aparecer na entrega. Pedidos antigos continuam com o bairro registrado.
            </ConfirmModal>
        </>
    );
}

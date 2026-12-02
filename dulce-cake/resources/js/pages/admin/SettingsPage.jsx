import { useEffect, useState } from 'react';
import { Alert, Button, ErrorState, PageHeader, Spinner, TextField } from '../../components/ui';
import { useShop } from '../../context/ShopContext';
import { useToast } from '../../context/ToastContext';
import { api, fieldError, generalError } from '../../lib/api';
import { maskPhone } from '../../lib/format';

const FIELDS = ['store_name', 'shop_open', 'min_lead_days', 'pickup_address', 'pix_key', 'whatsapp'];

export default function SettingsPage() {
    const { toast } = useToast();
    const { reload } = useShop();
    const [form, setForm] = useState(null);
    const [loadError, setLoadError] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.get('/admin/settings')
            .then((data) => setForm({ ...data, whatsapp: maskPhone(data.whatsapp.replace(/^55(?=\d{10,11}$)/, '')) }))
            .catch(setLoadError);
    }, []);

    if (loadError) {
        return <ErrorState error={loadError} />;
    }

    if (!form) {
        return <Spinner />;
    }

    const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            await api.put('/admin/settings', {
                store_name: form.store_name.trim(),
                shop_open: form.shop_open,
                min_lead_days: Number(form.min_lead_days),
                pickup_address: form.pickup_address.trim() || null,
                pix_key: form.pix_key.trim() || null,
                whatsapp: form.whatsapp,
            });
            toast('Configurações salvas.');
            reload();
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    };

    const message = generalError(error, FIELDS);

    return (
        <>
            <PageHeader title="Configurações">Ajuste como a loja recebe as encomendas.</PageHeader>

            <form onSubmit={submit} noValidate className="max-w-2xl space-y-6">
                {message && <Alert>{message}</Alert>}

                <section className="card space-y-4 p-5 sm:p-6">
                    <h2 className="text-xl">Recebimento de pedidos</h2>

                    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-blush px-4 py-3">
                        <span>
                            <span className="block font-medium">Estamos recebendo encomendas</span>
                            <span className="block text-sm text-caramel">Desligue para pausar novos pedidos (por exemplo, nas férias).</span>
                        </span>
                        <input
                            type="checkbox"
                            role="switch"
                            checked={form.shop_open}
                            onChange={(e) => setForm({ ...form, shop_open: e.target.checked })}
                            className="size-5 shrink-0 accent-terracotta"
                        />
                    </label>

                    <div className="max-w-xs">
                        <TextField
                            label="Antecedência mínima (dias)"
                            type="number" min="0" max="14"
                            value={form.min_lead_days}
                            onChange={set('min_lead_days')}
                            error={fieldError(error, 'min_lead_days')}
                            hint="Quantos dias antes o cliente precisa fazer a encomenda."
                        />
                    </div>
                </section>

                <section className="card space-y-4 p-5 sm:p-6">
                    <h2 className="text-xl">Contato e pagamento</h2>
                    <TextField label="Nome da loja" value={form.store_name} onChange={set('store_name')} error={fieldError(error, 'store_name')} maxLength={60} />
                    <TextField label="Endereço para retirada" value={form.pickup_address} onChange={set('pickup_address')} error={fieldError(error, 'pickup_address')} maxLength={255} hint="Aparece para quem escolher retirar o pedido." />
                    <TextField label="WhatsApp da confeitaria" type="tel" inputMode="tel" placeholder="(51) 99999-9999" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: maskPhone(e.target.value) })} error={fieldError(error, 'whatsapp')} />
                    <TextField label="Chave Pix" value={form.pix_key} onChange={set('pix_key')} error={fieldError(error, 'pix_key')} maxLength={140} hint="Aparece só para o cliente que escolheu pagar com Pix, depois de finalizar o pedido." />
                </section>

                <Button type="submit" loading={busy}>
                    Salvar configurações
                </Button>
            </form>
        </>
    );
}

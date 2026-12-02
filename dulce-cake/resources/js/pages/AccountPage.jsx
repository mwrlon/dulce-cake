import { useState } from 'react';
import { Alert, Button, PageHeader, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, fieldError, generalError } from '../lib/api';
import { maskPhone } from '../lib/format';

function ProfileForm() {
    const { user, setUser } = useAuth();
    const { toast } = useToast();
    const [form, setForm] = useState({ name: user.name, phone: maskPhone(user.phone ?? '') });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            const data = await api.put('/account', form);
            setUser(data.user);
            toast('Dados atualizados.');
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    };

    const message = generalError(error, ['name', 'phone']);

    return (
        <form onSubmit={submit} noValidate className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-xl">Seus dados</h2>
            {message && <Alert>{message}</Alert>}
            <TextField label="Nome completo" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fieldError(error, 'name')} maxLength={100} />
            <TextField label="E-mail" value={user.email} disabled hint="Para trocar o e-mail, fale com a confeitaria." readOnly />
            <TextField
                label="Celular com DDD" type="tel" inputMode="tel" autoComplete="tel"
                value={form.phone} onChange={(e) => setForm({ ...form, phone: maskPhone(e.target.value) })}
                error={fieldError(error, 'phone')}
            />
            <Button type="submit" loading={busy}>
                Salvar dados
            </Button>
        </form>
    );
}

function PasswordForm() {
    const { toast } = useToast();
    const empty = { current_password: '', password: '', password_confirmation: '' };
    const [form, setForm] = useState(empty);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            await api.put('/account/password', form);
            setForm(empty);
            toast('Senha alterada.');
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    };

    const message = generalError(error, Object.keys(empty));
    const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });

    return (
        <form onSubmit={submit} noValidate className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-xl">Trocar senha</h2>
            {message && <Alert>{message}</Alert>}
            <TextField label="Senha atual" type="password" autoComplete="current-password" value={form.current_password} onChange={set('current_password')} error={fieldError(error, 'current_password')} maxLength={200} />
            <TextField label="Nova senha" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={fieldError(error, 'password')} hint="Mínimo de 8 caracteres, com letras e números." maxLength={200} />
            <TextField label="Repita a nova senha" type="password" autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} error={fieldError(error, 'password_confirmation')} maxLength={200} />
            <Button type="submit" loading={busy}>
                Alterar senha
            </Button>
        </form>
    );
}

export default function AccountPage() {
    return (
        <div className="container-page max-w-2xl py-10 sm:py-14">
            <PageHeader title="Minha conta">Mantenha seus dados em dia para a gente conseguir falar com você.</PageHeader>
            <div className="space-y-6">
                <ProfileForm />
                <PasswordForm />
            </div>
        </div>
    );
}

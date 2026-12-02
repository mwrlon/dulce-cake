import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import JarArt from '../components/JarArt';
import { Alert, Button, Spinner, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { fieldError, generalError } from '../lib/api';
import { maskPhone, safeNext } from '../lib/format';

const FIELDS = ['name', 'email', 'phone', 'password', 'password_confirmation'];

export default function AuthPage({ mode }) {
    const isRegister = mode === 'register';
    const { user, ready, login, register } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const next = safeNext(params.get('next'), '');

    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '' });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => setError(null), [mode]);

    if (!ready) {
        return <Spinner />;
    }

    const destination = (loggedUser) => (loggedUser.role === 'owner' ? '/painel' : next || '/cardapio');

    if (user) {
        return <Navigate to={destination(user)} replace />;
    }

    const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            const loggedUser = isRegister ? await register(form) : await login({ email: form.email, password: form.password });
            navigate(destination(loggedUser), { replace: true });
        } catch (err) {
            setError(err);
            setBusy(false);
        }
    };

    const nextSuffix = next ? `?next=${encodeURIComponent(next)}` : '';
    const message = generalError(error, FIELDS);

    return (
        <div className="container-page grid items-stretch gap-6 py-10 sm:py-14 lg:grid-cols-[1fr_1.1fr]">
            <div className="relative hidden overflow-hidden rounded-3xl bg-blush lg:block" aria-hidden="true">
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-2 px-10 pb-14">
                    <JarArt name="Prestígio" className="w-1/4" />
                    <JarArt name="Limão Siciliano" className="mb-8 w-[30%]" />
                    <JarArt name="Doce de Leite" className="w-1/4" />
                </div>
                <p className="absolute top-10 left-10 max-w-xs font-display text-3xl leading-snug">
                    {isRegister ? 'Crie sua conta e faça sua primeira encomenda' : 'Que bom ver você por aqui de novo'}
                </p>
            </div>

            <div className="card mx-auto w-full max-w-lg p-6 sm:p-9">
                <h1 className="text-3xl">{isRegister ? 'Criar conta' : 'Entrar'}</h1>
                <p className="mt-2 text-caramel">
                    {isRegister
                        ? 'Com a conta você faz pedidos e acompanha cada encomenda.'
                        : 'Entre para fazer pedidos e ver suas encomendas.'}
                </p>

                <form onSubmit={submit} noValidate className="mt-7 space-y-4">
                    {message && <Alert>{message}</Alert>}

                    {isRegister && (
                        <TextField
                            label="Nome completo"
                            autoComplete="name"
                            value={form.name}
                            onChange={update('name')}
                            error={fieldError(error, 'name')}
                            maxLength={100}
                            required
                        />
                    )}

                    <TextField
                        label="E-mail"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={update('email')}
                        error={fieldError(error, 'email')}
                        maxLength={190}
                        required
                    />

                    {isRegister && (
                        <TextField
                            label="Celular com DDD"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="(51) 99999-9999"
                            value={form.phone}
                            onChange={(event) => setForm((current) => ({ ...current, phone: maskPhone(event.target.value) }))}
                            error={fieldError(error, 'phone')}
                            hint="Usamos para falar sobre a sua encomenda."
                            required
                        />
                    )}

                    <TextField
                        label="Senha"
                        type="password"
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                        value={form.password}
                        onChange={update('password')}
                        error={fieldError(error, 'password')}
                        hint={isRegister ? 'Mínimo de 8 caracteres, com letras e números.' : undefined}
                        maxLength={200}
                        required
                    />

                    {isRegister && (
                        <TextField
                            label="Repita a senha"
                            type="password"
                            autoComplete="new-password"
                            value={form.password_confirmation}
                            onChange={update('password_confirmation')}
                            error={fieldError(error, 'password_confirmation')}
                            maxLength={200}
                            required
                        />
                    )}

                    <Button type="submit" loading={busy} className="w-full py-3 text-base">
                        {isRegister ? 'Criar conta' : 'Entrar'}
                    </Button>
                </form>

                <p className="mt-6 text-center text-sm text-caramel">
                    {isRegister ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
                    <Link to={`${isRegister ? '/entrar' : '/cadastro'}${nextSuffix}`} className="font-semibold text-terracotta-deep hover:underline">
                        {isRegister ? 'Entrar' : 'Criar conta'}
                    </Link>
                </p>
            </div>
        </div>
    );
}

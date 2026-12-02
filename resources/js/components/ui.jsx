import { useEffect, useId, useRef } from 'react';
import { CircleAlert, Info, Loader2, Minus, Plus, X } from 'lucide-react';
import { STATUS } from '../lib/statuses';

export function Button({ variant = 'primary', size, loading = false, className = '', children, ...props }) {
    const classes = ['btn', `btn-${variant}`, size === 'sm' ? 'btn-sm' : '', className].filter(Boolean).join(' ');

    return (
        <button type="button" className={classes} disabled={loading || props.disabled} {...props}>
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {children}
        </button>
    );
}

function FieldShell({ id, label, hint, error, children }) {
    return (
        <div>
            {label && (
                <label htmlFor={id} className="label">
                    {label}
                </label>
            )}
            {children}
            {hint && !error && (
                <p id={`${id}-hint`} className="mt-1.5 text-sm text-caramel">
                    {hint}
                </p>
            )}
            {error && (
                <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}

const describedBy = (id, hint, error) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextField({ label, hint, error, className = '', ...props }) {
    const id = useId();

    return (
        <FieldShell id={id} label={label} hint={hint} error={error}>
            <input
                id={id}
                className={`input ${className}`}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={describedBy(id, hint, error)}
                {...props}
            />
        </FieldShell>
    );
}

export function TextAreaField({ label, hint, error, className = '', ...props }) {
    const id = useId();

    return (
        <FieldShell id={id} label={label} hint={hint} error={error}>
            <textarea
                id={id}
                rows={3}
                className={`input resize-y ${className}`}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={describedBy(id, hint, error)}
                {...props}
            />
        </FieldShell>
    );
}

export function SelectField({ label, hint, error, children, className = '', ...props }) {
    const id = useId();

    return (
        <FieldShell id={id} label={label} hint={hint} error={error}>
            <select
                id={id}
                className={`input ${className}`}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={describedBy(id, hint, error)}
                {...props}
            >
                {children}
            </select>
        </FieldShell>
    );
}

export function StatusBadge({ status }) {
    const item = STATUS[status] ?? STATUS.pending;

    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.tone}`}>
            {item.label}
        </span>
    );
}

export function PaymentBadge({ status, label }) {
    const paid = status === 'paid';

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                paid ? 'bg-sage/20 text-[#3f5a33]' : 'bg-[#f3e2d2] text-[#7a4a2a]'
            }`}
        >
            {label}
        </span>
    );
}

export function Alert({ tone = 'error', children, className = '' }) {
    const styles =
        tone === 'error'
            ? 'border-danger/30 bg-danger/5 text-danger'
            : 'border-strawberry bg-blush text-cocoa';
    const Icon = tone === 'error' ? CircleAlert : Info;

    return (
        <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles} ${className}`}>
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>{children}</div>
        </div>
    );
}

export function Spinner({ label = 'Carregando' }) {
    return (
        <div role="status" className="flex items-center justify-center gap-2 py-16 text-caramel">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            <span className="text-sm">{label}...</span>
        </div>
    );
}

export function EmptyState({ icon: Icon, title, children, action }) {
    return (
        <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-16 text-center">
            {Icon && (
                <span className="mb-4 grid size-14 place-items-center rounded-full bg-blush text-terracotta">
                    <Icon className="size-6" aria-hidden="true" />
                </span>
            )}
            <h2 className="text-xl">{title}</h2>
            {children && <p className="mt-2 text-caramel">{children}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function ErrorState({ error, onRetry }) {
    return (
        <EmptyState
            icon={CircleAlert}
            title="Não conseguimos carregar"
            action={onRetry && <Button onClick={onRetry}>Tentar de novo</Button>}
        >
            {error?.message || 'Tente novamente em instantes.'}
        </EmptyState>
    );
}

export function QtyStepper({ value, onChange, min = 0, max = 50, label = 'Quantidade' }) {
    return (
        <div role="group" aria-label={label} className="inline-flex items-center rounded-full border border-line bg-vanilla">
            <button
                type="button"
                onClick={() => onChange(value - 1)}
                disabled={value <= min}
                aria-label="Diminuir"
                className="grid size-9 cursor-pointer place-items-center rounded-full text-caramel transition hover:bg-blush hover:text-cocoa disabled:opacity-40"
            >
                <Minus className="size-4" aria-hidden="true" />
            </button>
            <span className="min-w-8 text-center font-semibold tabular-nums" aria-live="polite">
                {value}
            </span>
            <button
                type="button"
                onClick={() => onChange(value + 1)}
                disabled={value >= max}
                aria-label="Aumentar"
                className="grid size-9 cursor-pointer place-items-center rounded-full text-caramel transition hover:bg-blush hover:text-cocoa disabled:opacity-40"
            >
                <Plus className="size-4" aria-hidden="true" />
            </button>
        </div>
    );
}

/** Janela modal usando o <dialog> nativo (foco, Esc e fundo ficam por conta do navegador). */
export function Modal({ open, onClose, title, children, size = 'md' }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;

        if (!dialog) {
            return;
        }

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    const width = size === 'lg' ? 'w-[min(94vw,46rem)]' : 'w-[min(94vw,32rem)]';

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === ref.current) {
                    onClose();
                }
            }}
            className={`m-auto max-h-[92dvh] overflow-y-auto rounded-2xl border border-line bg-vanilla p-0 text-cocoa shadow-2xl backdrop:bg-cocoa/45 ${width}`}
        >
            {open && (
                <div className="p-5 sm:p-6">
                    <div className="mb-5 flex items-start justify-between gap-4">
                        <h2 className="text-2xl">{title}</h2>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Fechar"
                            className="-mr-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-caramel hover:bg-blush hover:text-cocoa"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </button>
                    </div>
                    {children}
                </div>
            )}
        </dialog>
    );
}

export function ConfirmModal({ open, title, children, confirmLabel, loading, onConfirm, onClose, danger = true }) {
    return (
        <Modal open={open} onClose={onClose} title={title}>
            <p className="text-caramel">{children}</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>
                    Voltar
                </Button>
                <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
                    {confirmLabel}
                </Button>
            </div>
        </Modal>
    );
}

export function PageHeader({ title, children, action }) {
    return (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="text-3xl sm:text-4xl">{title}</h1>
                {children && <p className="mt-2 max-w-xl text-caramel">{children}</p>}
            </div>
            {action}
        </div>
    );
}

/** Seletor segmentado (ex.: 7 / 14 / 30 dias). */
export function Segmented({ value, onChange, options, label }) {
    return (
        <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-vanilla p-1">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    onClick={() => onChange(option.value)}
                    aria-pressed={value === option.value}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                        value === option.value ? 'bg-terracotta text-white' : 'text-caramel hover:text-cocoa'
                    }`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

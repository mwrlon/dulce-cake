import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const nextId = useRef(1);

    const toast = useCallback((message, type = 'success') => {
        const id = nextId.current++;
        setToasts((current) => [...current, { id, message, type }]);
        setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 4000);
    }, []);

    const value = useMemo(() => ({ toast }), [toast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                role="status"
                aria-live="polite"
                className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4"
            >
                {toasts.map((item) => (
                    <div
                        key={item.id}
                        className="card pointer-events-auto flex max-w-md items-center gap-2.5 px-4 py-3 text-sm"
                    >
                        {item.type === 'error' ? (
                            <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden="true" />
                        ) : (
                            <CheckCircle2 className="size-5 shrink-0 text-sage" aria-hidden="true" />
                        )}
                        <span>{item.message}</span>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => useContext(ToastContext);

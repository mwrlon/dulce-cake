const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Centavos (inteiro) para "R$ 14,00". */
export const money = (cents) => brl.format((Number(cents) || 0) / 100);

/** "14,50" ou "1.234,50" para centavos. Retorna null se for inválido. */
export function parseMoney(input) {
    let text = String(input ?? '')
        .replace(/[R$\s]/g, '')
        .trim();

    if (text === '') {
        return null;
    }

    if (text.includes(',')) {
        text = text.replace(/\./g, '').replace(',', '.');
    }

    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
        return null;
    }

    return Math.round(parseFloat(text) * 100);
}

export const centsToInput = (cents) => ((Number(cents) || 0) / 100).toFixed(2).replace('.', ',');

/** Máscara de celular enquanto digita: (51) 99999-9999. */
export function maskPhone(value) {
    const digits = String(value ?? '')
        .replace(/\D/g, '')
        .slice(0, 11);

    if (digits.length <= 2) {
        return digits;
    }

    if (digits.length <= 6) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    }

    if (digits.length <= 10) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }

    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** "YYYY-MM-DD" para Date no fuso local (sem o deslocamento de UTC). */
export function parseISODate(iso) {
    const [year, month, day] = String(iso).split('-').map(Number);

    return new Date(year, month - 1, day);
}

export function toISODate(date) {
    const pad = (n) => String(n).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const todayISO = () => toISODate(new Date());

export function formatDate(iso, options = { weekday: 'short', day: '2-digit', month: 'short' }) {
    return parseISODate(iso).toLocaleDateString('pt-BR', options);
}

export const formatDateLong = (iso) =>
    formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });

export function formatDateTime(isoString) {
    return new Date(isoString).toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/** Rótulo relativo para a data de entrega: Hoje, Amanhã ou a data. */
export function relativeDay(iso) {
    const today = parseISODate(todayISO());
    const diff = Math.round((parseISODate(iso) - today) / 86400000);

    if (diff === 0) {
        return 'Hoje';
    }

    if (diff === 1) {
        return 'Amanhã';
    }

    return null;
}

export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** Link do WhatsApp (aceita número com ou sem o 55). */
export function whatsappLink(number, text = '') {
    const digits = String(number ?? '').replace(/\D/g, '');

    if (digits.length < 10) {
        return null;
    }

    const full = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;

    return `https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** Só aceita caminhos internos (evita redirecionamento para outro site). */
export function safeNext(value, fallback = '/cardapio') {
    return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : fallback;
}

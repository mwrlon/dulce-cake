// Cliente HTTP mínimo usando apenas o fetch nativo (sem axios).
// Autenticação por cookie de sessão HttpOnly; a proteção CSRF usa o cookie
// XSRF-TOKEN que o Laravel envia, devolvido no cabeçalho X-XSRF-TOKEN.

const BASE = '/api';

export class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

function xsrfToken() {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : null;
}

async function request(method, path, { body, form, signal } = {}) {
    const headers = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const token = xsrfToken();
    if (token) {
        headers['X-XSRF-TOKEN'] = token;
    }

    let payload;
    if (form) {
        // multipart: o navegador define o Content-Type com o boundary correto.
        payload = form;
    } else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(BASE + path, {
            method,
            headers,
            body: payload,
            credentials: 'same-origin',
            signal,
        });
    } catch (error) {
        if (error?.name === 'AbortError') {
            throw error;
        }

        throw new ApiError('Sem conexão. Verifique sua internet e tente de novo.', 0);
    }

    let data = null;
    const text = await response.text();
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = null;
        }
    }

    if (!response.ok) {
        if (response.status === 401) {
            window.dispatchEvent(new Event('auth:expired'));
        }

        throw new ApiError(
            data?.message || 'Algo deu errado. Tente de novo em instantes.',
            response.status,
            data?.errors || {},
        );
    }

    return data;
}

export const api = {
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { body, ...options }),
    put: (path, body, options) => request('PUT', path, { body, ...options }),
    patch: (path, body, options) => request('PATCH', path, { body, ...options }),
    delete: (path, options) => request('DELETE', path, options),
    postForm: (path, form, options) => request('POST', path, { form, ...options }),
};

/** Monta "?a=1&b=2" ignorando valores vazios. */
export function query(params) {
    const search = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            search.set(key, String(value));
        }
    });

    const text = search.toString();

    return text ? `?${text}` : '';
}

/** Primeira mensagem de erro de um campo (ou undefined). */
export const fieldError = (error, name) => error?.errors?.[name]?.[0];

/** Mensagem geral para mostrar em um alerta (erros de campo ficam nos campos). */
export function generalError(error, knownFields = []) {
    if (!error) {
        return null;
    }

    const extra = Object.entries(error.errors || {}).find(([key]) => !knownFields.includes(key));

    return extra ? extra[1][0] : Object.keys(error.errors || {}).length ? null : error.message;
}

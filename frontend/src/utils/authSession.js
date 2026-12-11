const AUTH_COOKIE_NAME = 'meetora_auth_token';
const COOKIE_BOUND_KEY = 'meetora_cookie_bound';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export const getTokenExpMs = (token) => {
    if (!token || typeof token !== 'string') return null;
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));
        return typeof payload?.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};

export const isTokenExpired = (token) => {
    if (!token) return true;
    const expMs = getTokenExpMs(token);
    if (expMs === null) return false;
    return Date.now() >= expMs;
};

export const getAuthCookie = () => {
    if (typeof document === 'undefined') return null;
    const prefix = `${AUTH_COOKIE_NAME}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed.startsWith(prefix)) {
            const val = trimmed.slice(prefix.length);
            return val ? decodeURIComponent(val) : null;
        }
    }
    return null;
};

export const setAuthCookie = (token) => {
    if (typeof document === 'undefined' || !token) return;
    const expMs = getTokenExpMs(token);
    const remainingSeconds = expMs
        ? Math.max(0, Math.floor((expMs - Date.now()) / 1000))
        : SESSION_MAX_AGE_SECONDS;
    if (remainingSeconds <= 0) {
        clearAuthCookie();
        return;
    }
    const maxAge = Math.min(SESSION_MAX_AGE_SECONDS, remainingSeconds);
    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const secureFlag = isHttps ? '; Secure' : '';
    document.cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secureFlag}`;
    try {
        // Only mark session cookie-bound if the browser actually persisted the cookie
        if (getAuthCookie()) {
            localStorage.setItem(COOKIE_BOUND_KEY, '1');
        } else {
            localStorage.removeItem(COOKIE_BOUND_KEY);
        }
    } catch {
        // Ignore storage errors
    }
};

export const clearAuthCookie = () => {
    if (typeof document === 'undefined') return;
    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const secureFlag = isHttps ? '; Secure' : '';
    document.cookie = `${AUTH_COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax${secureFlag}`;
    try {
        localStorage.removeItem(COOKIE_BOUND_KEY);
    } catch {
        // Ignore storage errors
    }
};

export const isCookieSessionExpiredOrCleared = (token = null) => {
    if (token && isTokenExpired(token)) {
        return true;
    }
    if (typeof document === 'undefined') return false;
    try {
        const wasBound = localStorage.getItem(COOKIE_BOUND_KEY) === '1';
        return wasBound && !getAuthCookie();
    } catch {
        return false;
    }
};

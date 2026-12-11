const AUTH_COOKIE_NAME = 'meetora_auth_token';
const COOKIE_BOUND_KEY = 'meetora_cookie_bound';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 days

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
    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const secureFlag = isHttps ? '; Secure' : '';
    document.cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; Max-Age=${SESSION_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secureFlag}`;
    try {
        localStorage.setItem(COOKIE_BOUND_KEY, '1');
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

export const isCookieSessionExpiredOrCleared = () => {
    if (typeof document === 'undefined') return false;
    try {
        const wasBound = localStorage.getItem(COOKIE_BOUND_KEY) === '1';
        return wasBound && !getAuthCookie();
    } catch {
        return false;
    }
};

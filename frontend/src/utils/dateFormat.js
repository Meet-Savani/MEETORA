export const formatDateDDMMYYYY = (value, fallback = 'N/A') => {
    if (!value) return fallback;

    if (typeof value === 'string') {
        const trimmed = value.trim();
        const isoDayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
        if (isoDayMatch) {
            return `${isoDayMatch[3]}/${isoDayMatch[2]}/${isoDayMatch[1]}`;
        }
    }

    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return fallback;

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
};

export const formatDateTimeDDMMYYYY = (value, fallback = 'N/A') => {
    if (!value) return fallback;
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return fallback;
    const datePart = formatDateDDMMYYYY(d, fallback);
    const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${datePart} ${timePart}`;
};

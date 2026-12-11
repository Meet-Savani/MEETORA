import { BACKEND_BASE_URL } from '../config/constants';

const CLOUDINARY_UPLOAD_MARKER = '/image/upload/';

/**
 * Injects automatic format, quality, and width constraints into Cloudinary URLs
 * when no explicit transformation is already present.
 *
 * @param {string} url
 * @param {number|null} width
 * @returns {string}
 */
export const optimizeCloudinaryUrl = (url, width = 800) => {
    if (!url || typeof url !== 'string') return url;
    if (!url.includes('res.cloudinary.com/') || !url.includes(CLOUDINARY_UPLOAD_MARKER)) {
        return url;
    }

    const idx = url.indexOf(CLOUDINARY_UPLOAD_MARKER);
    const prefix = url.slice(0, idx + CLOUDINARY_UPLOAD_MARKER.length);
    const rest = url.slice(idx + CLOUDINARY_UPLOAD_MARKER.length);
    const firstSegment = rest.split('/')[0] || '';

    // Skip if already transformed (e.g. f_auto, q_auto, w_..., c_...)
    const hasTransform =
        firstSegment.includes(',') ||
        /^(?:f|q|w|h|c|dpr|e|g)_/.test(firstSegment);

    if (hasTransform) return url;

    const transforms = ['f_auto', 'q_auto'];
    if (width && Number(width) > 0) {
        transforms.push(`w_${Math.round(width)}`, 'c_limit');
    }

    return `${prefix}${transforms.join(',')}/${rest}`;
};

/**
 * Resolves an image path to a fully qualified URL.
 * Handles Cloudinary URLs, data URIs, blob URLs, and relative backend uploads.
 *
 * @param {string|null|undefined} path - The image path or URL.
 * @param {string|null} fallback - Optional fallback value if path is missing or invalid.
 * @param {{ width?: number|null }} options - Optional image optimization options.
 * @returns {string|null} Resolved image URL or fallback.
 */
export const resolveImageUrl = (path, fallback = null, options = {}) => {
    if (!path || typeof path !== 'string') return fallback;
    const trimmed = path.trim();
    if (!trimmed) return fallback;

    if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
        return trimmed;
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return options.width !== undefined
            ? optimizeCloudinaryUrl(trimmed, options.width)
            : trimmed;
    }

    const clean = trimmed.replaceAll('\\', '/').replace(/^.*public\//, '').replace(/^\/+/, '');
    const cleanBase = (BACKEND_BASE_URL || '').replace(/\/+$/, '');
    return cleanBase ? `${cleanBase}/${clean}` : `/${clean}`;
};

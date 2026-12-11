/**
 * Lightweight in-memory cache for public approved property listings.
 * Eliminates repeated MongoDB roundtrips across homepage, category, and explore views.
 */

const CACHE_TTL_MS = 60 * 1000; // 60 seconds

let cachedApprovedListings = null;
let cachedAt = 0;

/**
 * Returns cached approved listings if fresh, or null when missing/expired.
 */
const getCachedListings = () => {
    if (!cachedApprovedListings) return null;
    if (Date.now() - cachedAt > CACHE_TTL_MS) {
        cachedApprovedListings = null;
        cachedAt = 0;
        return null;
    }
    return cachedApprovedListings;
};

/**
 * Stores approved listings in memory.
 * @param {Array} listings
 */
const setCachedListings = (listings) => {
    if (!Array.isArray(listings)) return;
    cachedApprovedListings = listings;
    cachedAt = Date.now();
};

/**
 * Clears the cached approved listings after any listing or review mutation.
 */
const invalidateListingsCache = () => {
    cachedApprovedListings = null;
    cachedAt = 0;
};

module.exports = {
    getCachedListings,
    setCachedListings,
    invalidateListingsCache,
};

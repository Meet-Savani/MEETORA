import { BACKEND_BASE_URL } from '../config/constants';
import { setAllListings, invalidateAllListings } from '../redux/state';
import { subscribeSync } from './syncEvents';

const LISTINGS_CACHE_TTL_MS = 60 * 1000; // 60 seconds

let inFlightPromise = null;
let cachedAt = 0;
let syncSubscribed = false;

const ensureSyncSubscription = (dispatch, storeGetState) => {
    if (syncSubscribed || typeof window === 'undefined') return;
    syncSubscribed = true;
    subscribeSync((event) => {
        if (!event?.type) return;
        if (
            event.type === 'LISTING_CREATED' ||
            event.type === 'PROPERTY_UPDATED' ||
            event.type === 'PROPERTY_MODERATED' ||
            event.type === 'LISTING_UPDATED' ||
            event.type === 'REVIEW_UPDATED'
        ) {
            cachedAt = 0;
            if (dispatch) {
                dispatch(invalidateAllListings());
                fetchAllListings(dispatch, storeGetState, { force: true }).catch(() => {});
            }
        }
    });
};

/**
 * Fetches all approved listings with request deduplication and TTL caching.
 * Returns cached data immediately when fresh and silently revalidates if stale.
 */
export const fetchAllListings = async (dispatch, storeGetState, { force = false } = {}) => {
    ensureSyncSubscription(dispatch, storeGetState);

    const state = typeof storeGetState === 'function' ? storeGetState() : null;
    const isLoaded = Boolean(state?.user?.listingsLoaded);
    const existing = state?.user?.allListings || [];
    const age = Date.now() - cachedAt;

    if (!force && isLoaded && cachedAt > 0 && age < LISTINGS_CACHE_TTL_MS) {
        return existing;
    }

    if (inFlightPromise && !force) {
        return inFlightPromise;
    }

    inFlightPromise = (async () => {
        try {
            const response = await fetch(`${BACKEND_BASE_URL}/properties`, {
                method: 'GET',
                cache: force ? 'no-cache' : 'default',
            });
            if (!response.ok) {
                return existing;
            }
            const data = await response.json();
            const list = Array.isArray(data?.listings)
                ? data.listings
                : (Array.isArray(data) ? data : []);
            cachedAt = Date.now();
            dispatch(setAllListings(list));
            return list;
        } catch (error) {
            console.log('Failed to fetch listings:', error);
            return existing;
        } finally {
            inFlightPromise = null;
        }
    })();

    return inFlightPromise;
};

/**
 * Starts fetching listings before components mount so page refresh has zero waterfall delay.
 */
export const prefetchAllListings = (store) => {
    if (!store) return;
    fetchAllListings(store.dispatch, store.getState).catch(() => {});
};

/**
 * Marks client listing cache stale so next visit/revalidate fetches fresh listings.
 */
export const invalidateListingsClientCache = (dispatch) => {
    cachedAt = 0;
    if (dispatch) {
        dispatch(invalidateAllListings());
    }
};

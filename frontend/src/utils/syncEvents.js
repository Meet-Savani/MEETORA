/**
 * Shared synchronization event emitter and subscriber.
 * Uses BroadcastChannel and window storage events to propagate real-time
 * mutation notifications across tabs and dashboard panels instantly without delays.
 */

const TAB_ID = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('meetora_realtime_sync') : null;

export const getSyncTabId = () => TAB_ID;

export const broadcastSync = (type, payload = {}) => {
    try {
        const eventData = { type, payload, tabId: TAB_ID, timestamp: Date.now() };

        if (channel) {
            channel.postMessage(eventData);
        }

        // Trigger on current window for other components in the same tab
        window.dispatchEvent(new CustomEvent('meetora_sync_event', { detail: { ...eventData, isSameTab: true } }));

        // Update localStorage to trigger 'storage' event across other tabs
        localStorage.setItem('meetora_sync_trigger', JSON.stringify(eventData));
    } catch {
        // silent failover
    }
};

export const subscribeSync = (callback) => {
    const handleChannel = (e) => {
        if (e && e.data) callback(e.data);
    };

    const handleLocal = (e) => {
        if (e && e.detail) callback(e.detail);
    };

    const handleStorage = (e) => {
        if (e.key === 'meetora_sync_trigger' && e.newValue) {
            try {
                const parsed = JSON.parse(e.newValue);
                if (parsed?.tabId !== TAB_ID) {
                    callback(parsed);
                }
            } catch {
                // ignore parse error
            }
        }
    };

    if (channel) {
        channel.addEventListener('message', handleChannel);
    }
    window.addEventListener('meetora_sync_event', handleLocal);
    window.addEventListener('storage', handleStorage);

    return () => {
        if (channel) {
            channel.removeEventListener('message', handleChannel);
        }
        window.removeEventListener('meetora_sync_event', handleLocal);
        window.removeEventListener('storage', handleStorage);
    };
};

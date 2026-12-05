/**
 * Removes the data cached for offline use when someone signs out or their session ends,
 * so the next person on the same device cannot read it. This covers every runtime cache
 * (records, forecasts with parcel coordinates, reference lists) and the note of what was prepared
 * for offline use; only the app's own files
 * (the Workbox precache) stay, so the dashboard still opens offline.
 */
export const clearUserCaches = async (): Promise<void> => {
    try { localStorage.removeItem('oa-offline-prepared'); } catch { /* storage unavailable */ }
    if (!('caches' in window)) return;
    const names = await caches.keys();
    await Promise.all(
        names
            .filter(n => !n.startsWith('workbox-precache'))
            .map(n => caches.delete(n))
    );
};

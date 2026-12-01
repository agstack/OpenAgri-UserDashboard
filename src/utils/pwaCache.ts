/**
 * Removes the data cached for offline use when someone signs out or their session ends,
 * so the next person on the same device cannot read it. This covers every runtime cache
 * (records, forecasts with parcel coordinates, reference lists); only the app's own files
 * (the Workbox precache) stay, so the dashboard still opens offline.
 */
export const clearUserCaches = async (): Promise<void> => {
    if (!('caches' in window)) return;
    const names = await caches.keys();
    await Promise.all(
        names
            .filter(n => !n.startsWith('workbox-precache'))
            .map(n => caches.delete(n))
    );
};

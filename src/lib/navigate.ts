/**
 * Full page load, used when the signed-in user changes, so that nothing from the
 * previous account stays in the browser's memory or the router cache.
 */
export const reloadTo = (path: string) => window.location.assign(path);

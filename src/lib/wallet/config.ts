import { derived, writable } from 'svelte/store';

/**
 * Explorer URI configuration store
 * This store holds the Ergo Explorer API URI used by wallet utilities
 */
export const explorerUri = writable<string>('https://api.ergoplatform.com');

/**
 * ErgoPay backend URL (https/http) used for polling endpoints like `getUserAddress/{sessionId}`.
 * Defaults to the current origin when running in a browser.
 */
export const ergoPayBackendUrl = writable<string>(
	''
);

/**
 * ErgoPay URL base (ergopay://) used for QR codes / deep links.
 * By default it is derived from `ergoPayBackendUrl` by swapping the scheme.
 */
export const ergoPayUrl = derived(ergoPayBackendUrl, (backend) => {
	if (!backend) return '';
	return backend.replace(/^https?:\/\//, 'ergopay://');
});

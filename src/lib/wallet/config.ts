import { writable } from 'svelte/store';

/**
 * Explorer URI configuration store
 * This store holds the Ergo Explorer API URI used by wallet utilities
 */
export const explorerUri = writable<string>('https://api.ergoplatform.com');

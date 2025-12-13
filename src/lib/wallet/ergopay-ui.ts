import { writable } from 'svelte/store';

export type ErgoPayUiKind = 'connect' | 'request';

export interface ErgoPayUiState {
	open: boolean;
	url: string | null;
	kind: ErgoPayUiKind;
}

const store = writable<ErgoPayUiState>({
	open: false,
	url: null,
	kind: 'request'
});

export const ergoPayUiState = {
	subscribe: store.subscribe,
	show: (url: string, kind: ErgoPayUiKind = 'request') => store.set({ open: true, url, kind }),
	clear: () => store.set({ open: false, url: null, kind: 'request' })
};

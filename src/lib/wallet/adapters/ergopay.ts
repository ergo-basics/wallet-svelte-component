import { BaseWalletAdapter } from './base';
import type { WalletBalance, WalletDownloadUrls } from '../types';
import { explorerUri, ergoPayBackendUrl, ergoPayUrl } from '../config';
import { ergoPayUiState } from '../ergopay-ui';
import { get } from 'svelte/store';

function ensureTrailingSlash(url: string): string {
	return url.endsWith('/') ? url : `${url}/`;
}

function joinUrl(base: string, path: string): string {
	return ensureTrailingSlash(base) + path.replace(/^\//, '');
}

function normalizeErgoPayUrl(url: string): string {
	if (url.startsWith('ergopay://')) return url;
	if (url.startsWith('https://')) return `ergopay://${url.slice('https://'.length)}`;
	if (url.startsWith('http://')) return `ergopay://${url.slice('http://'.length)}`;
	return url;
}

function resolveErgoPayRequestUrl(input: unknown): string | null {
	if (typeof input === 'string') return normalizeErgoPayUrl(input);
	if (!input || typeof input !== 'object') return null;

	const obj = input as Record<string, unknown>;
	if (typeof obj.ergoPayUrl === 'string') return normalizeErgoPayUrl(obj.ergoPayUrl);
	if (typeof obj.ergoPayPath === 'string') {
		const base = ensureTrailingSlash(get(ergoPayUrl));
		return normalizeErgoPayUrl(joinUrl(base, obj.ergoPayPath));
	}

	return null;
}

function generateSessionId(): string {
	// Prefer crypto.randomUUID() when available.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const cryptoAny: any = typeof crypto !== 'undefined' ? (crypto as any) : undefined;
	if (cryptoAny?.randomUUID) return cryptoAny.randomUUID();

	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
		const r = (Math.random() * 16) | 0;
		const v = c === 'x' ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
}

export class ErgoPayWalletAdapter extends BaseWalletAdapter {
	id = 'ergopay';
	name = 'ErgoPay';
	icon = '/wallet-icons/ergopay.svg';
	downloadUrls: WalletDownloadUrls = {
		mobile: 'https://github.com/ergoplatform/ergo-wallet-app/releases'
	};

	private sessionId: string | null = null;
	private connectedAddress: string | null = null;

	private getOrCreateSessionId(): string {
		if (this.sessionId) return this.sessionId;

		if (typeof localStorage !== 'undefined') {
			const existing = localStorage.getItem('ergopay_session_id');
			if (existing) {
				this.sessionId = existing;
				return existing;
			}
		}

		const created = generateSessionId();
		this.sessionId = created;
		if (typeof localStorage !== 'undefined') {
			localStorage.setItem('ergopay_session_id', created);
		}
		return created;
	}

	private async pollForAddress(timeoutMs: number): Promise<string> {
		const backendBase = ensureTrailingSlash(get(ergoPayBackendUrl));
		if (!backendBase) {
			throw new Error('ErgoPay backend URL is not configured');
		}

		const sessionId = this.getOrCreateSessionId();
		const start = Date.now();

		while (Date.now() - start < timeoutMs) {
			const response = await fetch(joinUrl(backendBase, `getUserAddress/${encodeURIComponent(sessionId)}`), {
				method: 'GET'
			});

			if (response.ok) {
				const text = (await response.text()).trim();
				if (text) return text;
			}

			await new Promise((r) => setTimeout(r, 2000));
		}

		throw new Error('ErgoPay connection timeout');
	}

	private async assertBackendLooksValid(): Promise<void> {
		const backendBase = ensureTrailingSlash(get(ergoPayBackendUrl));
		if (!backendBase) {
			throw new Error('ErgoPay backend URL is not configured');
		}

		const sessionId = this.getOrCreateSessionId();
		const url = joinUrl(backendBase, `getUserAddress/${encodeURIComponent(sessionId)}`);

		let response: Response;
		try {
			response = await fetch(url, { method: 'GET' });
		} catch (err: any) {
			throw new Error(
				`Cannot reach ErgoPay backend (${backendBase}). If you're using a tunnel/LAN IP, ensure it's reachable from your browser and allows CORS. Original error: ${err?.message || err}`
			);
		}

		if (response.status === 404) {
			throw new Error(
				`ErgoPay backend endpoint not found (404): ${url}. You likely pointed ergoPayBackendUrl to your frontend (e.g. Vite on :5173). ErgoPay requires a backend implementing /setAddress and /getUserAddress.`
			);
		}
	}

	async connect(): Promise<boolean> {
		try {
			if (!this.isInstalled()) {
				throw new Error('ErgoPay requires a browser environment');
			}

			const sessionId = this.getOrCreateSessionId();
			const backend = ensureTrailingSlash(get(ergoPayBackendUrl));
			const ergoPayBase = ensureTrailingSlash(get(ergoPayUrl) || normalizeErgoPayUrl(backend));
			if (!backend) {
				throw new Error('ErgoPay backend URL is not configured');
			}

			// Fail fast if the app was misconfigured to point to a frontend URL.
			await this.assertBackendLooksValid();

			// Wallet apps run on a different device/environment and cannot reach your machine's loopback.
			// If you generate an ErgoPay URL with localhost/127.0.0.1, scanning it on mobile will fail.
			try {
				const parsed = new URL(backend);
				if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
					throw new Error(
						"ErgoPay backend URL points to localhost. Set `ergoPayBackendUrl` to a LAN IP (e.g. http://192.168.x.x:PORT/) or a public URL/tunnel so your mobile wallet can reach it."
					);
				}
			} catch (e) {
				if (e instanceof Error && e.message.includes('ErgoPay backend URL points to localhost')) {
					throw e;
				}
				// Ignore URL parse errors here; they will surface via fetch/open later.
			}

			const connectUrl = joinUrl(ergoPayBase, `setAddress/${encodeURIComponent(sessionId)}/#P2PK_ADDRESS#`);
			ergoPayUiState.show(connectUrl, 'connect');

			// Try opening the wallet app (works on mobile and on desktop if a handler exists)
			try {
				const opened = window.open(connectUrl, '_blank', 'noopener,noreferrer');
				if (!opened) {
					window.location.href = connectUrl;
				}
			} catch (_err) {
				// ignore and rely on QR code
			}

			const address = await this.pollForAddress(28000);
			this.connectedAddress = address;
			this.emit('connect');
			return true;
		} catch (error) {
			this.handleError(error, 'connect');
		}
	}

	async disconnect(): Promise<void> {
		this.connectedAddress = null;
		this.emit('disconnect');
	}

	async isConnected(): Promise<boolean> {
		return !!this.connectedAddress;
	}

	async getAddresses(): Promise<string[]> {
		if (!this.connectedAddress) {
			throw new Error('Wallet not connected');
		}
		return [this.connectedAddress];
	}

	async getChangeAddress(): Promise<string> {
		if (!this.connectedAddress) {
			throw new Error('Wallet not connected');
		}
		return this.connectedAddress;
	}

	async getBalance(address?: string): Promise<WalletBalance> {
		try {
			if (!this.connectedAddress) {
				throw new Error('Wallet not connected');
			}

			const addr = address || this.connectedAddress;
			const response = await fetch(get(explorerUri) + `/api/v1/addresses/${addr}/balance/confirmed`);
			if (!response.ok) {
				throw new Error(`API request failed with status: ${response.status}`);
			}

			const data = await response.json();

			return {
				nanoErgs: BigInt(data.nanoErgs),
				tokens: (data.tokens || []).map((token: any) => ({
					tokenId: token.tokenId,
					amount: BigInt(token.amount),
					name: token.name,
					decimals: token.decimals
				}))
			};
		} catch (error) {
			this.handleError(error, 'getBalance');
		}
	}

	async signTransaction(unsignedTx: any): Promise<any> {
		// With ErgoPay, a dApp typically provides an ErgoPay request URL that the wallet app can process.
		// To keep compatibility with existing code paths, we accept:
		// - a full ErgoPay URL string
		// - { ergoPayUrl: string }
		// - { ergoPayPath: string } (relative to configured `ergoPayUrl`)
		const url = resolveErgoPayRequestUrl(unsignedTx);
		if (!url) {
			throw new Error('ErgoPay adapter expects an ErgoPay request URL (string) or {ergoPayUrl}/{ergoPayPath}');
		}

		ergoPayUiState.show(url, 'request');
		try {
			const opened = window.open(url, '_blank', 'noopener,noreferrer');
			if (!opened) window.location.href = url;
		} catch (_err) {
			// ignore
		}
		return { ergoPayUrl: url };
	}

	async submitTransaction(signedTx: any): Promise<string> {
		// Wallet apps submit ErgoPay transactions themselves.
		// If a caller passes an ErgoPay URL (or the object returned from signTransaction), open it and return empty tx id.
		const url = resolveErgoPayRequestUrl(signedTx);

		if (!url) {
			throw new Error('ErgoPay adapter expects an ErgoPay URL (string) for submitTransaction');
		}

		ergoPayUiState.show(url, 'request');
		try {
			const opened = window.open(url, '_blank', 'noopener,noreferrer');
			if (!opened) window.location.href = url;
		} catch (_err) {
			// ignore
		}

		return '';
	}

	async getNetworkId(): Promise<string> {
		if (!this.connectedAddress) {
			throw new Error('Wallet not connected');
		}
		// Heuristic: mainnet P2PK addresses typically start with '9'
		return this.connectedAddress.startsWith('9') ? 'mainnet' : 'testnet';
	}

	async getCurrentHeight(): Promise<number> {
		try {
			const response = await fetch(get(explorerUri) + '/api/v1/blocks?limit=1&offset=0');
			if (!response.ok) {
				throw new Error(`Failed to fetch current height: ${response.status}`);
			}

			const data = await response.json();
			if (data.items && data.items.length > 0) {
				return data.items[0].height;
			}

			throw new Error('Could not determine current blockchain height');
		} catch (error) {
			this.handleError(error, 'getCurrentHeight');
		}
	}

	isInstalled(): boolean {
		// ErgoPay is not a browser extension; on desktop we can still display a QR/deeplink.
		// Backend availability is validated during connect().
		return typeof window !== 'undefined';
	}
}

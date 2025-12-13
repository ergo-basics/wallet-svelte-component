import { BaseWalletAdapter } from './base';
import type { WalletBalance, WalletDownloadUrls } from '../types';
import { explorerUri } from '../config';
import { get } from 'svelte/store';

/**
 * ErgoPay Wallet Adapter
 * 
 * Implements wallet connection via ErgoPay protocol (QR codes and deep links).
 * Unlike browser extension wallets, ErgoPay works with mobile and desktop wallet apps.
 * 
 * Key differences:
 * - No persistent connection (stateless)
 * - QR code based for cross-device compatibility
 * - Uses ergopay:// protocol for deep links
 * - Requires user to scan QR codes for operations
 */
export class ErgoPayWalletAdapter extends BaseWalletAdapter {
    id = 'ergopay';
    name = 'ErgoPay';
    icon = '/wallet-icons/ergopay.svg';
    downloadUrls: WalletDownloadUrls = {
        android: 'https://ergoplatform.org/en/mobile-wallets/',
        ios: 'https://ergoplatform.org/en/mobile-wallets/',
        mobile: 'https://ergoplatform.org/en/mobile-wallets/',
        desktop: 'https://ergoplatform.org/en/wallets/'
    };

    private connectedAddress: string | null = null;
    private connectedAddresses: string[] = [];
    private networkId: string = 'mainnet';
    private readonly STORAGE_KEY = 'ergopay_connected_address';
    private readonly STORAGE_ADDRESSES_KEY = 'ergopay_connected_addresses';

    constructor() {
        super();
        this.loadStoredConnection();
    }

    /**
     * Load previously connected address from localStorage
     */
    private loadStoredConnection(): void {
        if (typeof localStorage !== 'undefined') {
            const storedAddress = localStorage.getItem(this.STORAGE_KEY);
            const storedAddresses = localStorage.getItem(this.STORAGE_ADDRESSES_KEY);

            if (storedAddress) {
                this.connectedAddress = storedAddress;
                this.connectedAddresses = storedAddresses ? JSON.parse(storedAddresses) : [storedAddress];
            }
        }
    }

    /**
     * Save connection to localStorage
     */
    private saveConnection(address: string, addresses: string[]): void {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(this.STORAGE_KEY, address);
            localStorage.setItem(this.STORAGE_ADDRESSES_KEY, JSON.stringify(addresses));
        }
    }

    /**
     * Clear stored connection
     */
    private clearConnection(): void {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(this.STORAGE_KEY);
            localStorage.removeItem(this.STORAGE_ADDRESSES_KEY);
        }
    }

    /**
     * Connect to wallet via ErgoPay
     * 
     * For ErgoPay, "connection" means getting the user's address.
     * This is done by:
     * 1. Generating an ErgoPay URL requesting the address
     * 2. Displaying a QR code for the user to scan
     * 3. Receiving the address (via callback or manual input)
     * 4. Storing the address for future use
     */
    async connect(): Promise<boolean> {
        try {
            // For now, we'll use a simplified approach where the user manually enters their address
            // In a full implementation, this would show a QR code and wait for the wallet to respond

            // Check if already connected
            if (this.connectedAddress) {
                this.emit('connect');
                return true;
            }

            // In a real implementation, this would:
            // 1. Generate ergopay://getAddress URL
            // 2. Show QR code
            // 3. Wait for wallet to scan and respond
            // 4. Receive address via callback

            // For now, we'll simulate by prompting for address (temporary solution)
            // This will be replaced with proper QR code flow
            const address = await this.requestAddressFromUser();

            if (!address) {
                throw new Error('No address provided');
            }

            this.connectedAddress = address;
            this.connectedAddresses = [address]; // In real implementation, wallet would provide all addresses

            this.saveConnection(address, this.connectedAddresses);
            this.emit('connect');

            return true;
        } catch (error) {
            this.handleError(error, 'connect');
        }
    }

    /**
     * Temporary method to request address from user
     * This will be replaced with QR code flow in production
     */
    private async requestAddressFromUser(): Promise<string | null> {
        // This is a placeholder - in production, this would show a QR code
        // and wait for the wallet app to scan and provide the address

        if (typeof window !== 'undefined' && window.prompt) {
            return window.prompt('Enter your Ergo address to connect via ErgoPay:');
        }

        return null;
    }

    /**
     * Disconnect from wallet
     */
    async disconnect(): Promise<void> {
        try {
            this.connectedAddress = null;
            this.connectedAddresses = [];
            this.clearConnection();
            this.emit('disconnect');
        } catch (error) {
            this.handleError(error, 'disconnect');
        }
    }

    /**
     * Check if wallet is connected
     */
    async isConnected(): Promise<boolean> {
        return this.connectedAddress !== null;
    }

    /**
     * Get all wallet addresses
     */
    async getAddresses(): Promise<string[]> {
        try {
            if (!this.connectedAddress) {
                throw new Error('Wallet not connected');
            }
            return this.connectedAddresses;
        } catch (error) {
            this.handleError(error, 'getAddresses');
        }
    }

    /**
     * Get change address (primary address)
     */
    async getChangeAddress(): Promise<string> {
        try {
            if (!this.connectedAddress) {
                throw new Error('Wallet not connected');
            }
            return this.connectedAddress;
        } catch (error) {
            this.handleError(error, 'getChangeAddress');
        }
    }

    /**
     * Get wallet balance using Explorer API
     * Same as Nautilus implementation since we don't need wallet API
     */
    async getBalance(address?: string): Promise<WalletBalance> {
        try {
            if (!this.connectedAddress && !address) {
                throw new Error('Wallet not connected');
            }

            const addr = address || this.connectedAddress!;

            // Use Explorer API to get balance
            const response = await fetch(get(explorerUri) + `/api/v1/addresses/${addr}/balance/confirmed`);
            if (!response.ok) {
                throw new Error(`API request failed with status: ${response.status}`);
            }

            const data = await response.json();

            return {
                nanoErgs: BigInt(data.nanoErgs),
                tokens: data.tokens.map((token: any) => ({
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

    /**
     * Sign transaction via ErgoPay
     * 
     * This generates an ErgoPay URL with the transaction data,
     * displays a QR code for the user to scan with their wallet app,
     * and waits for the signed transaction to be returned.
     */
    async signTransaction(unsignedTx: any): Promise<any> {
        try {
            if (!this.connectedAddress) {
                throw new Error('Wallet not connected');
            }

            // In a full implementation, this would:
            // 1. Encode the unsigned transaction
            // 2. Generate ergopay://sign?reducedTx=... URL
            // 3. Show QR code
            // 4. Wait for wallet to scan, sign, and respond
            // 5. Return signed transaction

            // For now, throw an error indicating QR code flow is needed
            throw new Error('Transaction signing requires QR code flow - please implement ErgoPayQRCode component');
        } catch (error) {
            this.handleError(error, 'signTransaction');
        }
    }

    /**
     * Submit signed transaction to the network
     */
    async submitTransaction(signedTx: any): Promise<string> {
        try {
            if (!this.connectedAddress) {
                throw new Error('Wallet not connected');
            }

            // Submit transaction via Explorer API
            const response = await fetch(get(explorerUri) + '/api/v0/transactions/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(signedTx)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Transaction submission failed: ${error}`);
            }

            const txId = await response.text();
            return txId;
        } catch (error) {
            this.handleError(error, 'submitTransaction');
        }
    }

    /**
     * Get network ID
     */
    async getNetworkId(): Promise<string> {
        return this.networkId;
    }

    /**
     * Get current blockchain height
     */
    async getCurrentHeight(): Promise<number> {
        try {
            const response = await fetch(get(explorerUri) + '/api/v1/blocks?limit=1');
            if (!response.ok) {
                throw new Error(`API request failed with status: ${response.status}`);
            }

            const data = await response.json();
            return data.items[0]?.height || 0;
        } catch (error) {
            this.handleError(error, 'getCurrentHeight');
        }
    }

    /**
     * Check if ErgoPay is "installed"
     * 
     * ErgoPay doesn't require installation - it works with any compatible wallet app.
     * We always return true since users can use it with mobile/desktop wallets.
     */
    isInstalled(): boolean {
        return true; // ErgoPay doesn't require browser extension
    }

    /**
     * Generate ErgoPay URL for address request
     */
    generateAddressRequestUrl(): string {
        // In production, this would generate a proper ErgoPay URL
        // For now, return a placeholder
        return 'ergopay://getAddress';
    }

    /**
     * Generate ErgoPay URL for transaction signing
     */
    generateSigningUrl(reducedTx: string, message?: string): string {
        const params = new URLSearchParams({
            reducedTx,
            ...(message && { message })
        });
        return `ergopay://sign?${params.toString()}`;
    }
}

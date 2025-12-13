import { BaseWalletAdapter } from './base';
import type { WalletBalance, WalletDownloadUrls } from '../types';
import { explorerUri } from '../config';
import { get } from 'svelte/store';

export class ErgoPayWalletAdapter extends BaseWalletAdapter {
    id = 'ergopay';
    name = 'ErgoPay';
    icon = '/wallet-icons/ergopay.svg';
    downloadUrls: WalletDownloadUrls = {
        mobile: 'https://ergopay.io',
        ios: 'https://apps.apple.com/app/ergopay/id1529133754',
        android: 'https://play.google.com/store/apps/details?id=com.satergo'
    };

    private sessionId: string | null = null;
    private connectedAddress: string | null = null;

    async connect(): Promise<boolean> {
        try {
            // ErgoPay uses a web-based authentication flow via QR code
            // Check if ErgoPay is available in the window object
            if (!this.isInstalled()) {
                throw new Error('ErgoPay is not available. Please use the ErgoPay mobile app to scan the QR code.');
            }

            const ergopay = window.ergopay;
            if (!ergopay) {
                throw new Error('ErgoPay connector not available');
            }

            // Initialize connection through ErgoPay
            const result = await ergopay.connect();
            if (result && result.address) {
                this.connectedAddress = result.address;
                this.sessionId = result.sessionId || null;
                this.emit('connect');
                return true;
            }
            return false;
        } catch (error) {
            this.handleError(error, 'connect');
        }
    }

    async disconnect(): Promise<void> {
        try {
            if (this.sessionId && window.ergopay) {
                await window.ergopay.disconnect();
            }
            this.sessionId = null;
            this.connectedAddress = null;
            this.emit('disconnect');
        } catch (error) {
            console.error('ErgoPay disconnect error:', error);
            // Don't throw on disconnect errors, just log them
        }
    }

    async isConnected(): Promise<boolean> {
        try {
            if (!this.connectedAddress || !window.ergopay) return false;
            
            // Verify connection is still valid
            const result = await window.ergopay?.isConnected();
            return result === true;
        } catch (error) {
            console.error('ErgoPay isConnected error:', error);
            return false;
        }
    }

    async getAddresses(): Promise<string[]> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }
            
            if (this.connectedAddress) {
                return [this.connectedAddress];
            }
            
            // Fallback to getting addresses from ErgoPay
            const addresses = await window.ergopay?.get_used_addresses?.();
            return addresses || [this.connectedAddress!];
        } catch (error) {
            this.handleError(error, 'getAddresses');
        }
    }

    async getChangeAddress(): Promise<string> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }
            
            if (!this.connectedAddress) {
                throw new Error('No connected address available');
            }
            
            return this.connectedAddress;
        } catch (error) {
            this.handleError(error, 'getChangeAddress');
        }
    }

    async getBalance(address?: string): Promise<WalletBalance> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            const addr = address || this.connectedAddress;
            if (!addr) {
                throw new Error('No address available for balance query');
            }

            const response = await fetch(get(explorerUri)+`/api/v1/addresses/${addr}/balance/confirmed`);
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
            return { nanoErgs: BigInt(0), tokens: [] };
        }
    }

    async signTransaction(unsignedTx: any): Promise<any> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            // ErgoPay requires creating a payment request and getting user to approve via QR code
            const signedTx = await window.ergopay?.sign_tx?.(unsignedTx);
            if (!signedTx) {
                throw new Error('Transaction signing failed');
            }
            
            return signedTx;
        } catch (error) {
            this.handleError(error, 'signTransaction');
        }
    }

    async submitTransaction(signedTx: any): Promise<string> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            const txId = await window.ergopay?.submit_tx?.(signedTx);
            if (!txId) {
                throw new Error('Transaction submission failed');
            }
            
            return txId;
        } catch (error) {
            this.handleError(error, 'submitTransaction');
        }
    }

    async getNetworkId(): Promise<string> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }
            // Default to mainnet for now
            return 'mainnet';
        } catch (error) {
            this.handleError(error, 'getNetworkId');
        }
    }

    async getCurrentHeight(): Promise<number> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            // Fetch from Ergo Explorer API
            const response = await fetch(get(explorerUri)+'/api/v1/blocks?limit=1&offset=0');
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
        // ErgoPay is available through the web-based API
        return typeof window !== 'undefined' && typeof window.ergopay !== 'undefined';
    }
}

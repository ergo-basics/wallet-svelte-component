import { BaseWalletAdapter } from './base';
import type { WalletBalance, WalletDownloadUrls } from '../types';
import { explorerUri } from '../config';
import { get } from 'svelte/store';

/**
 * ErgoPay Wallet Adapter
 * 
 * ErgoPay is a mobile-first QR code payment protocol for Ergo.
 * Unlike browser extension wallets, it works by:
 * 1. Generating an ErgoPay URL
 * 2. Displaying as QR code
 * 3. User scans with mobile wallet
 * 4. Wallet returns signed transaction
 * 
 * References:
 * - ErgoPay Spec: https://github.com/ergoplatform/eips/blob/master/eip-0020.md
 * - Documentation: https://docs.ergoplatform.com/dev/wallet/payments/ergopay/
 */
export class ErgoPayWalletAdapter extends BaseWalletAdapter {
    id = 'ergopay';
    name = 'ErgoPay';
    icon = '/wallet-icons/ergopay.svg';
    downloadUrls: WalletDownloadUrls = {
        android: 'https://play.google.com/store/apps/details?id=org.ergoplatform.android',
        ios: 'https://apps.apple.com/app/ergo-wallet/id1585581615',
        mobile: 'https://ergoplatform.org/en/mobile_wallets/'
    };

    // ErgoPay-specific state
    private connectedAddress: string | null = null;
    private connectionSessionId: string | null = null;
    private pollingInterval: ReturnType<typeof setInterval> | null = null;
    private qrCodeData: string | null = null;
    
    // ErgoPay connection URL (backend endpoint that generates ErgoPay URLs)
    private readonly ergopayBackendUrl = 'https://ergopay.ergoplatform.org'; // Default ErgoPay service

    /**
     * Connect to wallet via ErgoPay QR code
     * 
     * Flow:
     * 1. Generate connection request URL
     * 2. Return QR code data for display
     * 3. Poll for connection status
     * 4. Once connected, get address and emit connect event
     */
    async connect(): Promise<boolean> {
        try {
            // Generate session ID for this connection attempt
            this.connectionSessionId = this.generateSessionId();
            
            // Create ErgoPay connection URL
            // Format: ergopay://[backend-url]/connect/[session-id]
            const connectUrl = `ergopay://${this.ergopayBackendUrl}/connect/${this.connectionSessionId}`;
            
            this.qrCodeData = connectUrl;
            
            // Start polling for connection
            this.startConnectionPolling();
            
            // For now, return true to indicate QR code is ready
            // Actual connection happens asynchronously via polling
            return true;
        } catch (error) {
            this.handleError(error, 'connect');
        }
    }

    /**
     * Poll backend for connection status
     * When mobile wallet scans QR, it sends address to backend
     * We poll backend to get the address
     */
    private startConnectionPolling(): void {
        let attempts = 0;
        const maxAttempts = 60; // 60 seconds timeout
        
        this.pollingInterval = setInterval(async () => {
            attempts++;
            
            if (attempts > maxAttempts) {
                this.stopConnectionPolling();
                this.emit('disconnect');
                console.warn('ErgoPay connection timeout');
                return;
            }
            
            try {
                // Poll backend for connection status
                const response = await fetch(
                    `${this.ergopayBackendUrl}/api/connect/${this.connectionSessionId}/status`
                );
                
                if (response.ok) {
                    const data = await response.json();
                    
                    if (data.connected && data.address) {
                        this.connectedAddress = data.address;
                        this.stopConnectionPolling();
                        this.emit('connect', { address: this.connectedAddress });
                        
                        // Start balance monitoring
                        this.startBalancePolling();
                    }
                }
            } catch (error) {
                // Continue polling on errors
                console.debug('ErgoPay polling error:', error);
            }
        }, 1000); // Poll every second
    }

    private stopConnectionPolling(): void {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
        }
    }

    private startBalancePolling(): void {
        // TODO: Implement periodic balance updates if needed
        // For now, balance is fetched on-demand via getBalance()
    }

    async disconnect(): Promise<void> {
        try {
            this.stopConnectionPolling();
            this.connectedAddress = null;
            this.connectionSessionId = null;
            this.qrCodeData = null;
            this.emit('disconnect');
        } catch (error) {
            this.handleError(error, 'disconnect');
        }
    }

    async isConnected(): Promise<boolean> {
        return this.connectedAddress !== null;
    }

    async getAddresses(): Promise<string[]> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }
            return [this.connectedAddress!];
        } catch (error) {
            this.handleError(error, 'getAddresses');
        }
    }

    async getChangeAddress(): Promise<string> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }
            return this.connectedAddress!;
        } catch (error) {
            this.handleError(error, 'getChangeAddress');
        }
    }

    /**
     * Get balance from Ergo Explorer API
     * Since ErgoPay doesn't provide balance directly, we query the explorer
     */
    async getBalance(address?: string): Promise<WalletBalance> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            const addr = address || this.connectedAddress!;

            // Use Ergo Explorer API (same as Nautilus adapter)
            const response = await fetch(
                `${get(explorerUri)}/api/v1/addresses/${addr}/balance/confirmed`
            );
            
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
     * Flow:
     * 1. Generate ErgoPay signing URL with tx data
     * 2. Display QR code
     * 3. User scans and signs on mobile
     * 4. Poll for signed transaction
     * 5. Return signed tx
     */
    async signTransaction(unsignedTx: any): Promise<any> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            // Generate session ID for this signing request
            const signingSessionId = this.generateSessionId();
            
            // Send unsigned tx to backend
            const response = await fetch(
                `${this.ergopayBackendUrl}/api/sign/${signingSessionId}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        unsignedTx,
                        address: this.connectedAddress,
                        reducedTx: unsignedTx // ErgoPay typically uses reduced tx format
                    })
                }
            );

            if (!response.ok) {
                throw new Error('Failed to create signing request');
            }

            // Generate signing URL
            const signingUrl = `ergopay://${this.ergopayBackendUrl}/sign/${signingSessionId}`;
            
            // Store QR code for UI to retrieve
            this.qrCodeData = signingUrl;

            // Poll for signed transaction
            return await this.pollForSignedTransaction(signingSessionId);
        } catch (error) {
            this.handleError(error, 'signTransaction');
        }
    }

    private async pollForSignedTransaction(sessionId: string): Promise<any> {
        const maxAttempts = 120; // 2 minutes timeout for signing
        
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                const response = await fetch(
                    `${this.ergopayBackendUrl}/api/sign/${sessionId}/result`
                );
                
                if (response.ok) {
                    const data = await response.json();
                    
                    if (data.signedTx) {
                        return data.signedTx;
                    }
                    
                    if (data.error || data.cancelled) {
                        throw new Error(data.error || 'User cancelled signing');
                    }
                }
            } catch (error) {
                if (attempt === maxAttempts - 1) {
                    throw error;
                }
            }
            
            // Wait 1 second before next poll
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        throw new Error('Signing request timeout');
    }

    /**
     * Submit signed transaction to network
     * Uses Ergo Explorer API
     */
    async submitTransaction(signedTx: any): Promise<string> {
        try {
            if (!(await this.isConnected())) {
                throw new Error('Wallet not connected');
            }

            const response = await fetch(
                `${get(explorerUri)}/api/v0/transactions/send`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(signedTx)
                }
            );

            if (!response.ok) {
                throw new Error(`Transaction submission failed: ${response.status}`);
            }

            const txId = await response.text();
            return txId;
        } catch (error) {
            this.handleError(error, 'submitTransaction');
        }
    }

    async getNetworkId(): Promise<string> {
        try {
            // ErgoPay supports mainnet by default
            // TODO: Add testnet support via configuration
            return 'mainnet';
        } catch (error) {
            this.handleError(error, 'getNetworkId');
        }
    }

    async getCurrentHeight(): Promise<number> {
        try {
            const response = await fetch(`${get(explorerUri)}/api/v1/blocks?limit=1`);
            
            if (!response.ok) {
                throw new Error('Failed to get current height');
            }

            const data = await response.json();
            return data.items[0]?.height || 0;
        } catch (error) {
            this.handleError(error, 'getCurrentHeight');
        }
    }

    /**
     * ErgoPay is always "installed" as it doesn't require browser extension
     * It's available as long as user has a mobile wallet that supports ErgoPay
     */
    isInstalled(): boolean {
        return true;
    }

    /**
     * Get current QR code data for display in UI
     */
    getQRCodeData(): string | null {
        return this.qrCodeData;
    }

    /**
     * Generate unique session ID for connection/signing requests
     */
    private generateSessionId(): string {
        return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    }
}

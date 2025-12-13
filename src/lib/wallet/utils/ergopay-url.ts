/**
 * ErgoPay URL Generation Utilities
 * 
 * Utilities for generating ErgoPay protocol URLs for various operations.
 * ErgoPay uses the ergopay:// protocol for deep linking to wallet apps.
 */

export interface ErgoPayRequest {
    /**
     * The type of request
     */
    type: 'getAddress' | 'sign' | 'payment';

    /**
     * Reduced transaction (for signing)
     */
    reducedTx?: string;

    /**
     * Payment amount in nanoErgs (for payment requests)
     */
    amount?: string;

    /**
     * Recipient address (for payment requests)
     */
    recipient?: string;

    /**
     * Optional message to display to user
     */
    message?: string;

    /**
     * Callback URL to receive response
     */
    replyTo?: string;
}

/**
 * Generate an ErgoPay URL for requesting user's address
 */
export function generateAddressRequestUrl(replyTo?: string, message?: string): string {
    const params = new URLSearchParams();

    if (replyTo) {
        params.append('replyTo', replyTo);
    }

    if (message) {
        params.append('message', message);
    }

    const queryString = params.toString();
    return `ergopay://getAddress${queryString ? '?' + queryString : ''}`;
}

/**
 * Generate an ErgoPay URL for transaction signing
 */
export function generateSigningUrl(
    reducedTx: string,
    message?: string,
    replyTo?: string
): string {
    const params = new URLSearchParams({
        reducedTx
    });

    if (message) {
        params.append('message', message);
    }

    if (replyTo) {
        params.append('replyTo', replyTo);
    }

    return `ergopay://sign?${params.toString()}`;
}

/**
 * Generate an ErgoPay URL for payment request
 */
export function generatePaymentUrl(
    recipient: string,
    amount: string,
    message?: string,
    replyTo?: string
): string {
    const params = new URLSearchParams({
        recipient,
        amount
    });

    if (message) {
        params.append('message', message);
    }

    if (replyTo) {
        params.append('replyTo', replyTo);
    }

    return `ergopay://payment?${params.toString()}`;
}

/**
 * Parse an ErgoPay URL to extract parameters
 */
export function parseErgoPayUrl(url: string): ErgoPayRequest | null {
    try {
        const urlObj = new URL(url);

        if (urlObj.protocol !== 'ergopay:') {
            return null;
        }

        const path = urlObj.pathname.replace('//', '');
        const params = new URLSearchParams(urlObj.search);

        const request: ErgoPayRequest = {
            type: path as any,
            reducedTx: params.get('reducedTx') || undefined,
            amount: params.get('amount') || undefined,
            recipient: params.get('recipient') || undefined,
            message: params.get('message') || undefined,
            replyTo: params.get('replyTo') || undefined
        };

        return request;
    } catch (error) {
        console.error('Failed to parse ErgoPay URL:', error);
        return null;
    }
}

/**
 * Encode transaction data for ErgoPay
 * Converts transaction object to base64-encoded reduced transaction
 */
export function encodeTransactionForErgoPay(tx: any): string {
    try {
        // In a real implementation, this would use @fleet-sdk/core
        // to create a proper reduced transaction
        const txJson = JSON.stringify(tx);
        return btoa(txJson); // Base64 encode
    } catch (error) {
        console.error('Failed to encode transaction:', error);
        throw new Error('Transaction encoding failed');
    }
}

/**
 * Decode ErgoPay transaction data
 */
export function decodeErgoPayTransaction(reducedTx: string): any {
    try {
        const decoded = atob(reducedTx); // Base64 decode
        return JSON.parse(decoded);
    } catch (error) {
        console.error('Failed to decode transaction:', error);
        throw new Error('Transaction decoding failed');
    }
}

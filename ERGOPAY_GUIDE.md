# ErgoPay Wallet Integration Guide

This guide explains how to use the ErgoPay wallet adapter in your Ergo application.

## Overview

The ErgoPay adapter provides seamless integration with the ErgoPay mobile wallet, allowing users to:
- Connect their Ergo wallet via ErgoPay
- View wallet balances
- Sign and submit transactions

ErgoPay is a mobile-first wallet solution available on iOS and Android, making it ideal for mobile users.

## Setup

The ErgoPay adapter is automatically included in the wallet component library. No additional setup is required beyond the standard wallet component integration.

## Basic Usage

### 1. Display Wallet Connection Button

```svelte
<script>
  import { WalletButton } from 'wallet-svelte-component';
</script>

<WalletButton />
```

The `WalletButton` component will automatically display ErgoPay as an available option.

### 2. Connect to ErgoPay

Users can connect via the UI button, or programmatically:

```svelte
<script>
  import { walletManager } from 'wallet-svelte-component';
  
  async function connectErgoPay() {
    const connected = await walletManager.connectWallet('ergopay');
    if (connected) {
      console.log('Connected to ErgoPay');
    }
  }
</script>

<button on:click={connectErgoPay}>Connect ErgoPay</button>
```

### 3. Access Wallet Information

```svelte
<script>
  import { 
    walletConnected,
    walletAddress,
    walletBalance 
  } from 'wallet-svelte-component';
</script>

{#if $walletConnected}
  <p>Address: {$walletAddress}</p>
  <p>Balance: {Number($walletBalance.nanoErgs) / 1e9} ERG</p>
{/if}
```

### 4. Sign Transactions

The adapter supports transaction signing:

```svelte
<script>
  import { walletManager } from 'wallet-svelte-component';
  import { get } from 'svelte/store';
  import { walletStore } from 'wallet-svelte-component';
  
  async function signTransaction(unsignedTx) {
    const state = get(walletStore);
    if (!state.connectedWallet) {
      throw new Error('Wallet not connected');
    }
    
    const signedTx = await state.connectedWallet.adapter.signTransaction(unsignedTx);
    return signedTx;
  }
</script>
```

## ErgoPay-Specific Behavior

### Connection Flow

ErgoPay uses a web-based authentication flow. When connecting:
1. User clicks "Connect ErgoPay"
2. ErgoPay mobile app is activated (or can be scanned via QR)
3. User approves the connection in the mobile app
4. The wallet connection is established

### Network Support

Currently, the adapter defaults to:
- **Network**: Mainnet
- **Network ID**: `'mainnet'`

### Limitations

- ErgoPay is mobile-focused, so it may not be available on desktop browsers
- Transactions require mobile app interaction
- Balance queries use the Ergo Explorer API (like other adapters)

## Downloading ErgoPay

Users can download ErgoPay from:

- **iOS**: https://apps.apple.com/app/ergopay/id1529133754
- **Android**: https://play.google.com/store/apps/details?id=com.satergo
- **Web**: https://ergopay.io

## Troubleshooting

### "ErgoPay is not available" Error

This message appears when:
- The ErgoPay app is not installed on the user's device
- The browser doesn't support the ErgoPay API
- The user is on a desktop without ErgoPay support

**Solution**: Guide users to download the ErgoPay app from the appropriate store.

### Connection Timeout

If connection takes longer than 30 seconds, it will timeout with an error message.

**Solution**: Check that the ErgoPay app is properly installed and the user has approved the connection request.

### Balance Fetch Fails

If balance fetching fails, the adapter defaults to showing 0 ERG.

**Solution**: This usually resolves automatically when the Explorer API becomes available.

## API Reference

### ErgoPayWalletAdapter

All methods follow the standard `ErgoWalletAdapter` interface:

```typescript
class ErgoPayWalletAdapter {
  // Wallet identification
  id: string;           // 'ergopay'
  name: string;         // 'ErgoPay'
  icon: string;         // '/wallet-icons/ergopay.svg'
  downloadUrls: WalletDownloadUrls;

  // Connection methods
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  isConnected(): Promise<boolean>;

  // Address management
  getAddresses(): Promise<string[]>;
  getChangeAddress(): Promise<string>;

  // Balance queries
  getBalance(address?: string): Promise<WalletBalance>;

  // Transaction methods
  signTransaction(unsignedTx: any): Promise<any>;
  submitTransaction(signedTx: any): Promise<string>;

  // Network info
  getNetworkId(): Promise<string>;
  getCurrentHeight(): Promise<number>;

  // Event handling
  on(event: WalletEvent, callback: (data: any) => void): void;
  off(event: WalletEvent, callback: (data: any) => void): void;

  // Installation detection
  isInstalled(): boolean;
}
```

## Window API

The ErgoPay adapter uses the following window API:

```typescript
window.ergopay?: {
  connect(): Promise<{ address: string; sessionId?: string }>;
  disconnect(): Promise<void>;
  isConnected(): Promise<boolean>;
  get_used_addresses?(): Promise<string[]>;
  get_change_address?(): Promise<string>;
  sign_tx?(unsignedTx: any): Promise<any>;
  submit_tx?(signedTx: any): Promise<string>;
  get_current_height?(): Promise<number>;
};
```

## Resources

- [ErgoPay Documentation](https://docs.ergoplatform.com/dev/wallet/payments/ergopay/ergo-pay/)
- [Ergo Platform Documentation](https://docs.ergoplatform.com/)
- [ErgoPay Official Site](https://ergopay.io)

## Testing

To test ErgoPay integration:

1. **Setup**: Clone both `wallet-svelte-component` and your application
2. **Link locally**: Run `npm run package` in the wallet-svelte-component project
3. **Update dependency**: Change `package.json` to use `"ergo-basics/wallet-svelte-component": "file:../wallet-svelte-component"`
4. **Test**: Verify the following:
   - User can see ErgoPay in the wallet selection modal
   - User can access their wallet via ErgoPay
   - Wallet data is displayed correctly in the component
   - Transactions can be signed through the adapter

## Examples

See the main project that uses this component for complete implementation examples.

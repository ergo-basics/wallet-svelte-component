<script lang="ts">
    import {
        walletManager,
        walletConnected,
        walletAddress,
        walletBalance,
        walletConnecting,
    } from "$lib/wallet/wallet-manager";
    import { Button } from "$lib/components/ui/button";
    import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
    import { Badge } from "$lib/components/ui/badge";
    import WalletModal from "./WalletModal.svelte";
    import ErgoPayRequestHandler from "./ErgoPayRequestHandler.svelte";
    import {
        Copy,
        ExternalLink,
        LogOut,
        Wallet,
        RefreshCw,
    } from "lucide-svelte";

    export let explorerUrl = "https://explorer.ergoplatform.com/en/addresses/";

    let showModal = false;
    let copySuccess = false;

    function openWalletModal() {
        showModal = true;
        walletManager.openModal();
    }

    function disconnectWallet() {
        walletManager.disconnectWallet();
    }

    function refreshBalance() {
        walletManager.refreshBalance();
    }

    async function copyAddress() {
        if ($walletAddress) {
            try {
                await navigator.clipboard.writeText($walletAddress);
                copySuccess = true;
                setTimeout(() => (copySuccess = false), 2000);
            } catch (err) {
                console.error("Failed to copy address:", err);
            }
        }
    }

    function openExplorer() {
        if ($walletAddress) {
            window.open(`${explorerUrl}${$walletAddress}`, "_blank");
        }
    }

    function formatAddress(address: string): string {
        if (!address) return "";
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }

    function formatBalance(nanoErgs: bigint): string {
        const erg = Number(nanoErgs) / 1e9;
        return erg.toFixed(3);
    }
</script>

{#if $walletConnected}
    <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild let:builder>
            <Button
                builders={[builder]}
                variant="outline"
                class="wallet-connected-button"
            >
                <div class="flex items-center space-x-2">
                    <div
                        class="w-2 h-2 bg-green-500 rounded-full animate-pulse"
                    ></div>
                    <span class="font-mono text-sm"
                        >{formatAddress($walletAddress)}</span
                    >
                    <Badge variant="secondary" class="text-xs font-semibold">
                        {formatBalance($walletBalance.nanoErgs)} ERG
                    </Badge>
                </div>
            </Button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Content class="wallet-dropdown-content" align="end">
            <div class="wallet-header">
                <span class="text-base font-semibold">Wallet Connected</span>
                <div class="flex items-center space-x-1.5">
                    <div
                        class="w-2 h-2 bg-green-500 rounded-full animate-pulse"
                    ></div>
                    <span class="text-xs text-green-500 font-medium"
                        >Online</span
                    >
                </div>
            </div>

            <DropdownMenu.Separator />

            <!-- Address Section -->
            <div class="wallet-section">
                <div class="section-label">Address</div>
                <div class="flex items-center justify-between gap-2">
                    <div class="address-code flex items-center gap-2">
                        <div
                            class="w-2 h-2 rounded-full animate-pulse"
                            style="background-color: #22c55e;"
                        ></div>
                        <span class="font-mono"
                            >{formatAddress($walletAddress)}</span
                        >
                    </div>
                    <div class="flex space-x-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            class="icon-button"
                            on:click={copyAddress}
                            title="Copy address"
                        >
                            <Copy class="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            class="icon-button"
                            on:click={openExplorer}
                            title="View in explorer"
                        >
                            <ExternalLink class="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
                {#if copySuccess}
                    <div class="text-xs text-green-500 mt-1.5 font-medium">
                        ✓ Address copied!
                    </div>
                {/if}
            </div>

            <DropdownMenu.Separator />

            <!-- Balance Section -->
            <div class="wallet-section">
                <div class="flex items-center justify-between mb-3">
                    <div class="section-label">Balance</div>
                    <Button
                        variant="ghost"
                        size="sm"
                        class="icon-button"
                        on:click={refreshBalance}
                        title="Refresh balance"
                    >
                        <RefreshCw class="h-3.5 w-3.5" />
                    </Button>
                </div>

                <div class="space-y-2">
                    <div class="balance-row">
                        <span class="text-sm font-medium">ERG</span>
                        <span class="text-sm font-bold">
                            {formatBalance($walletBalance.nanoErgs)}
                        </span>
                    </div>

                    {#if $walletBalance.tokens && $walletBalance.tokens.length > 0}
                        <div class="section-label mt-3 mb-2">Tokens</div>
                        <div class="space-y-1.5">
                            {#each $walletBalance.tokens.slice(0, 3) as token}
                                <div class="token-row">
                                    <span class="font-mono text-xs"
                                        >{token.tokenId.slice(0, 12)}...</span
                                    >
                                    <span class="font-semibold"
                                        >{Number(
                                            token.amount,
                                        ).toLocaleString()}</span
                                    >
                                </div>
                            {/each}
                            {#if $walletBalance.tokens.length > 3}
                                <div
                                    class="text-xs text-muted-foreground text-center mt-2"
                                >
                                    +{$walletBalance.tokens.length - 3} more tokens
                                </div>
                            {/if}
                        </div>
                    {/if}
                </div>
            </div>

            <DropdownMenu.Separator />

            <div class="p-2">
                <Button
                    variant="ghost"
                    class="disconnect-button"
                    on:click={disconnectWallet}
                >
                    <LogOut class="h-4 w-4 mr-2" />
                    Disconnect
                </Button>
            </div>
        </DropdownMenu.Content>
    </DropdownMenu.Root>
{:else}
    <Button
        on:click={openWalletModal}
        disabled={$walletConnecting}
        class="wallet-connect-button"
    >
        {#if $walletConnecting}
            <RefreshCw class="h-4 w-4 mr-2 animate-spin" />
            Connecting...
        {:else}
            <div
                class="w-2 h-2 rounded-full mr-2"
                style="background-color: #ef4444;"
            ></div>
            Connect Wallet
        {/if}
    </Button>
{/if}

<WalletModal bind:open={showModal} />

<ErgoPayRequestHandler />

<style>
    :global(.wallet-connected-button) {
        background-color: hsl(var(--background));
        border-color: hsl(var(--border));
        transition: all 0.2s ease;
        padding: 0.5rem 1rem;
    }

    :global(.wallet-connected-button:hover) {
        background-color: hsl(var(--accent) / 0.5);
        box-shadow:
            0 4px 6px -1px rgb(0 0 0 / 0.1),
            0 2px 4px -2px rgb(0 0 0 / 0.1);
    }

    :global(.wallet-connect-button) {
        background-color: hsl(var(--primary));
        color: hsl(var(--primary-foreground));
        transition: all 0.2s ease;
    }

    :global(.wallet-connect-button:hover) {
        background-color: hsl(var(--primary) / 0.9);
    }

    /* Dropdown Content */
    :global(.wallet-dropdown-content) {
        min-width: 360px;
        max-width: 400px;
        padding: 0;
        background: hsl(var(--background));
        border: 1px solid hsl(var(--border));
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
    }

    /* Header */
    :global(.wallet-header) {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 1rem 1.25rem;
        background: hsl(var(--muted) / 0.3);
    }

    /* Sections */
    :global(.wallet-section) {
        padding: 1rem 1.25rem;
    }

    :global(.section-label) {
        font-size: 0.75rem;
        font-weight: 500;
        color: hsl(var(--muted-foreground));
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.5rem;
    }

    /* Address Code */
    :global(.address-code) {
        font-size: 0.875rem;
        background-color: hsl(var(--muted) / 0.5);
        padding: 0.5rem 0.75rem;
        border-radius: 6px;
        font-family: ui-monospace, monospace;
        border: 1px solid hsl(var(--border));
    }

    /* Icon Buttons */
    :global(.icon-button) {
        height: 2rem;
        width: 2rem;
        padding: 0;
        border-radius: 6px;
        transition: all 0.15s ease;
    }

    :global(.icon-button:hover) {
        background-color: hsl(var(--accent));
        transform: scale(1.05);
    }

    /* Balance Row */
    :global(.balance-row) {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.75rem;
        background: hsl(var(--muted) / 0.3);
        border-radius: 8px;
        border: 1px solid hsl(var(--border) / 0.5);
    }

    /* Token Row */
    :global(.token-row) {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.5rem 0.75rem;
        background: hsl(var(--muted) / 0.2);
        border-radius: 6px;
        font-size: 0.875rem;
        border: 1px solid hsl(var(--border) / 0.3);
    }

    /* Disconnect Button */
    :global(.disconnect-button) {
        width: 100%;
        justify-content: flex-start;
        color: #ef4444;
        font-weight: 500;
        padding: 0.75rem 1rem;
        border-radius: 8px;
        transition: all 0.2s ease;
    }

    :global(.disconnect-button:hover) {
        background-color: rgba(239, 68, 68, 0.1);
        color: #dc2626;
    }

    :global(.disconnect-button:active) {
        background-color: rgba(239, 68, 68, 0.15);
    }
</style>

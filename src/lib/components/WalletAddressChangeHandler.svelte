<script lang="ts">
    import { onMount } from "svelte";
    import { walletAddress } from "../wallet/wallet-manager";
    import * as Dialog from "./ui/dialog";
    import { Button } from "./ui/button";
    import * as Alert from "./ui/alert";
    import { AlertCircle, RefreshCw, RotateCw } from "lucide-svelte";

    let previousAddress: string | null = null;
    let showRefreshDialog = false;
    let isRefreshing = false;
    let isInitialized = false; // ✅ prevents false triggers on first load

    // Track wallet address changes safely
    $: {
        if (!isInitialized) {
            previousAddress = $walletAddress || null;
            isInitialized = true;
        } else if ($walletAddress !== previousAddress) {
            if (previousAddress && $walletAddress) {
                console.log(
                    "WalletAddressChangeHandler: Address changed from",
                    previousAddress,
                    "to",
                    $walletAddress
                );
                handleAddressChange();
            }
            previousAddress = $walletAddress || null;
        }
    }

    function handleAddressChange() {
        showRefreshDialog = true;
    }

    async function handleSoftRefresh() {
        isRefreshing = true;
        showRefreshDialog = false;

        // Notify app without full reload
        window.dispatchEvent(
            new CustomEvent("wallet-address-changed", {
                detail: { newAddress: $walletAddress },
            })
        );

        setTimeout(() => {
            isRefreshing = false;
        }, 1000);
    }

    function handleHardRefresh() {
        sessionStorage.setItem("wallet_address_changed", "true");
        window.location.reload();
    }

    onMount(() => {
        if (sessionStorage.getItem("wallet_address_changed") === "true") {
            sessionStorage.removeItem("wallet_address_changed");
            console.log("Wallet address change refresh completed");
        }
    });
</script>

<!-- Refresh Dialog -->
<Dialog.Root bind:open={showRefreshDialog}>
    <Dialog.Content class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title class="flex items-center gap-2">
                <AlertCircle class="h-5 w-5 text-orange-500" />
                Wallet Address Changed
            </Dialog.Title>
            <Dialog.Description>
                Your wallet address has changed. Please refresh the page to load
                data for the new address.
            </Dialog.Description>
        </Dialog.Header>

        <Alert.Root class="mt-4 border-orange-200 bg-orange-50">
            <AlertCircle class="h-4 w-4 text-orange-600" />
            <Alert.Title class="text-orange-800">Important</Alert.Title>
            <Alert.Description class="text-orange-700">
                Your contributions, projects, and balances are tied to your
                wallet address. A refresh is required to display the correct
                data for your new address.
            </Alert.Description>
        </Alert.Root>

        <div class="space-y-3 mt-6">
            <div class="space-y-2">
                <Button
                    variant="outline"
                    class="w-full justify-start gap-2"
                    on:click={handleSoftRefresh}
                    disabled={isRefreshing}
                >
                    <RefreshCw class="h-4 w-4" />
                    <div class="text-left">
                        <div class="font-medium">Soft Refresh</div>
                        <div class="text-xs text-muted-foreground">
                            Reload current page data only
                        </div>
                    </div>
                </Button>

                <Button
                    variant="default"
                    class="w-full justify-start gap-2 bg-orange-600 hover:bg-orange-700"
                    on:click={handleHardRefresh}
                >
                    <RotateCw class="h-4 w-4" />
                    <div class="text-left">
                        <div class="font-medium">
                            Hard Refresh (Recommended)
                        </div>
                        <div class="text-xs">
                            Full page reload for complete data refresh
                        </div>
                    </div>
                </Button>
            </div>

            <div class="text-center">
                <Button
                    variant="ghost"
                    size="sm"
                    on:click={() => (showRefreshDialog = false)}
                    class="text-xs text-muted-foreground"
                >
                    Dismiss (Not Recommended)
                </Button>
            </div>
        </div>
    </Dialog.Content>
</Dialog.Root>

<!-- Soft Refresh Loader -->
{#if isRefreshing}
    <div
        class="fixed bottom-4 right-4 bg-background border rounded-lg shadow-lg p-3 flex items-center gap-2 z-50"
    >
        <RefreshCw class="h-4 w-4 animate-spin text-primary" />
        <span class="text-sm">Refreshing data...</span>
    </div>
{/if}

<style>
    :global(.wallet-address-change-dialog) {
        @apply border-orange-200;
    }
</style>


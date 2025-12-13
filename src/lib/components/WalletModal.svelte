<script lang="ts">
    import {
        walletManager,
        walletStore,
        availableWallets,
        walletConnecting,
        walletError,
        walletConnected,
    } from "../wallet/wallet-manager";

    import * as Dialog from "./ui/dialog";
    import { Button } from "./ui/button";
    import { Badge } from "./ui/badge";
    import * as Alert from "./ui/alert";

    import {
        ExternalLink,
        Download,
        Loader2,
        AlertCircle,
    } from "lucide-svelte";

    export let open = false;

    let connectingWalletId: string | null = null;

    interface WalletDownloadUrls {
        browserExtension?: string;
        chrome?: string;
        firefox?: string;
        edge?: string;
        safari?: string;
    }

    // Close modal only on successful connection
    $: if ($walletConnected && !$walletError && open) {
        open = false;
        connectingWalletId = null;
    }

    async function handleWalletConnect(walletId: string) {
        connectingWalletId = walletId;

        try {
            const success = await walletManager.connectWallet(walletId);
            if (!success) {
                connectingWalletId = null;
            }
        } catch (error) {
            console.error("Wallet connection failed:", error);
            connectingWalletId = null;
        }
    }

    function handleInstallWallet(downloadUrls: WalletDownloadUrls) {
        if (typeof window === "undefined") return;

        const userAgent = window.navigator.userAgent.toLowerCase();
        let downloadUrl = downloadUrls.browserExtension;

        if (userAgent.includes("chrome") && downloadUrls.chrome) {
            downloadUrl = downloadUrls.chrome;
        } else if (userAgent.includes("firefox") && downloadUrls.firefox) {
            downloadUrl = downloadUrls.firefox;
        } else if (userAgent.includes("edge") && downloadUrls.edge) {
            downloadUrl = downloadUrls.edge;
        } else if (userAgent.includes("safari") && downloadUrls.safari) {
            downloadUrl = downloadUrls.safari;
        }

        if (downloadUrl) {
            window.open(downloadUrl, "_blank", "noopener,noreferrer");
        }
    }
</script>

<Dialog.Root bind:open>
    <Dialog.Content class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title class="text-center text-xl font-semibold flex justify-center gap-2">
                <span class="w-2 h-2 rounded-full bg-red-500 mt-2"></span>
                Connect Wallet
            </Dialog.Title>
            <Dialog.Description class="text-center text-sm text-muted-foreground">
                Choose your preferred Ergo wallet
            </Dialog.Description>
        </Dialog.Header>

        <div class="space-y-4 py-4">
            {#if $walletError}
                <Alert.Root variant="destructive">
                    <AlertCircle class="h-4 w-4" />
                    <Alert.Title>Connection Error</Alert.Title>
                    <Alert.Description>{$walletError}</Alert.Description>
                </Alert.Root>
            {/if}

            <div class="space-y-2">
                {#each $availableWallets as wallet (wallet.id)}
                    <div class="wallet-option">
                        {#if wallet.installed}
                            <Button
                                variant="outline"
                                class="w-full h-16 justify-between p-4"
                                disabled={$walletConnecting || connectingWalletId === wallet.id}
                                on:click={() => handleWalletConnect(wallet.id)}
                            >
                                <div class="flex items-center gap-3">
                                    <div
                                        class="w-8 h-8 rounded-full flex items-center justify-center"
                                        style="background-color: {wallet.iconBackground}"
                                    >
                                        <img
                                            src={wallet.iconUrl}
                                            alt={wallet.name}
                                            class="w-6 h-6"
                                            on:error={(e) =>
                                                ((e.target as HTMLImageElement).style.display = "none")
                                            }
                                        />
                                    </div>

                                    <div class="text-left">
                                        <div class="font-medium">{wallet.name}</div>
                                        <div class="text-xs text-muted-foreground">
                                            {wallet.shortName ?? wallet.name}
                                        </div>
                                    </div>
                                </div>

                                <div class="flex items-center gap-2">
                                    {#if connectingWalletId === wallet.id}
                                        <Badge variant="secondary">Connecting</Badge>
                                        <Loader2 class="h-4 w-4 animate-spin" />
                                    {:else}
                                        <Badge variant="secondary">Installed</Badge>
                                    {/if}
                                </div>
                            </Button>
                        {:else}
                            <div class="wallet-option-disabled flex justify-between items-center p-4">
                                <div class="flex items-center gap-3 opacity-60">
                                    <div
                                        class="w-8 h-8 rounded-full flex items-center justify-center"
                                        style="background-color: {wallet.iconBackground}"
                                    >
                                        <img
                                            src={wallet.iconUrl}
                                            alt={wallet.name}
                                            class="w-6 h-6"
                                        />
                                    </div>
                                    <div>
                                        <div class="font-medium">{wallet.name}</div>
                                        <div class="text-xs">Not installed</div>
                                    </div>
                                </div>

                                <Button
                                    variant="ghost"
                                    size="sm"
                                    on:click={() => handleInstallWallet(wallet.downloadUrls)}
                                >
                                    <Download class="h-3 w-3 mr-1" />
                                    Install
                                    <ExternalLink class="h-3 w-3 ml-1" />
                                </Button>
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>

            <p class="text-xs text-center text-muted-foreground pt-4">
                New to Ergo wallets?
                <a
                    href="https://ergoplatform.org/en/wallets/"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-primary hover:underline ml-1"
                >
                    Learn more <ExternalLink class="h-3 w-3 inline" />
                </a>
            </p>
        </div>
    </Dialog.Content>
</Dialog.Root>

<style>
    .wallet-option {
        @apply rounded-lg border border-border overflow-hidden;
    }

    .wallet-option-disabled {
        @apply rounded-lg border border-border bg-muted/30;
    }
</style>

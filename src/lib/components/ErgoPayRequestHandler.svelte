<script lang="ts">
	import { onDestroy } from 'svelte';
	import * as Dialog from './ui/dialog';
	import { Button } from './ui/button';
	import { ergoPayUiState, type ErgoPayUiKind } from '../wallet/ergopay-ui';
	import { ExternalLink } from 'lucide-svelte';

	let open = false;
	let url: string | null = null;
	let kind: ErgoPayUiKind = 'request';
	let qrDataUrl = '';

	async function generateQr(nextUrl: string) {
		try {
			const mod = await import('qrcode');
			const QRCode: any = (mod as any).default ?? mod;
			qrDataUrl = await QRCode.toDataURL(nextUrl, { width: 240, margin: 1 });
		} catch (_err) {
			qrDataUrl = '';
		}
	}

	function openWalletApp() {
		if (!url) return;
		try {
			const opened = window.open(url, '_blank', 'noopener,noreferrer');
			if (!opened) window.location.href = url;
		} catch (_err) {
			// ignore
		}
	}

	function close() {
		ergoPayUiState.clear();
	}

	const unsubscribe = ergoPayUiState.subscribe((state) => {
		open = state.open;
		url = state.url;
		kind = state.kind;
		if (state.open && state.url) void generateQr(state.url);
		if (!state.open) qrDataUrl = '';
	});

	onDestroy(unsubscribe);

	$: if (!open) {
		ergoPayUiState.clear();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-center text-xl font-semibold">
				{kind === 'connect' ? 'Connect with ErgoPay' : 'ErgoPay Request'}
			</Dialog.Title>
			<Dialog.Description class="text-center text-sm text-muted-foreground">
				{#if kind === 'connect'}
					Scan this QR in your Ergo Wallet app to connect.
				{:else}
					Scan this QR in your Ergo Wallet app to sign.
				{/if}
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-4 py-4">
			{#if qrDataUrl}
				<div class="flex items-center justify-center">
					<img src={qrDataUrl} alt="ErgoPay QR" class="w-60 h-60" />
				</div>
			{:else}
				<div class="text-center text-sm text-muted-foreground">
					QR generation unavailable. Use the button below.
				</div>
			{/if}

			<div class="flex gap-2">
				<Button class="w-full" on:click={openWalletApp}>
					Open Wallet
					<ExternalLink class="h-4 w-4 ml-2" />
				</Button>
				<Button variant="outline" class="w-full" on:click={close}>Dismiss</Button>
			</div>

			{#if url}
				<div class="text-xs text-muted-foreground break-all">
					{url}
				</div>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>

<script lang="ts">
	import { onMount } from 'svelte';
	import QRCode from 'qrcode';
	import { Copy, ExternalLink } from 'lucide-svelte';

	export let url: string;
	export let title: string = 'Scan with your Ergo wallet';
	export let message: string = '';
	export let size: number = 256;
	export let showDeepLink: boolean = true;
	export let showCopyButton: boolean = true;

	let qrCodeDataUrl: string = '';
	let copied: boolean = false;

	onMount(async () => {
		try {
			qrCodeDataUrl = await QRCode.toDataURL(url, {
				width: size,
				margin: 2,
				color: {
					dark: '#000000',
					light: '#FFFFFF'
				}
			});
		} catch (error) {
			console.error('Failed to generate QR code:', error);
		}
	});

	async function copyToClipboard() {
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => {
				copied = false;
			}, 2000);
		} catch (error) {
			console.error('Failed to copy to clipboard:', error);
		}
	}

	function openDeepLink() {
		window.location.href = url;
	}
</script>

<div class="ergopay-qr-container">
	<div class="qr-header">
		<h3 class="qr-title">{title}</h3>
		{#if message}
			<p class="qr-message">{message}</p>
		{/if}
	</div>

	<div class="qr-code-wrapper">
		{#if qrCodeDataUrl}
			<img src={qrCodeDataUrl} alt="ErgoPay QR Code" class="qr-code-image" />
		{:else}
			<div class="qr-loading">
				<div class="spinner" />
				<p>Generating QR code...</p>
			</div>
		{/if}
	</div>

	<div class="qr-actions">
		{#if showDeepLink}
			<button class="action-button primary" on:click={openDeepLink}>
				<ExternalLink size={16} />
				<span>Open in Wallet App</span>
			</button>
		{/if}

		{#if showCopyButton}
			<button class="action-button secondary" on:click={copyToClipboard}>
				<Copy size={16} />
				<span>{copied ? 'Copied!' : 'Copy Link'}</span>
			</button>
		{/if}
	</div>

	<div class="qr-instructions">
		<p class="instruction-text">
			Scan this QR code with your Ergo wallet app or click "Open in Wallet App" if you're on the
			same device.
		</p>
	</div>
</div>

<style>
	.ergopay-qr-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.5rem;
		padding: 1.5rem;
		background: white;
		border-radius: 12px;
		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
		max-width: 400px;
		margin: 0 auto;
	}

	.qr-header {
		text-align: center;
	}

	.qr-title {
		font-size: 1.25rem;
		font-weight: 600;
		color: #1a1a1a;
		margin: 0 0 0.5rem 0;
	}

	.qr-message {
		font-size: 0.875rem;
		color: #666;
		margin: 0;
	}

	.qr-code-wrapper {
		display: flex;
		justify-content: center;
		align-items: center;
		min-height: 256px;
		padding: 1rem;
		background: #f9f9f9;
		border-radius: 8px;
	}

	.qr-code-image {
		display: block;
		max-width: 100%;
		height: auto;
		border-radius: 4px;
	}

	.qr-loading {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		color: #666;
	}

	.spinner {
		width: 40px;
		height: 40px;
		border: 3px solid #f3f3f3;
		border-top: 3px solid #ff6b35;
		border-radius: 50%;
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		0% {
			transform: rotate(0deg);
		}
		100% {
			transform: rotate(360deg);
		}
	}

	.qr-actions {
		display: flex;
		gap: 0.75rem;
		width: 100%;
	}

	.action-button {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		border: none;
		border-radius: 8px;
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.action-button.primary {
		background: #ff6b35;
		color: white;
	}

	.action-button.primary:hover {
		background: #ff8c42;
		transform: translateY(-1px);
		box-shadow: 0 4px 8px rgba(255, 107, 53, 0.3);
	}

	.action-button.secondary {
		background: #f0f0f0;
		color: #333;
	}

	.action-button.secondary:hover {
		background: #e0e0e0;
	}

	.action-button:active {
		transform: translateY(0);
	}

	.qr-instructions {
		text-align: center;
		padding-top: 0.5rem;
		border-top: 1px solid #e0e0e0;
	}

	.instruction-text {
		font-size: 0.8125rem;
		color: #666;
		margin: 0;
		line-height: 1.5;
	}

	/* Dark mode support */
	@media (prefers-color-scheme: dark) {
		.ergopay-qr-container {
			background: #2a2a2a;
		}

		.qr-title {
			color: #ffffff;
		}

		.qr-message,
		.instruction-text {
			color: #b0b0b0;
		}

		.qr-code-wrapper {
			background: #1a1a1a;
		}

		.action-button.secondary {
			background: #3a3a3a;
			color: #ffffff;
		}

		.action-button.secondary:hover {
			background: #4a4a4a;
		}

		.qr-instructions {
			border-top-color: #3a3a3a;
		}
	}
</style>

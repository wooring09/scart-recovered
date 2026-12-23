<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		subtitle,
		googleLabel,
		googleEnabled = true,
		googleLoading = false,
		onGoogleSignIn,
		children,
		footer
	}: {
		title: string;
		subtitle: string;
		googleLabel: string;
		googleEnabled?: boolean;
		googleLoading?: boolean;
		onGoogleSignIn?: () => void | Promise<void>;
		children: Snippet;
		footer: Snippet;
	} = $props();
</script>

<div class="auth-wrap">
	<h1 class="text-title">{title}</h1>
	<p class="text-secondary">{subtitle}</p>

	{#if googleEnabled}
		<button
			type="button"
			class="normal-btn full google-btn"
			disabled={googleLoading || !onGoogleSignIn}
			onclick={onGoogleSignIn}
		>
			<span class="google-icon" aria-hidden="true">G</span>
			{googleLabel}
		</button>

		<div class="divider" role="separator"><span>또는</span></div>
	{/if}

	{@render children()}

	<div class="link-row">
		{@render footer()}
	</div>
</div>

<style>
	.auth-wrap {
		max-width: 420px;
		margin: 48px auto;
	}

	.full {
		width: 100%;
	}

	.google-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.625rem;
		margin-top: 0.25rem;
	}

	.google-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 9999px;
		background: white;
		color: #4285f4;
		font-weight: 800;
		font-size: 0.875rem;
		line-height: 1;
	}

	.divider {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: 1.25rem 0;
		color: var(--text-muted);
		font-size: 0.875rem;
	}

	.divider::before,
	.divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--border-color);
	}

	.link-row {
		margin-top: 16px;
		text-align: center;
	}

	:global(.auth-wrap .field) {
		display: block;
		margin-bottom: 12px;
	}

	:global(.auth-wrap .field span) {
		display: block;
		margin-bottom: 6px;
	}

	:global(.auth-wrap .full) {
		width: 100%;
		margin-top: 6px;
	}
</style>

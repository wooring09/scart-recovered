<script lang="ts">
	import { removeToast, getToasts } from '$lib/stores/toast';

	const toasts = getToasts();
</script>

<div id="toast-root" aria-live="polite">
	{#each $toasts as toast (toast.id)}
		<div class="toast show is-{toast.status}">
			<div class="toast-text">{toast.message}</div>
			<button type="button" class="toast-close" aria-label="닫기" onclick={() => removeToast(toast.id)}>
				<span class="material-symbols-outlined">close_small</span>
			</button>
		</div>
	{/each}
</div>

<style>
	#toast-root {
		position: fixed;
		top: 4rem;
		right: 1rem;
		z-index: 9999;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 360px;
		pointer-events: none;
	}

	.toast {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.9rem 1.1rem;
		border-radius: 1rem;
		box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
		backdrop-filter: blur(12px);
		border: 1px solid transparent;
		pointer-events: auto;
		font-weight: 600;
		font-size: 0.92rem;
		min-height: 52px;
	}

	.toast.is-success {
		background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
		color: white;
		border-left: 5px solid #059669;
	}

	.toast.is-warning {
		background: linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%);
		color: #7c2d12;
		border-left: 5px solid #d97706;
	}

	.toast.is-error {
		background: linear-gradient(135deg, #ef4444 0%, #f87171 100%);
		color: white;
		border-left: 5px solid #dc2626;
	}

	.toast-text {
		flex: 1;
		word-break: keep-all;
	}

	.toast-close {
		background: rgba(255, 255, 255, 0.25);
		border: none;
		color: inherit;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	@media (max-width: 640px) {
		#toast-root {
			left: 1rem;
			right: 1rem;
			max-width: none;
		}
	}
</style>

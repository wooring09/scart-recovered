<script lang="ts">
	let {
		name,
		imageUrl = null,
		size = 32,
		class: className = ''
	}: {
		name: string;
		imageUrl?: string | null;
		size?: number;
		class?: string;
	} = $props();

	let imageFailed = $state(false);

	const initial = $derived((name.trim().charAt(0) || '?').toUpperCase());
	const showImage = $derived(Boolean(imageUrl?.trim()) && !imageFailed);
</script>

{#if showImage}
	<img
		src={imageUrl}
		alt={name}
		class="user-avatar user-avatar--image {className}"
		style:width="{size}px"
		style:height="{size}px"
		onerror={() => {
			imageFailed = true;
		}}
	/>
{:else}
	<span
		class="user-avatar user-avatar--fallback symbol-gradient {className}"
		style:width="{size}px"
		style:height="{size}px"
		style:font-size="{Math.max(12, Math.round(size * 0.42))}px"
		aria-hidden="true"
	>
		{initial}
	</span>
{/if}

<style>
	.user-avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	.user-avatar--image {
		object-fit: cover;
	}

	.user-avatar--fallback {
		color: white;
		font-weight: 800;
		line-height: 1;
	}
</style>

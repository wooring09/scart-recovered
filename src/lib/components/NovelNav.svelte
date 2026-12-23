<script lang="ts">
	import { goto } from '$app/navigation';

	let {
		novel,
		isOwner = false,
		mode = 'read',
		fixed = true,
		opacity = 1,
		onExit
	}: {
		novel: { novelId: string; title: string; coverImage: string };
		isOwner?: boolean;
		mode?: 'read' | 'edit';
		fixed?: boolean;
		opacity?: number;
		onExit?: () => void;
	} = $props();

	const navInteractive = $derived(opacity > 0.12);
	const navTransform = $derived(`translateY(${(1 - opacity) * -100}%)`);

	function handleExit() {
		if (onExit) onExit();
		else goto('/');
	}
</script>

<nav
	class="novel-nav glass-effect"
	class:novel-nav--inline={!fixed}
	class:novel-nav--fade={fixed && mode === 'read'}
	style:opacity
	style:transform={navTransform}
	style:pointer-events={navInteractive ? 'auto' : 'none'}
>
	<div class="novel-nav-inner">
		<div class="header-container">
			<img src={novel.coverImage} alt={novel.title} class="nav-cover" />
			<span class="nav-title">{novel.title}</span>
			{#if mode === 'read' && isOwner}
				<button class="invisible-btn" type="button" onclick={() => goto(`/novel/${novel.novelId}/edit`)}>
					<span class="material-symbols-outlined">edit_square</span>
				</button>
			{:else if mode === 'edit'}
				<button class="invisible-btn" type="button" onclick={() => goto(`/novel/${novel.novelId}`)}>
					<span class="material-symbols-outlined">play_circle</span>
				</button>
			{/if}
		</div>
		<button class="invisible-btn" type="button" onclick={handleExit}>
			<span class="material-symbols-outlined">exit_to_app</span>
		</button>
	</div>
</nav>

<style>
	.novel-nav {
		position: fixed;
		top: 0;
		inset-inline: 0;
		z-index: 50;
		background: rgba(255, 255, 255, 0.72);
		border-bottom: 1px solid rgba(255, 255, 255, 0.65);
		box-shadow: 0 1px 16px rgba(15, 23, 42, 0.06);
		-webkit-backdrop-filter: blur(16px) saturate(1.4);
		backdrop-filter: blur(16px) saturate(1.4);
	}

	.novel-nav--fade {
		will-change: opacity, transform;
	}

	.novel-nav--inline {
		position: relative;
		flex-shrink: 0;
		z-index: 10;
	}

	.nav-title {
		color: var(--text-primary);
		font-size: 1.25rem;
		font-weight: 600;
	}

	.novel-nav-inner {
		max-width: 80rem;
		margin: 0 auto;
		padding: 0 1rem;
		height: 4rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.header-container {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
	}

	.nav-cover {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 0.5rem;
		object-fit: cover;
		box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);
		flex-shrink: 0;
	}

	.nav-title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.novel-nav :global(.invisible-btn) {
		color: var(--text-secondary);
		flex-shrink: 0;
	}

	.novel-nav :global(.material-symbols-outlined) {
		font-size: 1.5rem;
		line-height: 1;
	}

	.novel-nav :global(.invisible-btn:hover) {
		color: var(--text-primary);
	}
</style>

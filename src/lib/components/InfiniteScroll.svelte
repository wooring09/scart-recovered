<script lang="ts">
	let {
		hasMore,
		onLoadMore,
		root = null,
		direction = 'vertical'
	}: {
		hasMore: boolean;
		onLoadMore: () => Promise<void>;
		root?: HTMLElement | null;
		direction?: 'vertical' | 'horizontal';
	} = $props();

	let sentinel: HTMLDivElement | undefined = $state();
	let loading = $state(false);

	$effect(() => {
		const scrollRoot = root;
		if (!sentinel) return;

		const observer = new IntersectionObserver(
			async (entries) => {
				if (entries[0]?.isIntersecting && hasMore && !loading) {
					loading = true;
					try {
						await onLoadMore();
					} finally {
						loading = false;
					}
				}
			},
			{
				root: scrollRoot,
				rootMargin: direction === 'horizontal' ? '0px 200px 0px 0px' : '200px'
			}
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	});
</script>

{#if hasMore}
	<div bind:this={sentinel} class="sentinel" class:sentinel--horizontal={direction === 'horizontal'}></div>
{/if}

<style>
	.sentinel {
		height: 1px;
		width: 100%;
		flex-shrink: 0;
	}

	.sentinel--horizontal {
		width: 1px;
		height: 100%;
		min-height: 3.75rem;
		align-self: stretch;
	}
</style>

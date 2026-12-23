<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { attachSceneScrollBackground } from '$lib/editor/scene-scroll-bg';

	let {
		mode = 'contained',
		class: className = '',
		onActiveScene,
		onAttach,
		children
	}: {
		mode?: 'contained' | 'viewport';
		class?: string;
		onActiveScene?: (scene: HTMLElement) => void;
		onAttach?: (api: { resyncActiveScene: () => void }) => void;
		children: Snippet;
	} = $props();

	let hostEl: HTMLDivElement | undefined = $state();
	let scrollEl: HTMLDivElement | undefined = $state();
	let layerA: HTMLDivElement | undefined = $state();
	let layerB: HTMLDivElement | undefined = $state();

	onMount(() => {
		if (!hostEl || !layerA || !layerB) return;

		const attached = attachSceneScrollBackground({
			scope: hostEl,
			scrollRoot: mode === 'contained' ? (scrollEl ?? null) : null,
			layerA,
			layerB,
			onActiveScene
		});
		onAttach?.({ resyncActiveScene: attached.resyncActiveScene });
		return attached.destroy;
	});
</script>

<div
	class="scene-scroll-host {className}"
	class:scene-scroll-host--viewport={mode === 'viewport'}
	bind:this={hostEl}
>
	<div class="scene-scroll-bg" aria-hidden="true">
		<div class="scene-scroll-bg__layer" bind:this={layerA}></div>
		<div class="scene-scroll-bg__layer" bind:this={layerB}></div>
	</div>
	{#if mode === 'contained'}
		<div class="scene-scroll-content" bind:this={scrollEl}>
			{@render children()}
		</div>
	{:else}
		<div class="scene-scroll-content scene-scroll-content--viewport">
			{@render children()}
		</div>
	{/if}
</div>

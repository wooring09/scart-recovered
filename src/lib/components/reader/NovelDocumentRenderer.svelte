<script lang="ts">
	import type { JSONContent } from '@tiptap/core';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { applyThemeVars, hexToRgba } from '$lib/editor/scene-styles';
	import { serializePageBg } from '$lib/editor/scene-scroll-bg';
	import {
		ensureDocumentMeta,
		blockAlignStyle,
		inlineMarkStyle,
		plainTextFromNode
	} from '$lib/editor/meta-content';
	import { DEFAULT_BODY_BG, DEFAULT_PAGE_BG, DEFAULT_SCENE_BGM, type SceneAttrs, type ThemeStyles } from '$lib/editor/types';
	import { displayAudioName } from '$lib/editor/audio-utils';
	import {
		applyDocumentSceneLayoutVars,
		normalizeDocumentSceneLayout,
		sceneLayoutFromDoc
	} from '$lib/editor/document-scene-layout';
	import { imageReaderLayout } from '$lib/editor/image-style-presets';
	import { normalizeSceneBgm, serializeSceneBgm } from '$lib/editor/scene-bgm';
	import type { EditorThemeDTO } from '$lib/server/model/theme';
	import { createSceneBgmPlayer, type ReaderBgmState } from '$lib/reader/scene-bgm-player';
	import SceneScrollHost from './SceneScrollHost.svelte';
	import '../editor/editor.css';

	let {
		title,
		authorName = '',
		doc,
		themes = []
	}: {
		title: string;
		authorName?: string;
		doc: JSONContent;
		themes?: EditorThemeDTO[];
	} = $props();

	const themeMap = $derived(new Map(themes.map((t) => [t.themeId, t.styles])));
	const document = $derived(ensureDocumentMeta(doc, title, authorName));
	const sceneLayout = $derived(sceneLayoutFromDoc(document));

	let readerEl: HTMLDivElement | undefined = $state();

	let bgmState = $state<ReaderBgmState>({ active: false, paused: false, name: null });
	let player: ReturnType<typeof createSceneBgmPlayer> | null = null;
	let resyncActiveScene: (() => void) | null = null;

	function ensurePlayer() {
		if (!browser) return null;
		if (!player) {
			player = createSceneBgmPlayer((state) => {
				bgmState = state;
			});
		}
		return player;
	}

	onMount(() => {
		ensurePlayer();
		resyncActiveScene?.();
		return () => player?.destroy();
	});

	function handleScrollHostAttach(api: { resyncActiveScene: () => void }) {
		resyncActiveScene = api.resyncActiveScene;
		if (player) resyncActiveScene();
	}

	$effect(() => {
		if (!readerEl) return;
		applyDocumentSceneLayoutVars(readerEl, sceneLayout);
	});

	function sceneAttrs(node: JSONContent): SceneAttrs {
		return {
			themeId: (node.attrs?.themeId as string | null) ?? null,
			pageBg: (node.attrs?.pageBg as SceneAttrs['pageBg']) ?? DEFAULT_PAGE_BG,
			bodyBg: (node.attrs?.bodyBg as SceneAttrs['bodyBg']) ?? DEFAULT_BODY_BG,
			sceneBgm: normalizeSceneBgm(node.attrs?.sceneBgm ?? DEFAULT_SCENE_BGM),
			sceneLayout: node.attrs?.sceneLayout
				? normalizeDocumentSceneLayout(node.attrs.sceneLayout)
				: null
		};
	}

	function sceneLayoutAction(el: HTMLElement, layout: ReturnType<typeof normalizeDocumentSceneLayout> | null) {
		const effective = layout ?? sceneLayout;
		applyDocumentSceneLayoutVars(el, effective);
		return {
			update(next: ReturnType<typeof normalizeDocumentSceneLayout> | null) {
				applyDocumentSceneLayoutVars(el, next ?? sceneLayout);
			}
		};
	}

	function textFrom(node: JSONContent): string {
		return plainTextFromNode(node);
	}

	function markStyle(marks?: JSONContent['marks']): string {
		return inlineMarkStyle(marks);
	}

	function paintBody(el: HTMLElement, attrs: SceneAttrs, theme?: ThemeStyles) {
		const body = el.querySelector<HTMLElement>('.novel-scene__body');
		if (body) {
			const bodyBg = attrs.bodyBg ?? DEFAULT_BODY_BG;
			body.style.backgroundColor = hexToRgba(bodyBg.color || '#ffffff', bodyBg.opacity ?? 1);
			body.style.filter = bodyBg.filter && bodyBg.filter !== 'none' ? bodyBg.filter : 'none';
		}
		if (theme) applyThemeVars(el, theme);
	}

	function sceneBodyAction(el: HTMLElement, params: { attrs: SceneAttrs; theme?: ThemeStyles }) {
		paintBody(el, params.attrs, params.theme);
		return {
			update(next: { attrs: SceneAttrs; theme?: ThemeStyles }) {
				paintBody(el, next.attrs, next.theme);
			}
		};
	}

	function handleActiveScene(scene: HTMLElement) {
		ensurePlayer()?.onActiveScene(scene);
	}

	function toggleBgm() {
		ensurePlayer()?.togglePause();
	}
</script>

<SceneScrollHost mode="viewport" onActiveScene={handleActiveScene} onAttach={handleScrollHostAttach}>
	{#if bgmState.active}
		<button
			type="button"
			class="reader-bgm-control"
			class:reader-bgm-control--paused={bgmState.paused}
			onclick={toggleBgm}
			aria-label={bgmState.paused ? '배경음악 재생' : '배경음악 일시정지'}
			title={bgmState.name ? displayAudioName(bgmState.name) : '배경음악'}
		>
			<span class="material-symbols-outlined reader-bgm-control__icon" aria-hidden="true">
				{bgmState.paused ? 'play_arrow' : 'music_note'}
			</span>
			{#if bgmState.name}
				<span class="reader-bgm-control__label">♪ {displayAudioName(bgmState.name)}</span>
			{/if}
		</button>
	{/if}
	<div class="novel-reader" bind:this={readerEl}>
		{#each document.content ?? [] as node, i (i)}
			{#if node.type === 'novelTitle'}
				<h1 class="novel-meta__title">
					{#each node.content ?? [] as inline, j (`title-${j}`)}
						<span style={markStyle(inline.marks)}>{textFrom(inline)}</span>
					{/each}
				</h1>
			{:else if node.type === 'novelAuthor'}
				{#if textFrom(node).trim()}
					<p class="novel-meta__author">
						{#each node.content ?? [] as inline, j (`author-${j}`)}
							<span style={markStyle(inline.marks)}>{textFrom(inline)}</span>
						{/each}
					</p>
				{/if}
			{:else if node.type === 'scene'}
				{@const attrs = sceneAttrs(node)}
				{@const theme = attrs.themeId ? themeMap.get(attrs.themeId) : undefined}
				<section
					class="novel-scene"
					data-page-bg={serializePageBg(attrs.pageBg)}
					data-scene-bgm={serializeSceneBgm(attrs.sceneBgm)}
					use:sceneLayoutAction={attrs.sceneLayout ?? null}
					use:sceneBodyAction={{ attrs, theme }}
				>
					<div class="novel-scene__body">
						{#each node.content ?? [] as child, j (`${i}-${j}`)}
							{#if child.type === 'heading' && child.attrs?.level === 3}
								<h3 style={blockAlignStyle(child.attrs)}>
									{#each child.content ?? [] as inline, k (`h3-${j}-${k}`)}
										<span style={markStyle(inline.marks)}>{textFrom(inline)}</span>
									{/each}
								</h3>
							{:else if child.type === 'heading'}
								<h2 style={blockAlignStyle(child.attrs)}>
									{#each child.content ?? [] as inline, k (`h2-${j}-${k}`)}
										<span style={markStyle(inline.marks)}>{textFrom(inline)}</span>
									{/each}
								</h2>
							{:else if child.type === 'image'}
								{@const imageLayout = imageReaderLayout(child.attrs)}
								{#if imageLayout.wrapper}
									<div class="novel-image-block" style={imageLayout.wrapper}>
										<div class="novel-image-block__container" style={imageLayout.container}>
											<img src={child.attrs?.src} alt="" style={imageLayout.img} />
										</div>
									</div>
								{:else}
									<img src={child.attrs?.src} alt="" style={imageLayout.img} />
								{/if}
							{:else if child.type === 'audio'}
								<audio
									src={child.attrs?.src}
									loop
									data-volume={child.attrs?.volume ?? 0.6}
									data-auto-play={child.attrs?.autoPlay === false ? 'false' : 'true'}
								></audio>
							{:else if child.type === 'paragraph'}
								<p style={blockAlignStyle(child.attrs)}>
									{#each child.content ?? [] as inline, k (`p-${j}-${k}`)}
										{#if inline.type === 'hardBreak'}
											<br />
										{:else}
											<span style={markStyle(inline.marks)}>{textFrom(inline)}</span>
										{/if}
									{/each}
								</p>
							{/if}
						{/each}
					</div>
				</section>
			{/if}
		{/each}
	</div>
</SceneScrollHost>

<style>
	@import '../novel/novel-meta.css';

	.reader-bgm-control {
		position: fixed;
		right: max(1rem, env(safe-area-inset-right));
		bottom: max(1.25rem, env(safe-area-inset-bottom));
		z-index: 40;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		max-width: min(16rem, calc(100vw - 2rem));
		padding: 0.45rem 0.75rem;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: rgba(15, 23, 42, 0.72);
		color: #fff;
		cursor: pointer;
		backdrop-filter: blur(8px);
		box-shadow: 0 4px 18px rgba(0, 0, 0, 0.18);
	}

	.reader-bgm-control:hover {
		background: rgba(15, 23, 42, 0.85);
	}

	.reader-bgm-control--paused {
		background: rgba(71, 85, 105, 0.82);
	}

	.reader-bgm-control__icon {
		font-size: 1.25rem;
		line-height: 1;
		flex-shrink: 0;
	}

	.reader-bgm-control__label {
		font-size: 0.75rem;
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>

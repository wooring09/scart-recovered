<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { Editor } from '@tiptap/core';
	import type { JSONContent } from '@tiptap/core';
	import { newToast } from '$lib/stores/toast';
	import { createNovelExtensions } from '$lib/editor/extensions';
	import { ensureDocumentMeta, extractNovelMeta } from '$lib/editor/meta-content';
	import { handleEditorImageDrop, handleEditorPasteMedia } from '$lib/editor/drag';
	import { AUDIO_DRAG_MIME, IMAGE_DRAG_MIME, THEME_DRAG_MIME } from '$lib/editor/types';
	import { captureSceneThemeSnapshot } from '$lib/editor/theme-snapshot';
	import { applyThemeVars } from '$lib/editor/scene-styles';
	import {
		applyDocumentSceneLayoutVars,
		normalizeDocumentSceneLayout
	} from '$lib/editor/document-scene-layout';
	import { applyImageLayoutNormalization } from '$lib/editor/image-layout-normalize';
	import { isEditorComposing } from '$lib/editor/ime-composition-fix';
	import type { ThemeStyles } from '$lib/editor/types';
	import type { NovelDTO, Visibility } from '$lib/server/model/novel';
	import type { EditorThemeDTO } from '$lib/server/model/theme';
	import EditorToolbar from './EditorToolbar.svelte';
	import EditorSidebar from './EditorSidebar.svelte';
	import SceneScrollHost from '../reader/SceneScrollHost.svelte';
	import './editor.css';

	let { novel }: { novel: NovelDTO } = $props();

	let editor = $state<Editor | null>(null);
	let editorEl: HTMLDivElement | undefined = $state();
	let saving = $state(false);
	let dropActive = $state(false);
	let sidebarCollapsed = $state(false);
	let themes = $state<EditorThemeDTO[]>([]);

	let visibility = $state<Visibility>('public');
	let coverImage = $state('');

	$effect(() => {
		void novel.updatedAt;
		if ((window as Window & { __unsaved?: boolean }).__unsaved) return;
		visibility = novel.visibility;
		coverImage = novel.coverImage;
	});

	function markUnsaved() {
		(window as Window & { __unsaved?: boolean }).__unsaved = true;
	}

	function themeMap(): Map<string, ThemeStyles> {
		return new Map(themes.map((t) => [t.themeId, t.styles]));
	}

	function syncSceneLayout(instance: Editor) {
		if (instance.isDestroyed) return;
		try {
			const dom = instance.view?.dom;
			if (!dom) return;
			applyDocumentSceneLayoutVars(
				dom,
				normalizeDocumentSceneLayout(instance.state.doc.attrs.sceneLayout)
			);
		} catch {
			// Editor view may be unavailable during HMR teardown.
		}
	}

	function syncThemes(instance: Editor) {
		if (instance.isDestroyed) return;
		try {
			const dom = instance.view?.dom;
			if (!dom) return;

			const map = themeMap();
			const scenes = dom.querySelectorAll<HTMLElement>('.novel-scene');
			const nodes = instance.getJSON().content ?? [];
			let i = 0;
			for (const node of nodes) {
				if (node.type !== 'scene') continue;
				const el = scenes[i];
				i += 1;
				if (!el) continue;
				const id = node.attrs?.themeId as string | undefined;
				if (id && map.has(id)) applyThemeVars(el, map.get(id)!);
				if (node.attrs?.sceneLayout) {
					applyDocumentSceneLayoutVars(
						el,
						normalizeDocumentSceneLayout(node.attrs.sceneLayout)
					);
				}
			}
		} catch {
			// Editor view may be unavailable during HMR teardown.
		}
	}

	function scheduleDomSync(instance: Editor) {
		if (isEditorComposing(instance)) return;
		requestAnimationFrame(() => {
			if (instance.isDestroyed || isEditorComposing(instance)) return;
			syncThemes(instance);
			syncSceneLayout(instance);
		});
	}

	function scheduleImageNormalize(instance: Editor) {
		if (isEditorComposing(instance)) return;
		requestAnimationFrame(() => {
			if (instance.isDestroyed || isEditorComposing(instance)) return;
			applyImageLayoutNormalization(instance);
		});
	}

	onMount(() => {
		if (!editorEl) return;
		let activeEditor: Editor | null = null;

		const instance = new Editor({
			element: editorEl,
			extensions: createNovelExtensions(),
			content: ensureDocumentMeta(novel.contentJson, novel.title, novel.authorName),
			editorProps: {
				attributes: { class: 'tiptap', lang: 'ko' },
				handleDrop(view, event, _slice, moved): boolean {
					if (!activeEditor) return false;
					const handled = handleEditorImageDrop(activeEditor, view, event as DragEvent, moved, (themeId) =>
						themes.find((theme) => theme.themeId === themeId)
					);
					if (handled) scheduleImageNormalize(activeEditor);
					return handled;
				},
				handleDOMEvents: {
					compositionend() {
						if (!activeEditor) return false;
						scheduleDomSync(activeEditor);
						scheduleImageNormalize(activeEditor);
						return false;
					},
					blur() {
						if (!activeEditor) return false;
						scheduleImageNormalize(activeEditor);
						return false;
					},
					paste(view, event): boolean {
						if (!activeEditor) return false;
						return handleEditorPasteMedia(activeEditor, view, event);
					}
				}
			},
			onUpdate({ editor: updatedEditor }) {
				markUnsaved();
				scheduleDomSync(updatedEditor);
			},
			onCreate({ editor: createdEditor }) {
				syncThemes(createdEditor);
				syncSceneLayout(createdEditor);
				applyImageLayoutNormalization(createdEditor);
			}
		});
		activeEditor = instance;
		editor = instance;

		const loadThemes = () =>
			fetch('/api/editor/themes')
				.then((res) => (res.ok ? res.json() : []))
				.then((list: EditorThemeDTO[]) => {
					themes = list;
					if (!instance.isDestroyed) syncThemes(instance);
				});

		void loadThemes();
		window.addEventListener('scart-themes-changed', loadThemes);

		const onSaveSceneTheme = async (event: Event) => {
			if (instance.isDestroyed) return;
			const detail = (event as CustomEvent<{ getPos?: () => number | undefined }>).detail;
			const scenePos = detail.getPos?.();
			const snapshot = captureSceneThemeSnapshot(instance, themeMap(), scenePos);
			if (!snapshot) {
				newToast('error', '구간을 찾을 수 없습니다.');
				return;
			}
			const res = await fetch('/api/editor/themes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(snapshot)
			});
			if (!res.ok) {
				newToast('error', '테마 저장에 실패했습니다.');
				return;
			}
			await loadThemes();
			window.dispatchEvent(new CustomEvent('scart-themes-changed'));
			newToast('success', `"${snapshot.name}" 테마가 저장되었습니다.`);
		};

		window.addEventListener('scart-save-scene-theme', onSaveSceneTheme);

		const beforeUnload = (e: BeforeUnloadEvent) => {
			if ((window as Window & { __unsaved?: boolean }).__unsaved) e.preventDefault();
		};
		window.addEventListener('beforeunload', beforeUnload);

		return () => {
			window.removeEventListener('scart-themes-changed', loadThemes);
			window.removeEventListener('scart-save-scene-theme', onSaveSceneTheme);
			window.removeEventListener('beforeunload', beforeUnload);
			instance.destroy();
			editor = null;
		};
	});

	async function onSave() {
		if (!editor) return;
		saving = true;
		try {
			const contentJson = editor.getJSON() as JSONContent;
			const meta = extractNovelMeta(contentJson);
			const res = await fetch(`/api/novel/${novel.novelId}/content`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					contentJson,
					title: meta.title.trim() || novel.title,
					authorName: meta.authorName.trim(),
					visibility,
					coverImage: coverImage.trim() || novel.coverImage
				})
			});
			if (!res.ok) throw new Error('failed');
			(window as Window & { __unsaved?: boolean }).__unsaved = false;
			newToast('success', '저장되었습니다.');
			await invalidateAll();
		} catch {
			newToast('error', '저장에 실패했습니다.');
		} finally {
			saving = false;
		}
	}
</script>

<div
	class="novel-editor"
	role="application"
	aria-label="소설 편집기"
	class:is-drop-target={dropActive}
	ondragover={(e) => {
		if (
			e.dataTransfer?.types.includes('Files') ||
			e.dataTransfer?.types.includes(IMAGE_DRAG_MIME) ||
			e.dataTransfer?.types.includes(AUDIO_DRAG_MIME) ||
			e.dataTransfer?.types.includes(THEME_DRAG_MIME)
		) {
			e.preventDefault();
			dropActive = true;
		}
	}}
	ondragleave={() => (dropActive = false)}
	ondrop={() => (dropActive = false)}
>
	<EditorSidebar
		{editor}
		novelId={novel.novelId}
		bind:collapsed={sidebarCollapsed}
		bind:visibility
		bind:coverImage
		onMetaChange={markUnsaved}
	/>
	<div class="novel-editor__main">
		<EditorToolbar {editor} {saving} {onSave} />
		<div class="novel-editor__canvas-wrap">
			<SceneScrollHost mode="contained" class="canvas">
				<div class="novel-editor__mount" bind:this={editorEl}></div>
			</SceneScrollHost>
		</div>
	</div>
</div>

<style>
	.novel-editor__canvas-wrap {
		position: relative;
		flex: 1;
		min-height: 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	.novel-editor__canvas-wrap :global(.scene-scroll-host.canvas) {
		flex: 1;
		min-height: 0;
	}
</style>

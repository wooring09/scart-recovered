import { Node, mergeAttributes } from '@tiptap/core';
import {
	getSceneIndex,
	isAtSceneStart,
	mergeSceneWithPrevious,
	splitSceneAtPos,
	splitSceneAtSelection
} from '../scene-commands';
import { parsePageBgFromElement, PAGE_BG_CHANGE_EVENT, serializePageBg } from '../scene-scroll-bg';
import { cloneSceneBgm, normalizeSceneBgm, serializeSceneBgm } from '../scene-bgm';
import { applySceneBodyStyles } from '../scene-styles';
import { displayAudioName } from '../audio-utils';
import {
	DEFAULT_BODY_BG,
	DEFAULT_PAGE_BG,
	DEFAULT_SCENE_BGM,
	type BodyBackground,
	type PageBackground,
	type SceneAttrs
} from '../types';
import {
	applyDocumentSceneLayoutVars,
	normalizeDocumentSceneLayout,
	type DocumentSceneLayout
} from '../document-scene-layout';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		scene: {
			setSceneAttrs: (attrs: Partial<SceneAttrs> & { sceneLayout?: DocumentSceneLayout | null }) => ReturnType;
			splitScene: () => ReturnType;
			splitSceneAt: (pos: number) => ReturnType;
			mergeSceneWithPrevious: () => ReturnType;
		};
	}
}

function clonePageBg(pageBg: PageBackground): PageBackground {
	return JSON.parse(serializePageBg(pageBg)) as PageBackground;
}

function cloneBodyBg(bodyBg: BodyBackground): BodyBackground {
	return { ...bodyBg };
}

function normalizePageBg(raw: unknown): PageBackground {
	if (typeof raw === 'string') {
		try {
			return JSON.parse(raw) as PageBackground;
		} catch {
			return clonePageBg(DEFAULT_PAGE_BG);
		}
	}
	if (raw && typeof raw === 'object') {
		return clonePageBg(raw as PageBackground);
	}
	return clonePageBg(DEFAULT_PAGE_BG);
}

function normalizeBodyBg(raw: unknown): BodyBackground {
	if (typeof raw === 'string') {
		try {
			return JSON.parse(raw) as BodyBackground;
		} catch {
			return cloneBodyBg(DEFAULT_BODY_BG);
		}
	}
	if (raw && typeof raw === 'object') {
		return cloneBodyBg(raw as BodyBackground);
	}
	return cloneBodyBg(DEFAULT_BODY_BG);
}

function normalizeSceneLayout(raw: unknown): DocumentSceneLayout | null {
	if (raw == null) return null;
	const normalized = normalizeDocumentSceneLayout(raw);
	const hasValue = normalized.sceneMargin || normalized.bodyPadding || normalized.bodyRadius;
	return hasValue ? normalized : null;
}

function normalizeAttrs(attrs: Record<string, unknown>): SceneAttrs & { sceneLayout: DocumentSceneLayout | null } {
	return {
		themeId: (attrs.themeId as string | null) ?? null,
		pageBg: normalizePageBg(attrs.pageBg),
		bodyBg: normalizeBodyBg(attrs.bodyBg),
		sceneBgm: normalizeSceneBgm(attrs.sceneBgm),
		sceneLayout: normalizeSceneLayout(attrs.sceneLayout)
	};
}

function syncPageBgDataset(pageEl: HTMLElement, pageBg: PageBackground) {
	const next = serializePageBg(pageBg);
	if (pageEl.dataset.pageBg !== next) {
		pageEl.dataset.pageBg = next;
		pageEl.dispatchEvent(new CustomEvent(PAGE_BG_CHANGE_EVENT, { bubbles: true }));
	}
}

export const Scene = Node.create({
	name: 'scene',
	group: 'scene',
	content: 'block+',
	defining: true,
	isolating: true,
	allowGapCursor: false,
	priority: 200,

	addAttributes() {
		return {
			themeId: { default: null },
			pageBg: {
				default: clonePageBg(DEFAULT_PAGE_BG),
				parseHTML: (element) => parsePageBgFromElement(element),
				renderHTML: (attributes) => {
					const pageBg = normalizePageBg(attributes.pageBg);
					return { 'data-page-bg': serializePageBg(pageBg) };
				}
			},
			bodyBg: {
				default: cloneBodyBg(DEFAULT_BODY_BG),
				parseHTML: (element) => normalizeBodyBg(element.getAttribute('data-body-bg')),
				renderHTML: (attributes) => {
					const bodyBg = normalizeBodyBg(attributes.bodyBg);
					return { 'data-body-bg': JSON.stringify(bodyBg) };
				}
			},
			sceneBgm: {
				default: cloneSceneBgm(DEFAULT_SCENE_BGM),
				parseHTML: (element) => normalizeSceneBgm(element.getAttribute('data-scene-bgm')),
				renderHTML: (attributes) => {
					const sceneBgm = normalizeSceneBgm(attributes.sceneBgm);
					return { 'data-scene-bgm': serializeSceneBgm(sceneBgm) };
				}
			},
			sceneLayout: {
				default: null,
				parseHTML: (element) => normalizeSceneLayout(element.getAttribute('data-scene-layout')),
				renderHTML: (attributes) => {
					const sceneLayout = normalizeSceneLayout(attributes.sceneLayout);
					if (!sceneLayout) return {};
					return { 'data-scene-layout': JSON.stringify(sceneLayout) };
				}
			}
		};
	},

	parseHTML() {
		return [{ tag: 'section[data-type="scene"]' }];
	},

	renderHTML({ HTMLAttributes }) {
		return ['section', mergeAttributes(HTMLAttributes, { 'data-type': 'scene', class: 'novel-scene' }), 0];
	},

	addNodeView() {
		return ({ node, editor, getPos }) => {
			const pageEl = document.createElement('section');
			pageEl.className = 'novel-scene';
			pageEl.setAttribute('data-type', 'scene');

			const bodyEl = document.createElement('div');
			bodyEl.className = 'novel-scene__body';

			const contentEl = document.createElement('div');
			contentEl.className = 'novel-scene__body-content';

			const saveBtn = document.createElement('button');
			saveBtn.type = 'button';
			saveBtn.className = 'novel-scene__save-theme';
			saveBtn.title = '현재 구간을 테마로 저장';
			saveBtn.setAttribute('aria-label', '현재 구간을 테마로 저장');
			saveBtn.innerHTML =
				'<span class="material-symbols-outlined" aria-hidden="true">palette</span><span class="novel-scene__save-theme-label">테마로 저장</span>';

			const bgmBadge = document.createElement('div');
			bgmBadge.className = 'novel-scene__bgm-badge';
			bgmBadge.hidden = true;

			bodyEl.append(saveBtn, contentEl);
			pageEl.append(bgmBadge, bodyEl);

			const paint = (rawAttrs: Record<string, unknown>) => {
				const normalized = normalizeAttrs(rawAttrs);
				syncPageBgDataset(pageEl, normalized.pageBg);
				applySceneBodyStyles(bodyEl, normalized);
				pageEl.style.background = 'transparent';

				if (normalized.sceneLayout) {
					applyDocumentSceneLayoutVars(pageEl, normalized.sceneLayout);
				} else {
					pageEl.style.removeProperty('--doc-scene-margin');
					pageEl.style.removeProperty('--doc-body-padding');
					pageEl.style.removeProperty('--doc-body-radius');
				}

				const bgm = normalized.sceneBgm;
				if (bgm.audioId) {
					bgmBadge.hidden = false;
					bgmBadge.textContent = `♪ ${displayAudioName(bgm.name)}`;
					pageEl.dataset.sceneBgm = serializeSceneBgm(bgm);
				} else {
					bgmBadge.hidden = true;
					bgmBadge.textContent = '';
					delete pageEl.dataset.sceneBgm;
				}
			};

			saveBtn.addEventListener('mousedown', (event) => {
				event.preventDefault();
				event.stopPropagation();
			});
			saveBtn.addEventListener('click', (event) => {
				event.preventDefault();
				event.stopPropagation();
				window.dispatchEvent(
					new CustomEvent('scart-save-scene-theme', {
						detail: { getPos: typeof getPos === 'function' ? getPos : undefined }
					})
				);
			});

			paint(node.attrs);

			return {
				dom: pageEl,
				contentDOM: contentEl,
				update(updated) {
					if (updated.type.name !== 'scene') return false;
					paint(updated.attrs);
					return true;
				}
			};
		};
	},

	addCommands() {
		return {
			setSceneAttrs:
				(patch) =>
				({ state, tr, dispatch }) => {
					const { $from } = state.selection;
					for (let depth = $from.depth; depth > 0; depth -= 1) {
						const node = $from.node(depth);
						if (node.type.name !== 'scene') continue;

						const current = normalizeAttrs(node.attrs as Record<string, unknown>);
						const nextAttrs: Record<string, unknown> = {
							themeId: patch.themeId !== undefined ? patch.themeId : current.themeId,
							pageBg: patch.pageBg ? clonePageBg({ ...current.pageBg, ...patch.pageBg }) : current.pageBg,
							bodyBg: patch.bodyBg ? cloneBodyBg({ ...current.bodyBg, ...patch.bodyBg }) : current.bodyBg,
							sceneBgm:
								patch.sceneBgm !== undefined
									? cloneSceneBgm({ ...current.sceneBgm, ...patch.sceneBgm })
									: current.sceneBgm,
							sceneLayout:
								(patch as { sceneLayout?: DocumentSceneLayout | null }).sceneLayout !== undefined
									? normalizeSceneLayout((patch as { sceneLayout?: DocumentSceneLayout | null }).sceneLayout)
									: current.sceneLayout
						};

						if (dispatch) {
							tr.setNodeMarkup($from.before(depth), undefined, nextAttrs);
							dispatch(tr);
						}
						return true;
					}
					return false;
				},
			splitScene:
				() =>
				({ state, tr, dispatch }) => {
					if (!splitSceneAtSelection(state, tr)) return false;
					if (dispatch) dispatch(tr.scrollIntoView());
					return true;
				},
			splitSceneAt:
				(pos: number) =>
				({ state, tr, dispatch }) => {
					if (!splitSceneAtPos(state, tr, pos)) return false;
					if (dispatch) dispatch(tr.scrollIntoView());
					return true;
				},
			mergeSceneWithPrevious:
				() =>
				({ state, tr, dispatch }) => {
					if (!mergeSceneWithPrevious(state, tr)) return false;
					if (dispatch) dispatch(tr.scrollIntoView());
					return true;
				}
		};
	},

	addKeyboardShortcuts() {
		return {
			'Shift-Enter': () => {
				return this.editor.commands.splitScene();
			},
			Backspace: () => {
				const { state } = this.editor;
				const { empty, $from } = state.selection;
				if (!empty) return false;
				if (getSceneIndex($from) <= 0) return false;
				if (!isAtSceneStart($from)) return false;
				return this.editor.commands.mergeSceneWithPrevious();
			}
		};
	}
});

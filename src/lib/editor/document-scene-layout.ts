import type { JSONContent } from '@tiptap/core';

export type DocumentSceneLayout = {
	sceneMargin?: string | null;
	bodyPadding?: string | null;
	bodyRadius?: string | null;
};

export const DEFAULT_DOCUMENT_SCENE_LAYOUT: DocumentSceneLayout = {
	sceneMargin: null,
	bodyPadding: null,
	bodyRadius: null
};

export const SCENE_MARGIN_PRESETS: { label: string; value: string | null }[] = [
	{ label: '기본', value: null },
	{ label: '없음', value: '0' },
	{ label: '좁게', value: '0.5rem 0' },
	{ label: '보통', value: '1rem 0' },
	{ label: '넓게', value: '2rem 0' }
];

export const BODY_PADDING_PRESETS: { label: string; value: string | null }[] = [
	{ label: '기본', value: null },
	{ label: '없음', value: '0' },
	{ label: '좁게', value: '0.5rem 0.75rem' },
	{ label: '보통', value: '0.85rem 1.25rem' },
	{ label: '넓게', value: '1.25rem 1.75rem' }
];

export const BODY_RADIUS_PRESETS: { label: string; value: string | null }[] = [
	{ label: '기본', value: null },
	{ label: '없음', value: '0' },
	{ label: '보통', value: '0.5rem' },
	{ label: '둥글게', value: '1rem' }
];

export function normalizeDocumentSceneLayout(raw: unknown): DocumentSceneLayout {
	if (typeof raw === 'string') {
		try {
			return normalizeDocumentSceneLayout(JSON.parse(raw));
		} catch {
			return { ...DEFAULT_DOCUMENT_SCENE_LAYOUT };
		}
	}
	if (!raw || typeof raw !== 'object') return { ...DEFAULT_DOCUMENT_SCENE_LAYOUT };
	const data = raw as Record<string, unknown>;
	const read = (key: keyof DocumentSceneLayout) => {
		const value = data[key];
		return typeof value === 'string' && value.trim() ? value.trim() : null;
	};
	return {
		sceneMargin: read('sceneMargin'),
		bodyPadding: read('bodyPadding'),
		bodyRadius: read('bodyRadius')
	};
}

export function sceneLayoutFromDoc(doc: JSONContent): DocumentSceneLayout {
	return normalizeDocumentSceneLayout(doc.attrs?.sceneLayout);
}

export function applyDocumentSceneLayoutVars(el: HTMLElement, layout: DocumentSceneLayout) {
	const normalized = normalizeDocumentSceneLayout(layout);
	if (normalized.sceneMargin) el.style.setProperty('--doc-scene-margin', normalized.sceneMargin);
	else el.style.removeProperty('--doc-scene-margin');
	if (normalized.bodyPadding) el.style.setProperty('--doc-body-padding', normalized.bodyPadding);
	else el.style.removeProperty('--doc-body-padding');
	if (normalized.bodyRadius) el.style.setProperty('--doc-body-radius', normalized.bodyRadius);
	else el.style.removeProperty('--doc-body-radius');
}

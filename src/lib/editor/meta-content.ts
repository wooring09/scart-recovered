import type { JSONContent } from '@tiptap/core';
import { normalizeDocumentSceneLayout } from './document-scene-layout';

export function plainTextFromContent(content?: JSONContent[] | null): string {
	if (!content) return '';
	return content.map(plainTextFromNode).join('');
}

export function plainTextFromNode(node: JSONContent): string {
	if (node.text) return node.text;
	return plainTextFromContent(node.content);
}

function textContent(text: string): JSONContent[] {
	const trimmed = text.trim();
	return trimmed ? [{ type: 'text', text: trimmed }] : [];
}

export function createNovelTitleNode(title = ''): JSONContent {
	return { type: 'novelTitle', content: textContent(title) };
}

export function createNovelAuthorNode(authorName = ''): JSONContent {
	return { type: 'novelAuthor', content: textContent(authorName) };
}

export function ensureDocumentMeta(
	doc: JSONContent,
	fallbackTitle = '',
	fallbackAuthor = ''
): JSONContent {
	const content = doc.content ?? [];
	const scenes = content.filter((node) => node.type === 'scene');
	let titleNode = content.find((node) => node.type === 'novelTitle');
	let authorNode = content.find((node) => node.type === 'novelAuthor');

	if (!titleNode) {
		titleNode = createNovelTitleNode(fallbackTitle);
	} else if (!plainTextFromNode(titleNode) && fallbackTitle) {
		titleNode = createNovelTitleNode(fallbackTitle);
	}

	if (!authorNode) {
		authorNode = createNovelAuthorNode(fallbackAuthor);
	} else if (!plainTextFromNode(authorNode) && fallbackAuthor) {
		authorNode = createNovelAuthorNode(fallbackAuthor);
	}

	return {
		...doc,
		attrs: {
			...doc.attrs,
			sceneLayout: normalizeDocumentSceneLayout(doc.attrs?.sceneLayout)
		},
		content: [titleNode, authorNode, ...scenes]
	};
}

export function extractNovelMeta(doc: JSONContent): { title: string; authorName: string } {
	const content = doc.content ?? [];
	const titleNode = content.find((node) => node.type === 'novelTitle');
	const authorNode = content.find((node) => node.type === 'novelAuthor');
	return {
		title: plainTextFromNode(titleNode ?? {}),
		authorName: plainTextFromNode(authorNode ?? {})
	};
}

export function blockAlignStyle(attrs?: JSONContent['attrs']): string {
	const align = attrs?.textAlign;
	if (align === 'left' || align === 'center' || align === 'right') {
		return `text-align:${align}`;
	}
	return '';
}

export function inlineMarkStyle(marks?: JSONContent['marks']): string {
	if (!marks) return '';
	const parts: string[] = [];
	for (const mark of marks) {
		if (mark.type === 'bold') parts.push('font-weight:700');
		if (mark.type === 'italic') parts.push('font-style:italic');
		if (mark.type === 'strike') parts.push('text-decoration:line-through');
		if (mark.type === 'code') {
			parts.push('font-family:ui-monospace,SFMono-Regular,Menlo,monospace');
			parts.push('background:rgba(15,23,42,0.06)');
			parts.push('padding:0.05em 0.25em');
			parts.push('border-radius:0.2em');
		}
		if (mark.type === 'textStyle') {
			if (mark.attrs?.color) parts.push(`color:${mark.attrs.color}`);
			if (mark.attrs?.fontSize) parts.push(`font-size:${mark.attrs.fontSize}`);
			if (mark.attrs?.fontFamily) parts.push(`font-family:${mark.attrs.fontFamily}`);
			if (mark.attrs?.letterSpacing) parts.push(`letter-spacing:${mark.attrs.letterSpacing}`);
			if (mark.attrs?.lineHeight) parts.push(`line-height:${mark.attrs.lineHeight}`);
		}
		if (mark.type === 'highlight' && mark.attrs?.color && mark.attrs.color !== 'transparent') {
			parts.push(`background:${mark.attrs.color}`);
		}
	}
	return parts.join(';');
}

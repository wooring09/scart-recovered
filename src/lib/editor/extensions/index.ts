import { Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import {
	DEFAULT_DOCUMENT_SCENE_LAYOUT,
	normalizeDocumentSceneLayout,
	type DocumentSceneLayout
} from '../document-scene-layout';
import { NovelAudio } from './audio';
import { DocumentTextStyleExtension } from './document-text-style';
import { EnsureNovelMeta } from './ensure-meta';
import { FontSize } from './font-size';
import { NovelMetaMarkdown } from './meta-markdown';
import { NovelAuthor } from './novel-author';
import { NovelImage } from './novel-image';
import { KoreanImeFix } from '../ime-composition-fix';
import { SCENE_IMAGE_MAX_WIDTH_PX } from '../image-layout';
import { NovelTitle } from './novel-title';
import { Scene } from './scene';
import { TextStyleExtras } from './text-style-extras';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		doc: {
			setDocumentSceneLayout: (layout: Partial<DocumentSceneLayout>) => ReturnType;
			resetDocumentSceneLayout: () => ReturnType;
		};
	}
}

export const NovelDocument = Node.create({
	name: 'doc',
	topNode: true,
	content: 'novelTitle novelAuthor scene+',

	addAttributes() {
		return {
			sceneLayout: {
				default: { ...DEFAULT_DOCUMENT_SCENE_LAYOUT },
				rendered: false,
				parseHTML: (element) =>
					normalizeDocumentSceneLayout(element.getAttribute('data-scene-layout')),
				renderHTML: (attributes) => {
					const sceneLayout = normalizeDocumentSceneLayout(attributes.sceneLayout);
					return { 'data-scene-layout': JSON.stringify(sceneLayout) };
				}
			}
		};
	},

	addCommands() {
		return {
			setDocumentSceneLayout:
				(layout: Partial<DocumentSceneLayout>) =>
				({ state, tr, dispatch }) => {
					const current = normalizeDocumentSceneLayout(state.doc.attrs.sceneLayout);
					const sceneLayout = { ...current, ...layout };

					if (JSON.stringify(current) === JSON.stringify(sceneLayout)) return false;

					tr.setDocAttribute('sceneLayout', sceneLayout);
					if (dispatch) dispatch(tr);
					return true;
				},
			resetDocumentSceneLayout:
				() =>
				({ tr, dispatch }) => {
					tr.setDocAttribute('sceneLayout', { ...DEFAULT_DOCUMENT_SCENE_LAYOUT });
					if (dispatch) dispatch(tr);
					return true;
				}
		};
	}
});

export function createNovelExtensions() {
	return [
		NovelDocument,
		StarterKit.configure({
			document: false,
			heading: { levels: [2, 3] },
			hardBreak: false,
			// Custom doc ends with scene+; default trailing-node logic inserts at doc end on every
			// transaction (including clicks) and ProseMirror coerces that into a new scene.
			trailingNode: false
		}),
		TextStyle,
		Color,
		FontSize,
		TextStyleExtras,
		TextAlign.configure({
			types: ['heading', 'paragraph']
		}),
		DocumentTextStyleExtension,
		Highlight.configure({ multicolor: true }),
		Placeholder.configure({
			placeholder: ({ node }) => {
				if (node.type.name === 'novelTitle') return '제목';
				if (node.type.name === 'novelAuthor') return '저자';
				return '이야기를 이어서 써보세요…';
			},
			showOnlyCurrent: true
		}),
		NovelTitle,
		NovelAuthor,
		NovelMetaMarkdown,
		EnsureNovelMeta,
		KoreanImeFix,
		Scene,
		NovelImage.configure({
			inline: false,
			allowBase64: false,
			minWidth: 64,
			maxWidth: SCENE_IMAGE_MAX_WIDTH_PX
		}),
		NovelAudio
	];
}

export { NovelAudio, NovelImage, Scene, NovelTitle, NovelAuthor, FontSize };

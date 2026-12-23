import { Node, mergeAttributes } from '@tiptap/core';
import { displayAudioName } from '../audio-utils';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		novelAudio: {
			insertAudio: (attrs: {
				src: string;
				audioId?: string | null;
				name?: string | null;
				loop?: boolean;
				volume?: number;
				autoPlay?: boolean;
			}) => ReturnType;
		};
	}
}

function setAutoPlay(node: { attrs: Record<string, unknown> }, autoPlay: boolean) {
	return { ...node.attrs, autoPlay };
}

export const NovelAudio = Node.create({
	name: 'audio',
	group: 'block',
	atom: true,
	draggable: true,

	addAttributes() {
		return {
			src: { default: null },
			audioId: { default: null },
			name: { default: null },
			loop: { default: true },
			volume: { default: 0.6 },
			autoPlay: { default: true }
		};
	},

	parseHTML() {
		return [{ tag: 'div[data-type="novel-audio"]' }];
	},

	renderHTML({ HTMLAttributes }) {
		return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'novel-audio', class: 'novel-audio' })];
	},

	addNodeView() {
		return ({ node, editor, getPos }) => {
			const wrap = document.createElement('div');
			wrap.className = 'novel-audio';
			wrap.setAttribute('data-type', 'novel-audio');
			wrap.contentEditable = 'false';

			const header = document.createElement('div');
			header.className = 'novel-audio__header';

			const label = document.createElement('span');
			label.className = 'novel-audio__label';

			const autoPlayLabel = document.createElement('label');
			autoPlayLabel.className = 'novel-audio__autoplay';
			const autoPlayCheck = document.createElement('input');
			autoPlayCheck.type = 'checkbox';
			autoPlayCheck.addEventListener('mousedown', (event) => event.stopPropagation());
			autoPlayLabel.append(autoPlayCheck, document.createTextNode(' 화면 진입 시 자동 재생'));

			header.append(label, autoPlayLabel);

			const audio = document.createElement('audio');
			audio.controls = true;
			audio.addEventListener('mousedown', (event) => event.stopPropagation());

			const paint = (current: typeof node) => {
				label.textContent = displayAudioName(current.attrs.name as string | null);
				audio.loop = Boolean(current.attrs.loop);
				audio.volume = Number(current.attrs.volume ?? 0.6);
				if (current.attrs.src) audio.src = current.attrs.src as string;
				autoPlayCheck.checked = current.attrs.autoPlay !== false;
			};

			autoPlayCheck.addEventListener('change', () => {
				const pos = getPos();
				if (typeof pos !== 'number') return;
				const current = editor.state.doc.nodeAt(pos);
				if (!current) return;
				const tr = editor.state.tr.setNodeMarkup(
					pos,
					undefined,
					setAutoPlay(current, autoPlayCheck.checked)
				);
				editor.view.dispatch(tr);
			});

			paint(node);
			wrap.append(header, audio);

			return {
				dom: wrap,
				update(updated) {
					if (updated.type.name !== 'audio') return false;
					paint(updated);
					return true;
				}
			};
		};
	},

	addCommands() {
		return {
			insertAudio:
				(attrs) =>
				({ commands }) =>
					commands.insertContent({
						type: 'audio',
						attrs: {
							src: attrs.src,
							audioId: attrs.audioId ?? null,
							name: attrs.name ?? null,
							loop: attrs.loop ?? true,
							volume: attrs.volume ?? 0.6,
							autoPlay: attrs.autoPlay ?? true
						}
					})
		};
	}
});

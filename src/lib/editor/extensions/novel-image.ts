import ImageResize from 'tiptap-extension-resize-image';
import type { NodeView } from '@tiptap/pm/view';
import { enhanceImageNodeView, createImageRadiusGuardPlugin, isRadiusControlTarget } from '../image-radius-ui';
import {
	ensureWrapperStyle,
	IMAGE_CONTAINER_DEFAULT,
	IMAGE_WRAPPER_STYLE,
	normalizeImageContainerStyle
} from '../image-layout-normalize';
import { SCENE_IMAGE_MAX_WIDTH_PX } from '../image-layout';

type ParentAttrs = {
	wrapperStyle?: Record<string, unknown>;
	containerStyle?: Record<string, unknown>;
	[key: string]: unknown;
};

export const NovelImage = ImageResize.extend({
	name: 'image',

	addOptions() {
		const parent = this.parent?.();
		return {
			...parent,
			inline: parent?.inline ?? false,
			allowBase64: parent?.allowBase64 ?? false,
			HTMLAttributes: parent?.HTMLAttributes ?? {},
			resize: parent?.resize ?? false,
			minWidth: parent?.minWidth ?? 64,
			maxWidth: parent?.maxWidth ?? SCENE_IMAGE_MAX_WIDTH_PX
		};
	},

	addAttributes() {
		const parentAttrs = (this.parent?.() ?? {}) as ParentAttrs;
		const parentWrapper = parentAttrs.wrapperStyle ?? {};
		const parentContainer = parentAttrs.containerStyle ?? {};

		return {
			...parentAttrs,
			imageId: { default: null },
			wrapperStyle: {
				...parentWrapper,
				default: IMAGE_WRAPPER_STYLE,
				parseHTML: (element: HTMLElement) => {
					const parentParse = (parentWrapper as { parseHTML?: (el: HTMLElement) => string }).parseHTML;
					const parsed = parentParse ? parentParse(element) : IMAGE_WRAPPER_STYLE;
					return ensureWrapperStyle(parsed);
				}
			},
			containerStyle: {
				...parentContainer,
				default: IMAGE_CONTAINER_DEFAULT,
				parseHTML: (element: HTMLElement) => {
					const parentParse = (parentContainer as { parseHTML?: (el: HTMLElement) => string }).parseHTML;
					const parsed = parentParse
						? parentParse(element)
						: (element.getAttribute('containerstyle') ?? IMAGE_CONTAINER_DEFAULT);
					return normalizeImageContainerStyle(parsed, SCENE_IMAGE_MAX_WIDTH_PX);
				}
			},
			borderRadius: {
				default: 0,
				parseHTML: (element: HTMLElement) => {
					const raw = element.getAttribute('data-border-radius');
					if (raw != null) {
						const parsed = Number.parseFloat(raw);
						return Number.isFinite(parsed) ? parsed : 0;
					}
					const styleRadius = element.style.borderRadius;
					if (styleRadius === '0' || styleRadius === '0px') return -2;
					if (styleRadius?.endsWith('px')) {
						const parsed = Number.parseFloat(styleRadius);
						return Number.isFinite(parsed) ? parsed : 0;
					}
					return 0;
				},
				renderHTML: (attributes: { borderRadius?: number }) => {
					const radius = attributes.borderRadius;
					if (radius == null || radius === 0) return {};
					if (radius === -2) {
						return { 'data-border-radius': '-2', style: 'border-radius:0' };
					}
					if (radius === -1) {
						return { 'data-border-radius': '-1' };
					}
					return {
						'data-border-radius': String(radius),
						style: `border-radius:${radius}px`
					};
				}
			}
		};
	},

	addProseMirrorPlugins() {
		const parentPlugins = this.parent?.();
		const plugins = Array.isArray(parentPlugins) ? parentPlugins : [];
		return [...plugins, createImageRadiusGuardPlugin()];
	},

	addNodeView() {
		const parent = this.parent?.();
		if (!parent) return null;

		return (props) => {
			const view = parent(props);
			if (!view) {
				throw new Error('Image node view failed to initialize');
			}

			enhanceImageNodeView(view, {
				editor: props.editor,
				getPos: props.getPos,
				node: props.node,
				maxWidth: this.options.maxWidth ?? SCENE_IMAGE_MAX_WIDTH_PX
			});

			const originalStopEvent = view.stopEvent?.bind(view);
			return {
				...view,
				stopEvent(event: Event) {
					if (isRadiusControlTarget(event.target)) return true;
					return originalStopEvent ? originalStopEvent(event) : false;
				}
			} satisfies NodeView;
		};
	}
});

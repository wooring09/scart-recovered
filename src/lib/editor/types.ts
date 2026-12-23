export type PageBgType = 'color' | 'image';

export type PageBackground = {
	type: PageBgType;
	color?: string;
	imageId?: string | null;
	filter?: string;
};

export type BodyBackground = {
	color?: string;
	opacity?: number;
	filter?: string;
};

export type SceneBgm = {
	audioId: string | null;
	name?: string | null;
	volume?: number;
};

export type SceneAttrs = {
	themeId?: string | null;
	pageBg: PageBackground;
	bodyBg: BodyBackground;
	sceneBgm: SceneBgm;
	sceneLayout?: import('./document-scene-layout').DocumentSceneLayout | null;
};

import type { DocumentSceneLayout } from './document-scene-layout';
import type { TextAlign } from './text-style-presets';

export type ThemeTextStyle = {
	fontFamily?: string | null;
	letterSpacing?: string | null;
	lineHeight?: string | null;
	fontSize?: string | null;
	color?: string | null;
	textAlign?: TextAlign | null;
};

export type ThemeStyles = {
	fontFamily?: string;
	textColor?: string;
	headingColor?: string;
	accentColor?: string;
	paragraphSpacing?: string;
	pageBg?: PageBackground;
	bodyBg?: BodyBackground;
	sceneBgm?: SceneBgm;
	sceneLayout?: DocumentSceneLayout;
	textStyle?: ThemeTextStyle;
};

export const DEFAULT_PAGE_BG: PageBackground = {
	type: 'color',
	color: '#f8f6f2',
	imageId: null,
	filter: 'none'
};

export const DEFAULT_BODY_BG: BodyBackground = {
	color: '#ffffff',
	opacity: 0.92,
	filter: 'none'
};

export const DEFAULT_SCENE_BGM: SceneBgm = {
	audioId: null,
	name: null,
	volume: 0.6
};

export const FILTER_PRESETS: { id: string; label: string; value: string }[] = [
	{ id: 'none', label: '없음', value: 'none' },
	{ id: 'soft', label: '소프트', value: 'blur(1px) brightness(1.05)' },
	{ id: 'dim', label: '어둡게', value: 'brightness(0.72) contrast(1.05)' },
	{ id: 'warm', label: '따뜻하게', value: 'sepia(0.25) saturate(1.15)' },
	{ id: 'cool', label: '차갑게', value: 'hue-rotate(190deg) saturate(0.85)' },
	{ id: 'gray', label: '흑백', value: 'grayscale(1)' }
];

export const IMAGE_DRAG_MIME = 'application/x-scart-image';
export const AUDIO_DRAG_MIME = 'application/x-scart-audio';
export const THEME_DRAG_MIME = 'application/x-scart-theme';

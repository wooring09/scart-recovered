export type TextAlign = 'left' | 'center' | 'right';

export type DocumentTextStyle = {
	fontFamily?: string | null;
	letterSpacing?: string | null;
	lineHeight?: string | null;
	textAlign?: TextAlign | null;
};

export const FONT_PRESETS: { label: string; value: string | null }[] = [
	{ label: '기본', value: null },
	{ label: '고딕', value: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
	{ label: 'Noto Sans KR', value: '"Noto Sans KR", sans-serif' },
	{ label: '명조', value: 'Georgia, "Times New Roman", serif' },
	{ label: 'Noto Serif KR', value: '"Noto Serif KR", serif' }
];

export const LETTER_SPACING_PRESETS: { label: string; value: string | null }[] = [
	{ label: '기본', value: null },
	{ label: '좁게', value: '-0.02em' },
	{ label: '넓게', value: '0.04em' },
	{ label: '아주 넓게', value: '0.08em' }
];

export const LINE_HEIGHT_PRESETS: { label: string; value: string | null }[] = [
	{ label: '기본', value: null },
	{ label: '1.5', value: '1.5' },
	{ label: '1.75', value: '1.75' },
	{ label: '2.0', value: '2.0' },
	{ label: '2.25', value: '2.25' }
];

export const TEXT_ALIGN_PRESETS: { label: string; value: TextAlign | null }[] = [
	{ label: '기본', value: null },
	{ label: '왼쪽', value: 'left' },
	{ label: '가운데', value: 'center' },
	{ label: '오른쪽', value: 'right' }
];

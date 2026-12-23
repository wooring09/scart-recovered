import type { ThemeStyles } from './types';
import type { BodyBackground, PageBackground, SceneAttrs } from './types';
import { DEFAULT_BODY_BG, DEFAULT_PAGE_BG } from './types';
import { resolveImageSrc } from './default-images';

export function imageSrc(imageId?: string | null): string | null {
	return resolveImageSrc(imageId);
}

export function pageBackgroundCss(pageBg: PageBackground | undefined): string {
	const bg = pageBg ?? DEFAULT_PAGE_BG;
	if (bg.type === 'image' && bg.imageId) {
		return `url("${imageSrc(bg.imageId)}") center / cover no-repeat`;
	}
	return bg.color || DEFAULT_PAGE_BG.color || '#f8f6f2';
}

export function applySceneBodyStyles(bodyEl: HTMLElement, attrs: Partial<SceneAttrs>) {
	const bodyBg = attrs.bodyBg ?? DEFAULT_BODY_BG;
	const opacity = bodyBg.opacity ?? 1;
	const color = bodyBg.color || '#ffffff';
	bodyEl.style.backgroundColor = hexToRgba(color, opacity);
	bodyEl.style.filter = bodyBg.filter && bodyBg.filter !== 'none' ? bodyBg.filter : 'none';
}

export function applySceneStyles(
	pageEl: HTMLElement,
	bodyEl: HTMLElement,
	attrs: Partial<SceneAttrs>,
	theme?: ThemeStyles | null
) {
	applySceneBodyStyles(bodyEl, attrs);
	if (theme) applyThemeVars(pageEl, theme);
}

export function applyThemeVars(el: HTMLElement, theme: ThemeStyles) {
	el.style.setProperty('--scene-font', theme.fontFamily || 'inherit');
	el.style.setProperty('--scene-text', theme.textColor || 'inherit');
	el.style.setProperty('--scene-heading', theme.headingColor || 'inherit');
	el.style.setProperty('--scene-accent', theme.accentColor || 'var(--symbol-color)');
	el.style.setProperty('--scene-gap', theme.paragraphSpacing || '0.65rem');
}

export function hexToRgba(hex: string, opacity: number): string {
	const raw = hex.replace('#', '');
	if (raw.length !== 3 && raw.length !== 6) return `rgba(255, 255, 255, ${opacity})`;
	const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
	const n = Number.parseInt(full, 16);
	const r = (n >> 16) & 255;
	const g = (n >> 8) & 255;
	const b = n & 255;
	return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export function themeStyleAttr(theme?: ThemeStyles | null): string {
	if (!theme) return '';
	const parts = [
		theme.fontFamily ? `--scene-font:${theme.fontFamily}` : '',
		theme.textColor ? `--scene-text:${theme.textColor}` : '',
		theme.headingColor ? `--scene-heading:${theme.headingColor}` : '',
		theme.accentColor ? `--scene-accent:${theme.accentColor}` : '',
		theme.paragraphSpacing ? `--scene-gap:${theme.paragraphSpacing}` : ''
	].filter(Boolean);
	return parts.join(';');
}

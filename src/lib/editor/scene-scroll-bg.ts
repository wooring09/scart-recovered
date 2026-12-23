import { imageSrc } from './scene-styles';
import type { PageBackground } from './types';
import { DEFAULT_PAGE_BG } from './types';

export const PAGE_BG_CHANGE_EVENT = 'scart-page-bg-change';
/** 배경 이미지 crossfade 시간 — BGM crossfade와 동일하게 맞춤 */
export const SCENE_BG_CROSSFADE_MS = 520;

export function serializePageBg(pageBg: PageBackground): string {
	return JSON.stringify(pageBg);
}

export function parsePageBgFromElement(el: Element): PageBackground {
	const raw = (el as HTMLElement).dataset.pageBg;
	if (!raw) return { ...DEFAULT_PAGE_BG };
	try {
		return JSON.parse(raw) as PageBackground;
	} catch {
		return { ...DEFAULT_PAGE_BG };
	}
}

function pageBgEqual(a: PageBackground, b: PageBackground): boolean {
	return serializePageBg(a) === serializePageBg(b);
}

function samePageImage(a: PageBackground, b: PageBackground): boolean {
	if (a.type !== 'image' || b.type !== 'image') return false;
	if (!a.imageId || !b.imageId) return false;
	return a.imageId === b.imageId;
}

function paintLayer(layer: HTMLElement, pageBg: PageBackground) {
	const filter = pageBg.filter && pageBg.filter !== 'none' ? pageBg.filter : 'none';
	layer.style.filter = filter;

	if (pageBg.type === 'image' && pageBg.imageId) {
		const src = imageSrc(pageBg.imageId);
		layer.style.backgroundImage = src ? `url("${src}")` : 'none';
		layer.style.backgroundColor = pageBg.color || DEFAULT_PAGE_BG.color || '#f8f6f2';
		layer.style.backgroundSize = 'cover';
		layer.style.backgroundPosition = 'center';
		layer.style.backgroundRepeat = 'no-repeat';
		return;
	}

	layer.style.backgroundImage = 'none';
	layer.style.backgroundColor = pageBg.color || DEFAULT_PAGE_BG.color || '#f8f6f2';
}

function isImageBg(pageBg: PageBackground): boolean {
	return pageBg.type === 'image' && Boolean(pageBg.imageId);
}

export type SceneScrollBackgroundHandle = {
	destroy: () => void;
	resyncActiveScene: () => void;
};

export function attachSceneScrollBackground(options: {
	scope: HTMLElement;
	scrollRoot: HTMLElement | null;
	layerA: HTMLElement;
	layerB: HTMLElement;
	onActiveScene?: (scene: HTMLElement) => void;
}): SceneScrollBackgroundHandle {
	const { scope, scrollRoot, layerA, layerB, onActiveScene } = options;

	let activeLayer: HTMLElement = layerA;
	let idleLayer: HTMLElement = layerB;
	let currentBg: PageBackground | null = null;
	let fadeTimer: ReturnType<typeof setTimeout> | null = null;

	layerA.classList.add('is-active');
	layerB.classList.remove('is-active');
	layerA.style.opacity = '1';
	layerB.style.opacity = '0';

	function swapLayers() {
		activeLayer.classList.remove('is-active');
		idleLayer.classList.add('is-active');
		const prev = activeLayer;
		activeLayer = idleLayer;
		idleLayer = prev;
	}

	function applyBackground(pageBg: PageBackground) {
		if (currentBg && pageBgEqual(pageBg, currentBg)) return;

		const prevBg = currentBg;
		currentBg = pageBg;

		if (prevBg && samePageImage(pageBg, prevBg)) {
			if (fadeTimer) {
				clearTimeout(fadeTimer);
				fadeTimer = null;
			}
			paintLayer(activeLayer, pageBg);
			activeLayer.classList.remove('is-color-transition');
			idleLayer.classList.remove('is-color-transition');
			activeLayer.style.opacity = '1';
			idleLayer.style.opacity = '0';
			return;
		}

		if (!prevBg) {
			paintLayer(activeLayer, pageBg);
			activeLayer.classList.toggle('is-color-transition', !isImageBg(pageBg));
			idleLayer.classList.remove('is-color-transition');
			activeLayer.style.opacity = '1';
			idleLayer.style.opacity = '0';
			return;
		}

		const useFade = isImageBg(pageBg) || isImageBg(prevBg);

		if (!useFade) {
			paintLayer(activeLayer, pageBg);
			activeLayer.classList.add('is-color-transition');
			idleLayer.classList.remove('is-color-transition');
			activeLayer.style.opacity = '1';
			idleLayer.style.opacity = '0';
			return;
		}

		activeLayer.classList.remove('is-color-transition');
		idleLayer.classList.remove('is-color-transition');
		paintLayer(idleLayer, pageBg);
		idleLayer.style.opacity = '0';

		requestAnimationFrame(() => {
			idleLayer.style.opacity = '1';
			activeLayer.style.opacity = '0';
			if (fadeTimer) clearTimeout(fadeTimer);
			fadeTimer = setTimeout(() => {
				swapLayers();
				fadeTimer = null;
			}, SCENE_BG_CROSSFADE_MS);
		});
	}

	function pickActiveScene(): HTMLElement | null {
		const scenes = scope.querySelectorAll<HTMLElement>('.novel-scene');
		if (scenes.length === 0) return null;

		const rootBounds = scrollRoot
			? scrollRoot.getBoundingClientRect()
			: { top: 0, bottom: window.innerHeight, height: window.innerHeight };

		const focusLine = rootBounds.top + rootBounds.height * 0.38;

		for (const scene of scenes) {
			const rect = scene.getBoundingClientRect();
			if (rect.top <= focusLine && rect.bottom > focusLine) return scene;
		}

		let best: HTMLElement | null = null;
		let bestDist = Infinity;

		for (const scene of scenes) {
			const rect = scene.getBoundingClientRect();
			if (rect.bottom <= rootBounds.top || rect.top >= rootBounds.bottom) continue;
			const center = rect.top + rect.height / 2;
			const dist = Math.abs(center - focusLine);
			if (dist < bestDist) {
				bestDist = dist;
				best = scene;
			}
		}

		return best ?? scenes[0] ?? null;
	}

	let lastActiveScene: HTMLElement | null = null;
	let lastActiveBgmKey: string | null = null;

	function sceneBgmKey(scene: HTMLElement): string {
		return scene.dataset.sceneBgm ?? scene.getAttribute('data-scene-bgm') ?? '';
	}

	function syncActiveScene() {
		const scene = pickActiveScene();
		if (!scene) return;

		const pageBg = parsePageBgFromElement(scene);
		const bgmKey = sceneBgmKey(scene);
		const bgChanged = !currentBg || !pageBgEqual(pageBg, currentBg);
		const sceneChanged = scene !== lastActiveScene;
		const bgmChanged = bgmKey !== lastActiveBgmKey;

		if (bgChanged) {
			applyBackground(pageBg);
			onActiveScene?.(scene);
		} else if (sceneChanged && bgmChanged) {
			// 같은 배경색/이미지지만 구간·BGM만 다른 경우
			onActiveScene?.(scene);
		}

		lastActiveScene = scene;
		lastActiveBgmKey = bgmKey;
	}

	const onScroll = () => syncActiveScene();
	const scrollTarget = scrollRoot ?? window;
	scrollTarget.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll, { passive: true });

	const intersection = new IntersectionObserver(
		() => syncActiveScene(),
		{
			root: scrollRoot,
			threshold: [0, 0.15, 0.35, 0.5, 0.65, 0.85, 1]
		}
	);

	function observeScenes() {
		intersection.disconnect();
		scope.querySelectorAll('.novel-scene').forEach((el) => intersection.observe(el));
		syncActiveScene();
	}

	observeScenes();

	const onPageBgChange = () => syncActiveScene();
	scope.addEventListener(PAGE_BG_CHANGE_EVENT, onPageBgChange);

	const mutation = new MutationObserver(() => observeScenes());
	mutation.observe(scope, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-page-bg'] });

	return {
		destroy: () => {
			scope.removeEventListener(PAGE_BG_CHANGE_EVENT, onPageBgChange);
			scrollTarget.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			intersection.disconnect();
			mutation.disconnect();
			if (fadeTimer) clearTimeout(fadeTimer);
		},
		/** BGM 등 클라이언트 준비 후 활성 구간 콜백을 다시 받을 때 사용 */
		resyncActiveScene: () => {
			lastActiveScene = null;
			lastActiveBgmKey = null;
			syncActiveScene();
		}
	};
}

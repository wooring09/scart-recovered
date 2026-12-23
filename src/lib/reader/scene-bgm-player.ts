import { normalizeSceneBgm, sceneBgmSrc } from '$lib/editor/scene-bgm';
import { SCENE_BG_CROSSFADE_MS } from '$lib/editor/scene-scroll-bg';
import type { SceneBgm } from '$lib/editor/types';

const FADE_MS = SCENE_BG_CROSSFADE_MS;
const LOAD_TIMEOUT_MS = 12_000;

function clampVolume(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.min(1, Math.max(0, value));
}

function lerpVolume(from: number, to: number, t: number): number {
	return clampVolume(from + (to - from) * t);
}

export type ReaderBgmState = {
	active: boolean;
	paused: boolean;
	name: string | null;
};

function readSceneBgm(scene: HTMLElement): SceneBgm | null {
	const raw = scene.dataset.sceneBgm ?? scene.getAttribute('data-scene-bgm');
	if (!raw) return null;
	const bgm = normalizeSceneBgm(raw);
	if (!bgm.audioId) return null;
	return bgm;
}

function bgmMatchesId(bgm: SceneBgm, audioId: string | null): boolean {
	return Boolean(bgm.audioId && audioId && bgm.audioId === audioId);
}

function audioMatchesBgm(audio: HTMLAudioElement, bgm: SceneBgm): boolean {
	const src = sceneBgmSrc(bgm);
	if (!src || !audio.src) return false;
	try {
		return new URL(src, window.location.href).href === audio.src;
	} catch {
		return false;
	}
}

function loadAudio(audio: HTMLAudioElement, src: string): Promise<void> {
	const resolved = new URL(src, window.location.href).href;
	if (audio.src === resolved && audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
		return Promise.resolve();
	}

	return new Promise((resolve, reject) => {
		let settled = false;
		const finish = (ok: boolean) => {
			if (settled) return;
			settled = true;
			cleanup();
			if (ok) resolve();
			else reject(new Error('audio load failed'));
		};

		const onReady = () => {
			if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) finish(true);
		};
		const onError = () => finish(false);

		const cleanup = () => {
			clearTimeout(timer);
			audio.removeEventListener('canplaythrough', onReady);
			audio.removeEventListener('canplay', onReady);
			audio.removeEventListener('loadeddata', onReady);
			audio.removeEventListener('error', onError);
		};

		const timer = setTimeout(() => {
			if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) finish(true);
			else finish(false);
		}, LOAD_TIMEOUT_MS);

		audio.addEventListener('canplaythrough', onReady);
		audio.addEventListener('canplay', onReady);
		audio.addEventListener('loadeddata', onReady);
		audio.addEventListener('error', onError);
		audio.src = src;
		audio.load();
		onReady();
	});
}

function crossfadePair(
	out: HTMLAudioElement,
	outFrom: number,
	outTo: number,
	inn: HTMLAudioElement,
	inFrom: number,
	inTo: number,
	ms: number,
	signal: AbortSignal
): Promise<void> {
	out.volume = clampVolume(outFrom);
	inn.volume = clampVolume(inFrom);

	if (signal.aborted || ms <= 0) {
		out.volume = clampVolume(outTo);
		inn.volume = clampVolume(inTo);
		return Promise.resolve();
	}

	return new Promise((resolve) => {
		const start = performance.now();
		const step = (now: number) => {
			if (signal.aborted) {
				resolve();
				return;
			}
			const t = Math.min(1, Math.max(0, (now - start) / ms));
			out.volume = lerpVolume(outFrom, outTo, t);
			inn.volume = lerpVolume(inFrom, inTo, t);
			if (t < 1) requestAnimationFrame(step);
			else {
				out.volume = clampVolume(outTo);
				inn.volume = clampVolume(inTo);
				resolve();
			}
		};
		requestAnimationFrame(step);
	});
}

function fadeSingle(
	audio: HTMLAudioElement,
	from: number,
	to: number,
	ms: number,
	signal: AbortSignal
): Promise<void> {
	audio.volume = clampVolume(from);
	if (signal.aborted || ms <= 0 || Math.abs(from - to) < 0.001) {
		audio.volume = clampVolume(to);
		return Promise.resolve();
	}

	return new Promise((resolve) => {
		const start = performance.now();
		const step = (now: number) => {
			if (signal.aborted) {
				resolve();
				return;
			}
			const t = Math.min(1, Math.max(0, (now - start) / ms));
			audio.volume = lerpVolume(from, to, t);
			if (t < 1) requestAnimationFrame(step);
			else {
				audio.volume = clampVolume(to);
				resolve();
			}
		};
		requestAnimationFrame(step);
	});
}

export function createSceneBgmPlayer(onStateChange: (state: ReaderBgmState) => void) {
	const audioA = new Audio();
	const audioB = new Audio();
	audioA.loop = true;
	audioB.loop = true;
	audioA.preload = 'auto';
	audioB.preload = 'auto';

	let front: HTMLAudioElement = audioA;
	let back: HTMLAudioElement = audioB;
	let currentId: string | null = null;
	let currentName: string | null = null;
	let targetVolume = 0.6;
	let userPaused = false;
	let fadeAbort: AbortController | null = null;
	let transitionToken = 0;
	/** 현재 crossfade/start가 목표로 하는 audioId */
	let transitioningToId: string | null = null;
	let autoplayRetry: (() => void) | null = null;
	let autoplayRetryListenersAttached = false;

	function clearAutoplayRetry() {
		autoplayRetry = null;
	}

	function attachAutoplayRetryListener() {
		if (autoplayRetryListenersAttached) return;
		autoplayRetryListenersAttached = true;
		const onGesture = () => {
			document.removeEventListener('pointerdown', onGesture, true);
			document.removeEventListener('keydown', onGesture, true);
			const retry = autoplayRetry;
			autoplayRetry = null;
			retry?.();
		};
		document.addEventListener('pointerdown', onGesture, true);
		document.addEventListener('keydown', onGesture, true);
	}

	function scheduleAutoplayRetry(retry: () => void) {
		autoplayRetry = retry;
		attachAutoplayRetryListener();
	}

	async function resumeAfterAutoplayBlock() {
		if (!currentId || userPaused) return;
		front.volume = 0;
		try {
			await front.play();
		} catch {
			return;
		}
		const ac = new AbortController();
		fadeAbort = ac;
		await fadeSingle(front, 0, targetVolume, FADE_MS, ac.signal);
		if (fadeAbort === ac) fadeAbort = null;
		notify();
	}

	function notify() {
		onStateChange({
			active: currentId !== null,
			paused: userPaused,
			name: currentName
		});
	}

	function cancelFade() {
		fadeAbort?.abort();
		fadeAbort = null;
	}

	function swapBuffers() {
		const nextFront = back;
		back = front;
		front = nextFront;
	}

	function stopBuffer(audio: HTMLAudioElement) {
		audio.pause();
		audio.currentTime = 0;
		audio.volume = 0;
	}

	async function fadeFrontTo(volume: number) {
		if (!currentId) return;
		cancelFade();
		const ac = new AbortController();
		fadeAbort = ac;
		const from = clampVolume(front.volume);
		await fadeSingle(front, from, volume, FADE_MS, ac.signal);
		if (fadeAbort === ac) fadeAbort = null;
	}

	function isPlayingTarget(bgm: SceneBgm): boolean {
		if (!bgm.audioId || !currentId || !bgmMatchesId(bgm, currentId)) return false;
		if (!audioMatchesBgm(front, bgm)) return false;
		return !front.paused || userPaused;
	}

	function continueSameBgm(bgm: SceneBgm) {
		if (!bgm.audioId) return;
		currentId = bgm.audioId;
		currentName = bgm.name ?? null;
		targetVolume = clampVolume(bgm.volume ?? 0.6);
		transitioningToId = null;
		if (!userPaused && !front.paused && Math.abs(front.volume - targetVolume) > 0.02) {
			void fadeFrontTo(targetVolume);
		}
		notify();
	}

	async function fadeOutAndStop() {
		if (!currentId && !front.src) return;

		const token = ++transitionToken;
		transitioningToId = null;
		cancelFade();

		if (front.src) {
			const ac = new AbortController();
			fadeAbort = ac;
			await fadeSingle(front, front.volume, 0, FADE_MS, ac.signal);
			if (token !== transitionToken) return;
			if (fadeAbort === ac) fadeAbort = null;
			stopBuffer(front);
		}

		currentId = null;
		currentName = null;
		notify();
	}

	async function startPlayback(bgm: SceneBgm) {
		const src = sceneBgmSrc(bgm);
		if (!src || !bgm.audioId) return;

		if (isPlayingTarget(bgm)) {
			continueSameBgm(bgm);
			return;
		}

		const token = ++transitionToken;
		transitioningToId = bgm.audioId;
		cancelFade();
		currentName = bgm.name ?? null;
		targetVolume = clampVolume(bgm.volume ?? 0.6);

		try {
			await loadAudio(front, src);
		} catch {
			if (transitioningToId === bgm.audioId) transitioningToId = null;
			return;
		}
		if (token !== transitionToken) return;

		front.currentTime = 0;
		front.volume = 0;

		if (userPaused) {
			currentId = bgm.audioId;
			transitioningToId = null;
			notify();
			return;
		}

		try {
			await front.play();
		} catch {
			currentId = bgm.audioId;
			transitioningToId = null;
			scheduleAutoplayRetry(() => {
				void resumeAfterAutoplayBlock();
			});
			notify();
			return;
		}
		if (token !== transitionToken) return;

		currentId = bgm.audioId;
		const ac = new AbortController();
		fadeAbort = ac;
		await fadeSingle(front, 0, targetVolume, FADE_MS, ac.signal);
		if (fadeAbort === ac) fadeAbort = null;
		if (token === transitionToken) transitioningToId = null;
		notify();
	}

	async function crossfadeTo(bgm: SceneBgm) {
		const src = sceneBgmSrc(bgm);
		if (!src || !bgm.audioId) return;

		if (isPlayingTarget(bgm)) {
			continueSameBgm(bgm);
			return;
		}

		const token = ++transitionToken;
		transitioningToId = bgm.audioId;
		cancelFade();
		const ac = new AbortController();
		fadeAbort = ac;

		const outgoing = front;
		const incoming = back;
		const outFrom = clampVolume(outgoing.volume);
		const nextVolume = clampVolume(bgm.volume ?? 0.6);
		currentName = bgm.name ?? null;

		try {
			await loadAudio(incoming, src);
		} catch {
			if (transitioningToId === bgm.audioId) transitioningToId = null;
			if (fadeAbort === ac) fadeAbort = null;
			return;
		}
		if (token !== transitionToken) return;

		incoming.currentTime = 0;
		incoming.volume = 0;

		if (!userPaused) {
			try {
				await incoming.play();
			} catch {
				scheduleAutoplayRetry(() => {
					void resumeAfterAutoplayBlock();
				});
				if (fadeAbort === ac) fadeAbort = null;
				if (transitioningToId === bgm.audioId) transitioningToId = null;
				notify();
				return;
			}
		}
		if (token !== transitionToken) return;

		await crossfadePair(
			outgoing,
			outFrom,
			0,
			incoming,
			0,
			userPaused ? 0 : nextVolume,
			FADE_MS,
			ac.signal
		);

		if (token !== transitionToken) return;

		stopBuffer(outgoing);
		swapBuffers();

		currentId = bgm.audioId;
		targetVolume = nextVolume;
		if (fadeAbort === ac) fadeAbort = null;
		if (token === transitionToken) transitioningToId = null;
		notify();
	}

	function applySceneBgm(bgm: SceneBgm | null) {
		if (!bgm?.audioId) {
			if (currentId || front.src || transitioningToId) void fadeOutAndStop();
			return;
		}

		if (isPlayingTarget(bgm)) {
			continueSameBgm(bgm);
			return;
		}

		if (transitioningToId === bgm.audioId) return;

		const hasAudibleTrack = Boolean(currentId && front.src);

		if (!hasAudibleTrack) {
			void startPlayback(bgm);
			return;
		}

		void crossfadeTo(bgm);
	}

	return {
		onActiveScene(scene: HTMLElement) {
			applySceneBgm(readSceneBgm(scene));
		},

		resetActiveScene() {
			/* scroll sync always re-applies BGM; nothing to reset */
		},

		togglePause() {
			if (!currentId) return;

			userPaused = !userPaused;

			if (userPaused) {
				cancelFade();
				front.pause();
			} else {
				front.volume = 0;
				void front
					.play()
					.then(() => fadeFrontTo(targetVolume))
					.catch(() => undefined);
			}

			notify();
		},

		destroy() {
			transitionToken++;
			transitioningToId = null;
			cancelFade();
			clearAutoplayRetry();
			stopBuffer(audioA);
			stopBuffer(audioB);
			audioA.removeAttribute('src');
			audioB.removeAttribute('src');
			currentId = null;
			currentName = null;
			front = audioA;
			back = audioB;
			notify();
		}
	};
}

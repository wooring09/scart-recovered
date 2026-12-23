import { displayAudioName } from './audio-utils';
import type { SceneBgm } from './types';
import { DEFAULT_SCENE_BGM } from './types';

export function normalizeSceneBgm(raw: unknown): SceneBgm {
	if (typeof raw === 'string') {
		try {
			return normalizeSceneBgm(JSON.parse(raw));
		} catch {
			return { ...DEFAULT_SCENE_BGM };
		}
	}
	if (!raw || typeof raw !== 'object') return { ...DEFAULT_SCENE_BGM };
	const data = raw as Record<string, unknown>;
	const audioId = (data.audioId as string | null) ?? null;
	return {
		audioId,
		name: audioId ? displayAudioName(data.name as string | null) : null,
		volume: typeof data.volume === 'number' ? data.volume : DEFAULT_SCENE_BGM.volume
	};
}

export function cloneSceneBgm(bgm: SceneBgm): SceneBgm {
	return { ...bgm };
}

export function serializeSceneBgm(bgm: SceneBgm): string {
	return JSON.stringify(normalizeSceneBgm(bgm));
}

export function sceneBgmSrc(bgm: SceneBgm): string | null {
	if (!bgm.audioId) return null;
	return `/api/audio/${bgm.audioId}`;
}

export function sceneBgmFromDrag(audio: {
	audioId: string;
	name?: string;
}): SceneBgm {
	return {
		audioId: audio.audioId,
		name: displayAudioName(audio.name),
		volume: DEFAULT_SCENE_BGM.volume
	};
}

export function defaultAudioName(filename: string): string {
	const base = filename.replace(/\.[^.]+$/, '').trim();
	return base || filename.trim() || '배경음악';
}

export function displayAudioName(name?: string | null): string {
	const trimmed = name?.trim();
	return trimmed || '배경음악';
}

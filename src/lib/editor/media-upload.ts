import { resolveImageSrc } from './default-images';
import type { AudioDTO } from '$lib/server/model/audio';

export type UploadedImage = {
	imageId: string;
	contentType: string;
	src: string;
};

export function isImageFile(file: File): boolean {
	if (file.type.startsWith('image/')) return true;
	return /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i.test(file.name);
}

export function isAudioFile(file: File): boolean {
	if (file.type.startsWith('audio/')) return true;
	return /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name);
}

export function pickMediaFile(files: FileList | File[] | null | undefined): File | null {
	if (!files?.length) return null;
	const list = files instanceof FileList ? [...files] : files;
	return list.find((file) => isImageFile(file) || isAudioFile(file)) ?? null;
}

export function filesFromClipboard(data: DataTransfer | null): File[] {
	if (!data) return [];
	const fromItems: File[] = [];
	for (const item of data.items) {
		if (item.kind !== 'file') continue;
		const file = item.getAsFile();
		if (file) fromItems.push(file);
	}
	if (fromItems.length) return fromItems;
	return data.files?.length ? [...data.files] : [];
}

export async function uploadImageFile(file: File): Promise<UploadedImage | null> {
	const fd = new FormData();
	fd.append('file', file);
	const res = await fetch('/api/image', { method: 'POST', body: fd });
	if (!res.ok) return null;
	const created = (await res.json()) as { imageId: string; contentType: string };
	return {
		imageId: created.imageId,
		contentType: created.contentType,
		src: resolveImageSrc(created.imageId) ?? `/api/image/${created.imageId}`
	};
}

export async function uploadAudioFile(file: File): Promise<AudioDTO | null> {
	const fd = new FormData();
	fd.append('file', file);
	const res = await fetch('/api/audio', { method: 'POST', body: fd });
	if (!res.ok) return null;
	return (await res.json()) as AudioDTO;
}

export function notifyMediaUploaded(
	type: 'image',
	payload: UploadedImage
): void;
export function notifyMediaUploaded(type: 'audio', payload: AudioDTO): void;
export function notifyMediaUploaded(type: 'image' | 'audio', payload: UploadedImage | AudioDTO) {
	window.dispatchEvent(new CustomEvent('scart-media-uploaded', { detail: { type, payload } }));
}

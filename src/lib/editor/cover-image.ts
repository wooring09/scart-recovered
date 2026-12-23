import { imageIdFromSrc, resolveImageSrc } from './default-images';

const API_PREFIX = '/api/image/';

export function coverImageFromId(imageId: string): string {
	return resolveImageSrc(imageId) ?? `${API_PREFIX}${imageId}`;
}

export function coverImageIdFromValue(coverImage: string): string | null {
	return imageIdFromSrc(coverImage);
}

export function isUploadedCover(coverImage: string): boolean {
	return coverImage.startsWith(API_PREFIX);
}

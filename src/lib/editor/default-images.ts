export type DefaultMediaImage = {
	imageId: string;
	src: string;
	isDefault: true;
};

export const DEFAULT_MEDIA_IMAGES: DefaultMediaImage[] = [
	{ imageId: 'default:1', src: '/image/novel_cover/1.png', isDefault: true },
	{ imageId: 'default:2', src: '/image/novel_cover/2.png', isDefault: true },
	{ imageId: 'default:3', src: '/image/novel_cover/3.png', isDefault: true }
];

export function isDefaultImageId(imageId: string): boolean {
	return imageId.startsWith('default:');
}

export function resolveImageSrc(imageId?: string | null): string | null {
	if (!imageId) return null;
	const builtIn = DEFAULT_MEDIA_IMAGES.find((item) => item.imageId === imageId);
	if (builtIn) return builtIn.src;
	if (imageId.startsWith('/')) return imageId;
	return `/api/image/${imageId}`;
}

export function imageIdFromSrc(src: string): string | null {
	const builtIn = DEFAULT_MEDIA_IMAGES.find((item) => item.src === src);
	if (builtIn) return builtIn.imageId;
	const apiMatch = src.match(/^\/api\/image\/([^/]+)$/);
	return apiMatch?.[1] ?? null;
}

export type GalleryImage = {
	imageId: string;
	src: string;
	isDefault?: boolean;
};

export function buildMediaGallery(images: { imageId: string }[]): GalleryImage[] {
	const seen = new Set<string>();
	const gallery: GalleryImage[] = [];

	for (const img of images) {
		if (seen.has(img.imageId)) continue;
		seen.add(img.imageId);
		gallery.push({
			imageId: img.imageId,
			src: resolveImageSrc(img.imageId) ?? `/api/image/${img.imageId}`
		});
	}

	for (const img of DEFAULT_MEDIA_IMAGES) {
		if (seen.has(img.imageId)) continue;
		seen.add(img.imageId);
		gallery.push(img);
	}

	return gallery;
}

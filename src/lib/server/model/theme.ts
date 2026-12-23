import type { ThemeStyles } from '$lib/editor/types';

export interface EditorThemeDoc {
	ownerUsername: string;
	name: string;
	styles: ThemeStyles;
	createdAt: FirebaseFirestore.Timestamp;
	updatedAt: FirebaseFirestore.Timestamp;
}

export interface EditorThemeDTO {
	themeId: string;
	ownerUsername: string;
	name: string;
	styles: ThemeStyles;
	createdAt: Date;
	updatedAt: Date;
}

export function themeFromDoc(id: string, data: EditorThemeDoc): EditorThemeDTO {
	return {
		themeId: id,
		ownerUsername: data.ownerUsername,
		name: data.name,
		styles: data.styles ?? {},
		createdAt: data.createdAt.toDate(),
		updatedAt: data.updatedAt.toDate()
	};
}

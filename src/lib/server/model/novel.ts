import type { JSONContent } from '@tiptap/core';
import { parseContentJson } from '$lib/editor/default-document';

export type Visibility = 'public' | 'partial' | 'private';

export interface NovelDoc {
	writerUsername: string;
	authorName?: string;
	accessedUsernames: string[];
	title: string;
	content?: string;
	contentJson?: JSONContent | string;
	viewership: number;
	visibility: Visibility;
	coverImage: string;
	createdAt: FirebaseFirestore.Timestamp;
	updatedAt: FirebaseFirestore.Timestamp;
}

export interface NovelDTO {
	novelId: string;
	title: string;
	writerUsername: string;
	authorName: string;
	accessedUsernames: string[];
	contentJson: JSONContent;
	viewership: number;
	visibility: Visibility;
	coverImage: string;
	createdAt: Date;
	updatedAt: Date;
}

export function novelFromDoc(id: string, data: NovelDoc): NovelDTO {
	return {
		novelId: id,
		title: data.title,
		writerUsername: data.writerUsername,
		authorName: data.authorName ?? '',
		accessedUsernames: data.accessedUsernames ?? [],
		contentJson: parseContentJson(data.contentJson),
		viewership: data.viewership ?? 0,
		visibility: data.visibility ?? 'public',
		coverImage: data.coverImage,
		createdAt: data.createdAt.toDate(),
		updatedAt: data.updatedAt.toDate()
	};
}

export interface CreateNovelRequest {
	title: string;
	coverImage?: string;
}

export interface UpdateNovelContentRequest {
	contentJson: JSONContent;
	title?: string;
	authorName?: string;
	visibility?: Visibility;
	coverImage?: string;
}

export interface UpdateNovelSettingRequest {
	visibility?: Visibility;
	title?: string;
	coverImage?: string;
}

export interface MessageDTO {
	message: string;
}

const COVERS = ['/image/novel_cover/1.png', '/image/novel_cover/2.png', '/image/novel_cover/3.png'];

export function randomCoverImage(): string {
	return COVERS[Math.floor(Math.random() * COVERS.length)]!;
}

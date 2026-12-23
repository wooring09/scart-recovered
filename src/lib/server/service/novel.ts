import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getDb } from '$lib/server/firebase-admin';
import { AppError } from '$lib/server/model/errors';
import { createDefaultDocument } from '$lib/editor/default-document';
import type { JSONContent } from '@tiptap/core';
import {
	type NovelDoc,
	type NovelDTO,
	type Visibility,
	type MessageDTO,
	novelFromDoc,
	randomCoverImage
} from '$lib/server/model/novel';

const COLLECTION = 'novels';

export class NovelService {
	static async getNovelsWithUsername(targetUsername: string, username: string | null): Promise<NovelDTO[]> {
		const db = getDb();
		const snap = await db
			.collection(COLLECTION)
			.where('writerUsername', '==', targetUsername)
			.orderBy('updatedAt', 'desc')
			.get();

		return snap.docs
			.map((d) => novelFromDoc(d.id, d.data() as NovelDoc))
			.filter((n) => targetUsername === username || n.visibility === 'public');
	}

	static async getNovelCoverCards(length = 28): Promise<(string | null)[]> {
		const novels = await this.getPopularPublicNovels(0, length);
		const coverCards: (string | null)[] = novels.map((n) => n.coverImage);
		while (coverCards.length < length) coverCards.push(null);
		return coverCards;
	}

	static async createNovel(
		title: string,
		coverImage: string | undefined,
		username: string
	): Promise<NovelDTO> {
		const db = getDb();
		const now = Timestamp.now();
		const doc: Omit<NovelDoc, 'createdAt' | 'updatedAt'> & { createdAt: Timestamp; updatedAt: Timestamp } = {
			writerUsername: username,
			authorName: username,
			accessedUsernames: [],
			title,
			contentJson: createDefaultDocument(title),
			viewership: 0,
			visibility: 'public',
			coverImage: coverImage ?? randomCoverImage(),
			createdAt: now,
			updatedAt: now
		};
		const ref = await db.collection(COLLECTION).add(doc);
		return novelFromDoc(ref.id, { ...doc } as NovelDoc);
	}

	static async deleteNovel(novelId: string, username: string): Promise<MessageDTO> {
		const db = getDb();
		const ref = db.collection(COLLECTION).doc(novelId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Novel with supplied novel_id does not exist.');

		const data = snap.data() as NovelDoc;
		if (username !== data.writerUsername && data.accessedUsernames.includes(username)) {
			throw new AppError(401, 'No access to delete novel');
		}
		if (username !== data.writerUsername) {
			throw new AppError(401, 'No access to delete novel');
		}

		await ref.delete();
		return { message: 'Successfully deleted.' };
	}

	static async updateViewership(novelId: string): Promise<NovelDTO> {
		const db = getDb();
		const ref = db.collection(COLLECTION).doc(novelId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Novel with supplied novel_id does not exist.');

		await ref.update({ viewership: FieldValue.increment(1) });
		const updated = await ref.get();
		return novelFromDoc(updated.id, updated.data() as NovelDoc);
	}

	static async updateNovelContent(
		novelId: string,
		contentJson: JSONContent,
		username: string,
		meta?: {
			title?: string;
			authorName?: string;
			visibility?: Visibility;
			coverImage?: string;
		}
	): Promise<NovelDTO> {
		const db = getDb();
		const ref = db.collection(COLLECTION).doc(novelId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Novel with supplied novel_id does not exist.');

		const data = snap.data() as NovelDoc;
		if (data.writerUsername !== username) throw new AppError(401, 'No access to update novel.');

		const updates: Record<string, unknown> = { contentJson, updatedAt: Timestamp.now() };
		if (meta?.title !== undefined) updates.title = meta.title;
		if (meta?.authorName !== undefined) updates.authorName = meta.authorName;
		if (meta?.visibility !== undefined) updates.visibility = meta.visibility;
		if (meta?.coverImage !== undefined) updates.coverImage = meta.coverImage;

		await ref.update(updates);
		const updated = await ref.get();
		return novelFromDoc(updated.id, updated.data() as NovelDoc);
	}

	static async updateNovelSetting(
		novelId: string,
		visibility: Visibility | undefined,
		title: string | undefined,
		coverImage: string | undefined,
		username: string
	): Promise<NovelDTO> {
		const db = getDb();
		const ref = db.collection(COLLECTION).doc(novelId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Novel with supplied novel_id does not exist.');

		const data = snap.data() as NovelDoc;
		if (data.writerUsername !== username) throw new AppError(401, 'No access to update novel.');

		const updates: Record<string, unknown> = { updatedAt: Timestamp.now() };
		if (visibility) updates.visibility = visibility;
		if (title) updates.title = title;
		if (coverImage) updates.coverImage = coverImage;

		await ref.update(updates);
		const updated = await ref.get();
		return novelFromDoc(updated.id, updated.data() as NovelDoc);
	}

	static async getAccessedNovel(novelId: string, username: string | null): Promise<NovelDTO> {
		const db = getDb();
		const snap = await db.collection(COLLECTION).doc(novelId).get();
		if (!snap.exists) throw new AppError(404, 'Novel with supplied novel_id does not exist.');

		const data = snap.data() as NovelDoc;
		if (!this.checkAccessedUser(data, username)) {
			throw new AppError(401, 'No access to get novel.');
		}

		if (username !== data.writerUsername) {
			return this.updateViewership(novelId);
		}
		return novelFromDoc(snap.id, data);
	}

	static async getOwnNovel(novelId: string, username: string | null): Promise<NovelDTO> {
		const db = getDb();
		const snap = await db.collection(COLLECTION).doc(novelId).get();
		if (!snap.exists) throw new AppError(404, 'Novel with supplied novel_id does not exist.');

		const data = snap.data() as NovelDoc;
		if (data.writerUsername !== username) throw new AppError(401, 'No access to get novel.');

		return novelFromDoc(snap.id, data);
	}

	static async getAllPublicNovels(): Promise<NovelDTO[]> {
		const db = getDb();
		const snap = await db.collection(COLLECTION).where('visibility', '==', 'public').get();
		return snap.docs.map((d) => novelFromDoc(d.id, d.data() as NovelDoc));
	}

	static async getPopularPublicNovels(skip = 0, limit = 10): Promise<NovelDTO[]> {
		const db = getDb();
		const snap = await db
			.collection(COLLECTION)
			.where('visibility', '==', 'public')
			.orderBy('viewership', 'desc')
			.offset(skip)
			.limit(limit)
			.get();
		return snap.docs.map((d) => novelFromDoc(d.id, d.data() as NovelDoc));
	}

	static checkAccessedUser(novel: NovelDoc, username: string | null): boolean {
		if (novel.visibility === 'private') {
			return username === novel.writerUsername;
		}
		if (novel.visibility === 'partial') {
			if (username !== novel.writerUsername && !novel.accessedUsernames.includes(username ?? '')) {
				return true;
			}
			return false;
		}
		if (novel.visibility === 'public') return true;
		return false;
	}
}

import { Timestamp } from 'firebase-admin/firestore';
import { getDb, getBucket } from '$lib/server/firebase-admin';
import { AppError } from '$lib/server/model/errors';
import { type ImageDoc, type ImageDTO, imageFromDoc } from '$lib/server/model/image';

const COLLECTION = 'images';

export class ImageService {
	static async createImage(
		buffer: Buffer,
		contentType: string,
		username: string
	): Promise<ImageDTO> {
		const db = getDb();
		const now = Timestamp.now();
		const ref = db.collection(COLLECTION).doc();
		const storagePath = `images/${ref.id}`;

		const doc: ImageDoc = {
			ownerUsername: username,
			contentType,
			storagePath,
			createdAt: now
		};

		await ref.set(doc);
		await getBucket().file(storagePath).save(buffer, { contentType });

		return imageFromDoc(ref.id, doc);
	}

	static async streamImage(imageId: string): Promise<{ buffer: Buffer; contentType: string }> {
		const snap = await getDb().collection(COLLECTION).doc(imageId).get();
		if (!snap.exists) throw new AppError(404, 'Image with supplied id does not exist.');
		const data = snap.data() as ImageDoc;
		const [buffer] = await getBucket().file(data.storagePath).download();
		return { buffer, contentType: data.contentType };
	}

	static async getImagesWithUsername(username: string): Promise<ImageDTO[]> {
		const snap = await getDb()
			.collection(COLLECTION)
			.where('ownerUsername', '==', username)
			.orderBy('createdAt', 'desc')
			.get();
		return snap.docs.map((d) => imageFromDoc(d.id, d.data() as ImageDoc));
	}

	static async getImagesPage(
		username: string,
		limit = 24,
		cursor?: string | null
	): Promise<{ images: ImageDTO[]; nextCursor: string | null }> {
		const db = getDb();
		let query = db
			.collection(COLLECTION)
			.where('ownerUsername', '==', username)
			.orderBy('createdAt', 'desc')
			.limit(limit + 1);

		if (cursor) {
			const cursorSnap = await db.collection(COLLECTION).doc(cursor).get();
			if (cursorSnap.exists) {
				query = query.startAfter(cursorSnap);
			}
		}

		const snap = await query.get();
		const hasMore = snap.docs.length > limit;
		const docs = hasMore ? snap.docs.slice(0, limit) : snap.docs;
		return {
			images: docs.map((d) => imageFromDoc(d.id, d.data() as ImageDoc)),
			nextCursor: hasMore ? (docs[docs.length - 1]?.id ?? null) : null
		};
	}

	static async deleteImage(imageId: string, username: string): Promise<ImageDTO> {
		const ref = getDb().collection(COLLECTION).doc(imageId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Image with supplied id does not exist.');

		const data = snap.data() as ImageDoc;
		if (data.ownerUsername !== username) throw new AppError(401, 'No access to delete image.');

		await getBucket()
			.file(data.storagePath)
			.delete()
			.catch(() => {});
		await ref.delete();
		return imageFromDoc(snap.id, data);
	}
}

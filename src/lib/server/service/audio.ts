import { Timestamp } from 'firebase-admin/firestore';
import { getDb, getBucket } from '$lib/server/firebase-admin';
import { AppError } from '$lib/server/model/errors';
import { type AudioDoc, type AudioDTO, audioFromDoc } from '$lib/server/model/audio';

const COLLECTION = 'audio';
const ALLOWED = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/x-wav']);

function normalizeName(name: string): string {
	const trimmed = name.trim();
	return trimmed || '배경음악';
}

export class AudioService {
	static async createAudio(
		buffer: Buffer,
		contentType: string,
		username: string,
		name: string
	): Promise<AudioDTO> {
		if (!ALLOWED.has(contentType)) {
			throw new AppError(400, '지원하지 않는 오디오 형식입니다.');
		}
		const db = getDb();
		const now = Timestamp.now();
		const ref = db.collection(COLLECTION).doc();
		const storagePath = `audio/${ref.id}`;
		const doc: AudioDoc = {
			ownerUsername: username,
			name: normalizeName(name),
			contentType,
			storagePath,
			createdAt: now
		};
		await ref.set(doc);
		await getBucket().file(storagePath).save(buffer, { contentType });
		return audioFromDoc(ref.id, doc);
	}

	static async streamAudio(audioId: string): Promise<{ buffer: Buffer; contentType: string }> {
		const snap = await getDb().collection(COLLECTION).doc(audioId).get();
		if (!snap.exists) throw new AppError(404, 'Audio does not exist.');
		const data = snap.data() as AudioDoc;
		const [buffer] = await getBucket().file(data.storagePath).download();
		return { buffer, contentType: data.contentType };
	}

	static async getAudiosPage(
		username: string,
		limit = 24,
		cursor?: string | null
	): Promise<{ audios: AudioDTO[]; nextCursor: string | null }> {
		const snap = await getDb().collection(COLLECTION).where('ownerUsername', '==', username).get();
		const sorted = snap.docs
			.map((d) => ({ id: d.id, data: d.data() as AudioDoc, createdAt: d.data().createdAt.toMillis() }))
			.sort((a, b) => b.createdAt - a.createdAt);

		let start = 0;
		if (cursor) {
			const cursorIndex = sorted.findIndex((item) => item.id === cursor);
			start = cursorIndex >= 0 ? cursorIndex + 1 : 0;
		}

		const page = sorted.slice(start, start + limit + 1);
		const hasMore = page.length > limit;
		const docs = hasMore ? page.slice(0, limit) : page;

		return {
			audios: docs.map((item) => audioFromDoc(item.id, item.data)),
			nextCursor: hasMore ? (docs[docs.length - 1]?.id ?? null) : null
		};
	}

	static async deleteAudio(audioId: string, username: string): Promise<AudioDTO> {
		const ref = getDb().collection(COLLECTION).doc(audioId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Audio does not exist.');
		const data = snap.data() as AudioDoc;
		if (data.ownerUsername !== username) throw new AppError(403, 'Forbidden.');
		await getBucket()
			.file(data.storagePath)
			.delete()
			.catch(() => undefined);
		await ref.delete();
		return audioFromDoc(snap.id, data);
	}

	static async updateAudio(audioId: string, username: string, patch: { name?: string }): Promise<AudioDTO> {
		const ref = getDb().collection(COLLECTION).doc(audioId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Audio does not exist.');
		const data = snap.data() as AudioDoc;
		if (data.ownerUsername !== username) throw new AppError(403, 'Forbidden.');

		const updates: Partial<AudioDoc> = {};
		if (patch.name !== undefined) updates.name = normalizeName(patch.name);
		if (Object.keys(updates).length === 0) return audioFromDoc(snap.id, data);

		await ref.update(updates);
		const updated = await ref.get();
		return audioFromDoc(updated.id, updated.data() as AudioDoc);
	}
}

import { Timestamp } from 'firebase-admin/firestore';
import { getDb, getAdminAuth } from '$lib/server/firebase-admin';
import { AppError } from '$lib/server/model/errors';
import {
	type UserDoc,
	type UserDTO,
	userFromDoc
} from '$lib/server/model/user';

const USERS = 'users';
const USERNAMES = 'usernames';

export class UserService {
	static async getUserByUid(uid: string): Promise<UserDTO | null> {
		const snap = await getDb().collection(USERS).doc(uid).get();
		if (!snap.exists) return null;
		return userFromDoc(snap.id, snap.data() as UserDoc);
	}

	static async getUser(username: string): Promise<UserDTO> {
		const snap = await getDb().collection(USERS).where('username', '==', username).limit(1).get();
		if (snap.empty) throw new AppError(404, 'User with username does not exist');
		const doc = snap.docs[0]!;
		return userFromDoc(doc.id, doc.data() as UserDoc);
	}

	static async getAllUsers(): Promise<UserDTO[]> {
		const snap = await getDb().collection(USERS).get();
		return snap.docs.map((d) => userFromDoc(d.id, d.data() as UserDoc));
	}

	static async checkDuplicate(username: string): Promise<void> {
		const snap = await getDb().collection(USERNAMES).doc(username).get();
		if (snap.exists) throw new AppError(409, '같은 이름의 유저가 이미 존재합니다');
	}

	static async createProfile(
		uid: string,
		email: string,
		username: string,
		profileImage = ''
	): Promise<UserDTO> {
		await this.checkDuplicate(username);
		const db = getDb();
		const now = Timestamp.now();
		const userDoc: UserDoc = {
			uid,
			username,
			email,
			profileImage,
			bio: '',
			createdAt: now
		};

		const batch = db.batch();
		batch.set(db.collection(USERS).doc(uid), userDoc);
		batch.set(db.collection(USERNAMES).doc(username), { uid });
		await batch.commit();
		return userFromDoc(uid, userDoc);
	}

	static async updateUserSetting(
		username: string,
		bio?: string,
		profileImage?: string
	): Promise<UserDTO> {
		const user = await this.getUser(username);
		const ref = getDb().collection(USERS).doc(user.uid);
		const updates: Partial<UserDoc> = {};
		if (bio !== undefined) updates.bio = bio;
		if (profileImage !== undefined) updates.profileImage = profileImage;
		await ref.update(updates);
		const updated = await ref.get();
		return userFromDoc(updated.id, updated.data() as UserDoc);
	}

	static async deleteUser(uid: string): Promise<void> {
		const snap = await getDb().collection(USERS).doc(uid).get();
		if (!snap.exists) throw new AppError(404, 'User does not exist');
		const data = snap.data() as UserDoc;
		const batch = getDb().batch();
		batch.delete(getDb().collection(USERS).doc(uid));
		batch.delete(getDb().collection(USERNAMES).doc(data.username));
		await batch.commit();
		await getAdminAuth().deleteUser(uid);
	}
}

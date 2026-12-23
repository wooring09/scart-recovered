export interface UserDoc {
	uid: string;
	username: string;
	email: string;
	profileImage: string;
	bio: string;
	createdAt: FirebaseFirestore.Timestamp;
}

export interface UserDTO {
	uid: string;
	username: string;
	email: string;
	profileImage: string;
	bio: string;
	createdAt: Date;
}

export function userFromDoc(id: string, data: UserDoc): UserDTO {
	return {
		uid: id,
		username: data.username,
		email: data.email ?? '',
		profileImage: data.profileImage,
		bio: data.bio ?? '',
		createdAt: data.createdAt.toDate()
	};
}

export interface CreateProfileRequest {
	username: string;
}

export interface UpdateUserSettingRequest {
	bio?: string;
	profileImage?: string;
}

const COVERS = ['/image/novel_cover/1.png', '/image/novel_cover/2.png', '/image/novel_cover/3.png'];

export function randomProfileImage(): string {
	return COVERS[Math.floor(Math.random() * COVERS.length)]!;
}

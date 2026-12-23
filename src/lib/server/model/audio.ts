export interface AudioDoc {
	ownerUsername: string;
	name: string;
	contentType: string;
	storagePath: string;
	createdAt: FirebaseFirestore.Timestamp;
}

export interface AudioDTO {
	audioId: string;
	ownerUsername: string;
	name: string;
	contentType: string;
	src: string;
	createdAt: Date;
}

export function audioFromDoc(id: string, data: AudioDoc): AudioDTO {
	return {
		audioId: id,
		ownerUsername: data.ownerUsername,
		name: data.name?.trim() || '배경음악',
		contentType: data.contentType,
		src: `/api/audio/${id}`,
		createdAt: data.createdAt.toDate()
	};
}

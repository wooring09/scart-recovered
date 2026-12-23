export interface ImageDoc {
	ownerUsername: string;
	contentType: string;
	storagePath: string;
	createdAt: FirebaseFirestore.Timestamp;
}

export interface ImageDTO {
	imageId: string;
	ownerUsername: string;
	contentType: string;
	storagePath: string;
	createdAt: Date;
}

export function imageFromDoc(id: string, data: ImageDoc): ImageDTO {
	return {
		imageId: id,
		ownerUsername: data.ownerUsername,
		contentType: data.contentType,
		storagePath: data.storagePath,
		createdAt: data.createdAt.toDate()
	};
}

import type { UserDTO } from '$lib/server/model/user';

declare global {
	namespace App {
		interface Locals {
			uid: string | null;
			user: UserDTO | null;
		}
	}
}

export {};

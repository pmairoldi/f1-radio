import { getPosts } from '#lib/blog.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const posts = getPosts();
	return { posts };
};

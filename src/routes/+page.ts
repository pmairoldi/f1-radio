import { drivers } from '#lib/seasons/current.ts';
import { type Driver, type Message } from '#lib/types.ts';
import type { PageLoad } from './$types';

const messageTypes = ['driver', 'team'] as const satisfies Message['type'][];

function parseMessage(value: string): Message | null {
	const type = messageTypes.find((type) => value.startsWith(`${type}:`));
	return type != null ? { type, text: value.slice(type.length + 1) } : null;
}

export const load: PageLoad = ({ url }) => {
	const d = url.searchParams.get('d') as keyof typeof drivers | null;
	const m = url.searchParams.getAll('m');

	const driver = d != null && Object.hasOwn(drivers, d) ? drivers[d] : null;
	const messages = m.map(parseMessage).filter((message) => message != null);

	return {
		driver: d != null && driver != null ? { key: d, value: driver } : null,
		messages: messages.length === 0 ? [{ type: 'driver', text: '' }] : messages
	} satisfies { driver: { key: keyof typeof drivers; value: Driver } | null; messages: Message[] };
};

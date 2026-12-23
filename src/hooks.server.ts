import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { sequence, type Handle, type HandleServerError } from '@sveltejs/kit/hooks';
import { posthogHandle, createPosthogClient } from '#lib/posthog/server.ts';

export const handleError: HandleServerError = async function ({ kind, error, event }) {
	// Errors thrown with `error(...)` are expected, and 404s are noise.
	if (kind === 'app' || (kind === 'framework' && error.status === 404)) {
		return;
	}

	const posthog = createPosthogClient();

	posthog.captureException(error, {
		properties: {
			status: kind === 'unknown' ? 500 : error.status,
			message: kind === 'unknown' ? 'Internal Error' : error.message,
			url: event.url.toString()
		}
	});

	await posthog.shutdown();
};

const paraglideHandle: Handle = ({ event, resolve }) => {
	return paraglideMiddleware(event.request, ({ request: localizedRequest, locale }) => {
		return resolve(
			{ ...event, request: localizedRequest },
			{
				transformPageChunk: ({ html }) => {
					return html.replace('%lang%', locale);
				}
			}
		);
	});
};

export const handle: Handle = sequence(paraglideHandle, posthogHandle);

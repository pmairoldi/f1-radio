import { getPosthog } from '#lib/posthog/client.ts';
import type { HandleClientError } from '@sveltejs/kit/hooks';

export const handleError: HandleClientError = function ({ kind, error, event }) {
	// Errors thrown with `error(...)` are expected, and 404s are noise.
	if (kind === 'app' || (kind === 'framework' && error.status === 404)) {
		return;
	}

	// Reported in the background, so the error page neither waits for PostHog nor fails with it.
	getPosthog()
		.then((posthog) =>
			posthog.captureException(error, {
				status: kind === 'framework' ? error.status : 500,
				message: kind === 'framework' ? error.message : 'Internal Error',
				url: event.url.toString()
			})
		)
		.catch(() => {});
};

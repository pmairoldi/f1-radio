import posthog from 'posthog-js';
import type { HandleClientError } from '@sveltejs/kit/hooks';

export const handleError: HandleClientError = async function ({ kind, error, event }) {
	// Errors thrown with `error(...)` are expected, and 404s are noise.
	if (kind === 'app' || (kind === 'framework' && error.status === 404)) {
		return;
	}

	posthog.captureException(error, {
		status: kind === 'framework' ? error.status : 500,
		message: kind === 'framework' ? error.message : 'Internal Error',
		url: event.url.toString()
	});
};

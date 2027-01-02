import { PUBLIC_POSTHOG_KEY } from '$app/env/public';
import { browser } from '$app/env';
import type { PostHog } from 'posthog-js';

let client: Promise<PostHog> | undefined;

/** PostHog, loaded on first use so its large script does not hold up the page. */
export function getPosthog(): Promise<PostHog> {
	client ??= import('posthog-js').then(({ default: posthog }) => {
		posthog.init(PUBLIC_POSTHOG_KEY, {
			api_host: '/relay-ujOT',
			ui_host: 'https://us.posthog.com',
			person_profiles: 'always',
			persistence: 'localStorage'
		});
		return posthog;
	});
	// Let the next event try again after a failed load, such as a chunk missing after a deploy.
	client.catch(() => (client = undefined));
	return client;
}

/** Starts PostHog once the page has loaded, so it records the page view without delaying it. */
export function initPosthog() {
	if (!browser) {
		return;
	}

	if (document.readyState === 'complete') {
		setTimeout(getPosthog);
	} else {
		addEventListener('load', () => setTimeout(getPosthog), { once: true });
	}
}

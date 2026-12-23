import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({ PUBLIC_POSTHOG_KEY: { public: true, static: true } });

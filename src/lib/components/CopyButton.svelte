<script lang="ts">
	import { getImage } from '#lib/element-to-image.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Button from './Button.svelte';
	import { copyImage } from './copy-image';

	interface Props {
		element: HTMLElement | undefined;
		onCopy: (duration: number, method: 'clipboard' | 'download') => void;
		onError: (error: unknown, duration: number) => void;
	}

	let { element, onCopy, onError }: Props = $props();

	let running = $state<boolean>(false);

	// The finished image for what is on screen, or undefined after an edit until typing pauses.
	let ready: Promise<Blob> | undefined;

	$effect(() => {
		const output = element;
		if (output == null) {
			return;
		}

		let timer: ReturnType<typeof setTimeout> | undefined;

		const render = () => {
			const image = getImage(output);
			ready = image;
			image.catch(() => {
				// Let the next click try again and report its own error.
				if (ready === image) {
					ready = undefined;
				}
			});
		};

		const observer = new MutationObserver(() => {
			ready = undefined;
			clearTimeout(timer);
			timer = setTimeout(render, 300);
		});
		observer.observe(output, {
			attributes: true,
			characterData: true,
			childList: true,
			subtree: true
		});
		render();

		return () => {
			observer.disconnect();
			clearTimeout(timer);
			ready = undefined;
		};
	});

	function download(blob: Blob) {
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = 'f1-radio-meme.png';
		anchor.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	async function execute(): Promise<void> {
		const output = element;
		if (output == null) {
			return;
		}

		const start = performance.now();
		running = true;
		try {
			const method = await copyImage(ready ?? getImage(output), { download });
			onCopy(performance.now() - start, method);
		} catch (error) {
			onError(error, performance.now() - start);
		} finally {
			running = false;
		}
	}
</script>

<Button type="button" onclick={execute} disabled={running}>
	{#if running}
		<svg
			class="h-4 w-4 animate-spin text-white"
			xmlns="http://www.w3.org/2000/svg"
			fill="none"
			viewBox="0 0 24 24"
		>
			<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
			<path
				class="opacity-75"
				fill="currentColor"
				d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
			/>
		</svg>
	{/if}
	{#if running}
		{m['copy_button.copying']()}
	{:else}
		{m['copy_button.copy']()}
	{/if}
</Button>

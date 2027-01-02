<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { quintOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import Button from './Button.svelte';
	import { copyImage } from './copy-image';
	import Spinner from './Spinner.svelte';

	interface Props {
		/** The image to copy, or `undefined` until it can be made inside the click. */
		getImage: (() => Blob | undefined) | undefined;
		onCopy: (duration: number, method: 'clipboard' | 'download') => void;
		onError: (error: unknown, duration: number) => void;
	}

	let { getImage, onCopy, onError }: Props = $props();

	let done = $state<'clipboard' | 'download'>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	// Set while a copy runs, so a second click does not start an overlapping clipboard write.
	let busy = false;

	// The card stops being ready for a moment on every driver change, even when nothing loads, so
	// the spinner waits 150 ms before it shows. It shows at once on the first load.
	let waiting = $derived(getImage == null);
	let slow = $state(true);
	$effect(() => {
		if (!waiting) {
			slow = false;
			return;
		}
		const spinner = setTimeout(() => (slow = true), 150);
		return () => clearTimeout(spinner);
	});

	let loading = $derived(waiting && slow);
	let label = $derived(done ?? (loading ? 'loading' : 'copy'));

	// The content's natural width, which the button animates to when the label changes.
	let width = $state<number>();

	/** Fades in from a slight blur and scale, which reduced motion keeps to the fade. */
	function reveal(
		node: Element,
		{ scale = 1, duration = 200 }: { scale?: number; duration?: number } = {}
	) {
		const from = prefersReducedMotion.current ? 1 : scale;
		const blur = prefersReducedMotion.current ? 0 : 2;
		return {
			duration,
			easing: quintOut,
			css: (t: number, u: number) =>
				`opacity: ${t}; transform: scale(${1 - (1 - from) * u}); filter: blur(${blur * u}px)`
		};
	}

	const LEAVING = { position: 'absolute', top: '0', left: '50%', translate: '-50% 0' };

	/** Fades out over the content replacing it, out of the layout so the width can change. */
	function leave(node: HTMLElement) {
		Object.assign(node.style, LEAVING);
		return reveal(node, { scale: 0.97, duration: 150 });
	}

	/** Reveals the content, back in the layout when it returns before it has finished leaving. */
	function enter(node: HTMLElement) {
		for (const property of Object.keys(LEAVING)) {
			node.style.removeProperty(property);
		}
		return reveal(node, { scale: 0.97 });
	}

	function download(blob: Blob) {
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = 'f1-radio-meme.png';
		anchor.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	async function execute(): Promise<void> {
		if (busy) {
			return;
		}
		const start = performance.now();
		busy = true;
		try {
			const image = getImage?.();
			if (image == null) {
				return;
			}
			const method = await copyImage(image, { download });
			onCopy(performance.now() - start, method);
			done = method;
			clearTimeout(timer);
			timer = setTimeout(() => (done = undefined), 2000);
		} catch (error) {
			onError(error, performance.now() - start);
		} finally {
			busy = false;
		}
	}
</script>

<Button type="button" onclick={execute} disabled={loading}>
	<span
		class="relative flex justify-center overflow-hidden transition-[width] duration-200 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
		style:width={width == null ? undefined : `${width}px`}
		aria-live="polite"
	>
		<span class="flex shrink-0" bind:offsetWidth={width}>
			{#key label}
				<span class="inline-flex items-center gap-1 whitespace-nowrap" in:enter out:leave>
					{#if label === 'loading'}
						<Spinner />
						{m['copy_button.copy']()}
					{:else if label === 'copy'}
						{m['copy_button.copy']()}
					{:else}
						<svg
							class="h-4 w-4"
							xmlns="http://www.w3.org/2000/svg"
							fill="none"
							viewBox="0 0 24 24"
							stroke="currentColor"
							stroke-width="3"
							aria-hidden="true"
							in:reveal|global={{ scale: 0.9 }}
						>
							<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
						</svg>
						{label === 'clipboard' ? m['copy_button.copied']() : m['copy_button.downloaded']()}
					{/if}
				</span>
			{/key}
		</span>
	</span>
</Button>

<script lang="ts" module>
	let drewThisTask = false;

	/**
	 * Draws now unless another card already drew in this task, so a lone card shows at once while
	 * cards that come into range together each take their own task instead of one long one.
	 */
	function schedule(draw: () => void): () => void {
		if (!drewThisTask) {
			drewThisTask = true;
			setTimeout(() => (drewThisTask = false));
			draw();
			return () => {};
		}
		let cancel = () => {};
		const timer = setTimeout(() => (cancel = schedule(draw)));
		return () => {
			clearTimeout(timer);
			cancel();
		};
	}
</script>

<script lang="ts">
	import Spinner from '#lib/components/Spinner.svelte';
	import type { Driver, Message } from '#lib/types.ts';
	import { untrack } from 'svelte';
	import { claimPreload, loadRadioBoxAssets, SCALE, WIDTH, type RadioBoxDesign } from './canvas.ts';

	interface Props {
		design: RadioBoxDesign;
		driver: Driver;
		messages: Message[];
	}

	let { design, driver, messages }: Props = $props();

	let canvas: HTMLCanvasElement;

	let name = $derived(driver.name.display === 'first' ? driver.name.first : driver.name.last);

	// Sized on the server so the page does not move when the drawing arrives. Drawing resizes the
	// canvas itself, so this must not update.
	const initialHeight = untrack(() => Math.ceil(design.radioBoxHeight(messages)));

	// Preloads only help the server-rendered page, so they are picked once, skipping files an
	// earlier card on the page already preloads. Only the page's first card preloads its logo, as
	// later cards usually sit below the screen; a logo small enough to be inlined needs none.
	const fonts = untrack(() => design.FONT_FILES.filter(claimPreload));
	const logo = untrack(() => {
		const url = driver.team.logo;
		return !url.startsWith('data:') && claimPreload('logo') ? url : undefined;
	});

	// A page can hold many cards, so each draws only once it comes near the screen: within 1250px,
	// the distance Chrome loads `loading="lazy"` images at on fast connections.
	let near = $state(typeof IntersectionObserver === 'undefined');

	// The team and logo of the last drawing, so an export can draw again without waiting.
	let drawn = $state<{ url: string; logo: HTMLImageElement | undefined }>();

	/** Whether the canvas shows the current driver's team, so `toBlob` can export it. */
	let ready = $derived(drawn?.url === driver.team.logo);

	$effect(() => {
		if (near) {
			return;
		}
		// Already in range, as the home page's card always is: draw without waiting for the observer.
		const { top, bottom } = canvas.getBoundingClientRect();
		if (bottom > -1250 && top < innerHeight + 1250) {
			near = true;
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					near = true;
				}
			},
			{ rootMargin: '1250px 0px' }
		);
		observer.observe(canvas);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (!near) {
			return;
		}
		const current = {
			design,
			driver,
			messages: messages.map(({ type, text }) => ({ type, text }))
		};
		let cancel = () => {};
		let stale = false;
		loadRadioBoxAssets(current.driver, current.design.FONTS).then((logo) => {
			if (stale) {
				return;
			}
			cancel = schedule(() => {
				current.design.drawRadioBox(canvas, current.driver, current.messages, logo);
				drawn = { url: current.driver.team.logo, logo };
			});
		});
		return () => {
			stale = true;
			cancel();
		};
	});

	/** Whether the canvas shows the current driver's team, so `toBlob` can export it. */
	export function isReady(): boolean {
		return ready;
	}

	/** The card as a PNG, drawn for the current messages, or nothing before it is ready. */
	export function toBlob(): Blob | undefined {
		if (drawn == null || !ready) {
			return undefined;
		}
		// Drawn and encoded in one go, so a clipboard write still runs inside the click.
		design.drawRadioBox(canvas, driver, messages, drawn.logo);
		const bytes = atob(canvas.toDataURL('image/png').split(',')[1]);
		return new Blob([Uint8Array.from(bytes, (byte) => byte.charCodeAt(0))], { type: 'image/png' });
	}
</script>

<svelte:head>
	{#each fonts as file (file)}
		<link rel="preload" href={file} as="font" type="font/woff2" crossorigin="anonymous" />
	{/each}
	{#if logo != null}
		<link rel="preload" href={logo} as="image" />
	{/if}
</svelte:head>

<figure class="relative w-[320px]">
	<canvas
		bind:this={canvas}
		width={WIDTH * SCALE}
		height={initialHeight * SCALE}
		class="block h-auto w-full"
		style:background-color={design.BACKGROUND}
		aria-hidden="true"
	></canvas>
	{#if !ready}
		<div class="absolute inset-0 flex items-center justify-center text-white">
			<Spinner class="h-8 w-8" />
		</div>
	{/if}
	<figcaption class="sr-only">
		<p>{name} Radio, {driver.number}, {driver.team.name}</p>
		<ol>
			{#each messages as message}
				<li>{message.type === 'team' ? driver.team.name : name}: "{message.text}"</li>
			{/each}
		</ol>
		<p>@F1RadioMeme</p>
	</figcaption>
</figure>

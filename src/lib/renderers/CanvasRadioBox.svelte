<script lang="ts">
	import type { Driver, Message } from '#lib/types.ts';
	import { untrack } from 'svelte';
	import { loadRadioBoxAssets, SCALE, WIDTH, type RadioBoxDesign } from './canvas.ts';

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

	// A page can hold many cards, so each draws only once it comes near the screen: within 1250px,
	// the distance Chrome loads `loading="lazy"` images at on fast connections.
	let near = $state(typeof IntersectionObserver === 'undefined');

	$effect(() => {
		if (near) {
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
		let timer: ReturnType<typeof setTimeout> | undefined;
		let stale = false;
		loadRadioBoxAssets(current.driver, current.design.FONTS).then((logo) => {
			// Its own task, so cards that come into range together do not add up to one long task.
			timer = setTimeout(() => {
				if (!stale) {
					current.design.drawRadioBox(canvas, current.driver, current.messages, logo);
				}
			});
		});
		return () => {
			stale = true;
			clearTimeout(timer);
		};
	});

	/** The card as a PNG, drawn for the current messages once its fonts and logo have loaded. */
	export async function toBlob(): Promise<Blob> {
		const logo = await loadRadioBoxAssets(driver, design.FONTS);
		design.drawRadioBox(canvas, driver, messages, logo);
		return new Promise((resolve, reject) => {
			canvas.toBlob((blob) => {
				if (blob == null) {
					reject(new Error("Couldn't encode the radio card"));
				} else {
					resolve(blob);
				}
			}, 'image/png');
		});
	}
</script>

<figure class="w-[320px]">
	<canvas
		bind:this={canvas}
		width={WIDTH * SCALE}
		height={initialHeight * SCALE}
		class="block h-auto w-full"
		style:background-color={design.BACKGROUND}
		aria-hidden="true"
	></canvas>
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

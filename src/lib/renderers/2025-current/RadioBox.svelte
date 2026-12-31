<script lang="ts">
	import type { Driver, Message } from '#lib/types.ts';
	import { untrack } from 'svelte';
	import {
		drawRadioBox,
		loadRadioBoxAssets,
		radioBoxHeight,
		SCALE,
		WIDTH
	} from './draw-radio-box.ts';

	interface Props {
		driver: Driver;
		messages: Message[];
	}

	let { driver, messages }: Props = $props();

	let canvas: HTMLCanvasElement;

	let name = $derived(driver.name.display === 'first' ? driver.name.first : driver.name.last);

	// Sized on the server so the page does not move when the drawing arrives. Drawing resizes the
	// canvas itself, so this must not update.
	const initialHeight = untrack(() => Math.ceil(radioBoxHeight(messages)));

	$effect(() => {
		const current = { driver, messages: messages.map(({ type, text }) => ({ type, text })) };
		let stale = false;
		loadRadioBoxAssets(current.driver).then((logo) => {
			if (!stale) {
				drawRadioBox(canvas, current.driver, current.messages, logo);
			}
		});
		return () => {
			stale = true;
		};
	});

	/** The card as a PNG, drawn for the current messages once its fonts and logo have loaded. */
	export async function toBlob(): Promise<Blob> {
		const logo = await loadRadioBoxAssets(driver);
		drawRadioBox(canvas, driver, messages, logo);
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
		class="block h-auto w-full bg-gray-900"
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

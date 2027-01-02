<script lang="ts">
	import type { Driver, Message } from '#lib/types.ts';
	import CanvasRadioBox from '../CanvasRadioBox.svelte';
	import * as design from './draw-radio-box.ts';

	interface Props {
		driver: Driver;
		messages: Message[];
	}

	let { driver, messages }: Props = $props();

	let box: CanvasRadioBox;

	/** Whether the canvas shows the current driver's team, so `toBlob` can export it. */
	export function isReady(): boolean {
		return box?.isReady() ?? false;
	}

	/** The card as a PNG, drawn for the current messages, or nothing before it is ready. */
	export function toBlob(): Blob | undefined {
		return box.toBlob();
	}
</script>

<CanvasRadioBox bind:this={box} {design} {driver} {messages} />

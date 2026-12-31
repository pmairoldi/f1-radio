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

	/** The card as a PNG, drawn for the current messages once its fonts and logo have loaded. */
	export function toBlob(): Promise<Blob> {
		return box.toBlob();
	}
</script>

<CanvasRadioBox bind:this={box} {design} {driver} {messages} />

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		children: Snippet;
	}

	let { children, onclick, disabled, ...props }: Props = $props();

	function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
		if (disabled) {
			return;
		}

		if (onclick != null) {
			onclick(event);
		}
	}
</script>

<button
	class="flex items-center justify-center gap-1 rounded-xl bg-red-700 p-2 text-white outline-2 outline-offset-2 outline-red-700 transition-[scale] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:outline-solid active:scale-[0.97] aria-disabled:opacity-70 aria-disabled:active:scale-100 motion-reduce:active:scale-100"
	onclick={handleClick}
	aria-disabled={disabled ? 'true' : undefined}
	{...props}
>
	{@render children()}
</button>

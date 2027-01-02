import { getPosthog } from '#lib/posthog/client.ts';

function captureClipboardRejected(error: unknown) {
	const errorDetails =
		error instanceof Error
			? {
					error_name: error.name,
					error_message: error.message,
					...(error.stack == null ? {} : { error_stack: error.stack })
				}
			: { error_message: String(error) };

	getPosthog()
		.then((posthog) => posthog.capture('copy_button.clipboard_rejected', errorDetails))
		.catch(() => {
			// Analytics must not break copying.
		});
}

interface CopyImageOptions {
	download: (blob: Blob) => void;
}

/** Writes the image to the clipboard, or downloads it where the clipboard refuses. */
export async function copyImage(
	image: Blob,
	{ download }: CopyImageOptions
): Promise<'clipboard' | 'download'> {
	if (navigator.clipboard?.write != null && typeof ClipboardItem !== 'undefined') {
		try {
			// Called before any await, so Safari still counts the write as part of the click.
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
			return 'clipboard';
		} catch (error) {
			captureClipboardRejected(error);
		}
	}

	download(image);
	return 'download';
}

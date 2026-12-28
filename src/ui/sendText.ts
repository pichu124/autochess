import { Capacitor } from '@capacitor/core';

export type SendResult = 'sent' | 'copied' | 'failed';

const isTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Opens the list of apps to send to; copies the text where there is none. */
export async function sendText(text: string): Promise<SendResult> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text });
      return 'sent';
    }
    if (isTouch() && typeof navigator.share === 'function') {
      await navigator.share({ text });
      return 'sent';
    }
  } catch (error) {
    // Closing the list without choosing an app is no failure.
    if (error instanceof Error && (error.name === 'AbortError' || /cancel/i.test(error.message))) return 'sent';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

import { Capacitor } from '@capacitor/core';

/** Named after what it is, so other apps know how to open it. */
const fileName = ({ type }: Blob): string => `co-tu-dong.${type.startsWith('video/') ? (type.includes('mp4') ? 'mp4' : 'webm') : 'png'}`;

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(';base64,')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const asFile = (blob: Blob): File => new File([blob], fileName(blob), { type: blob.type.split(';')[0] });

/** Whether this device can hand a picture or a video to another app. */
export function canSend(blob: Blob): boolean {
  return Capacitor.isNativePlatform() || (typeof navigator.canShare === 'function' && navigator.canShare({ files: [asFile(blob)] }));
}

/** Opens the list of apps to send to. False when it could not be opened. */
export async function sendPicture(blob: Blob, text: string): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      const [{ Share }, { Directory, Filesystem }] = await Promise.all([import('@capacitor/share'), import('@capacitor/filesystem')]);
      const { uri } = await Filesystem.writeFile({ path: fileName(blob), data: await toBase64(blob), directory: Directory.Cache });
      await Share.share({ text, files: [uri] });
    } else {
      await navigator.share({ files: [asFile(blob)], text });
    }
    return true;
  } catch (error) {
    // Closing the list without choosing an app is no failure.
    return error instanceof Error && (error.name === 'AbortError' || /cancel/i.test(error.message));
  }
}

export function savePicture(url: string, blob: Blob): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName(blob);
  link.click();
}

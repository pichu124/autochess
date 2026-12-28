import { Capacitor } from '@capacitor/core';

const FILE_NAME = 'co-tu-dong.png';

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const asFile = (blob: Blob): File => new File([blob], FILE_NAME, { type: blob.type });

/** Whether this device can hand a picture to another app. */
export function canSend(blob: Blob): boolean {
  return Capacitor.isNativePlatform() || (typeof navigator.canShare === 'function' && navigator.canShare({ files: [asFile(blob)] }));
}

/** Opens the list of apps to send to. False when it could not be opened. */
export async function sendPicture(blob: Blob, text: string): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      const [{ Share }, { Directory, Filesystem }] = await Promise.all([import('@capacitor/share'), import('@capacitor/filesystem')]);
      const { uri } = await Filesystem.writeFile({ path: FILE_NAME, data: await toBase64(blob), directory: Directory.Cache });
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

export function savePicture(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = FILE_NAME;
  link.click();
}

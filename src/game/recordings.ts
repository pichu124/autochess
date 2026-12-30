const files = import.meta.glob<string>('./audio/*.mp3', { query: '?url', import: 'default', eager: true });

/** The recorded takes, by `<sound>.<take>`. Sounds without one are made from their recipe in `sounds.json`. */
export const RECORDINGS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.mp3'.length), url]),
);

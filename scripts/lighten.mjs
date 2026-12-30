/** Takes the films that are fetched later out of the build, before it goes into the Android app. */
import { readFileSync, rmSync } from 'node:fs';

const { files } = JSON.parse(readFileSync('dist/update.json', 'utf8'));
const late = files.filter((file) => file.late);
for (const { name } of late) rmSync(`dist/${name}`);
console.log(`${late.length} films left on the site`);

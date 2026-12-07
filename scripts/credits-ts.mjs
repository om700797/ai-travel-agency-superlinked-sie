// Prints the TypeScript source for src/data/imageCredits.ts from the fetched
// manifest (public/stock-v3/credits.json). Writes nothing itself.
import { readFile } from "node:fs/promises";

const data = JSON.parse(await readFile("public/stock-v3/credits.json", "utf8"));
const rows = data
  .filter((d) => !d.error)
  .sort((a, b) => a.name.localeCompare(b.name))
  .map(
    (d) => `  {
    file: "/stock-v3/${d.name}.jpg",
    subject: ${JSON.stringify(d.subject)},
    artist: ${JSON.stringify(d.artist)},
    license: ${JSON.stringify(d.license)},
    licenseUrl: ${JSON.stringify(d.licenseUrl)},
    source: ${JSON.stringify(d.source)},
  },`,
  );

console.log(`export type ImageCredit = {
  file: string;
  subject: string;
  artist: string;
  license: string;
  licenseUrl: string;
  source: string;
};

export const IMAGE_CREDITS: ImageCredit[] = [
${rows.join("\n")}
];
`);
console.log(`// ${rows.length} photos`);

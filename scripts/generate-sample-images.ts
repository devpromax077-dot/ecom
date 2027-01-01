/**
 * Generates the placeholder images for the sample catalogue into public/samples/.
 *
 * Each image is drawn here as SVG from simple shapes (no photos, no third-party artwork),
 * rasterised to WebP, and listed in public/samples/SOURCES.md. Run with:
 *   npm run images:samples
 * The output is committed. Re-run only when the sample products or bundles change.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { SAMPLE_BUNDLES, SAMPLE_PRODUCTS, sampleImagePath } from "../src/server/seed/data";

/** Product photos across the shop are 4:5 portraits. */
const WIDTH = 1000;
const HEIGHT = 1250;
const OUT_DIR = path.join(process.cwd(), "public", "samples");

const INK = "#1C1A19";
const SANS = "Arial, Helvetica, sans-serif";

/** Tint of the liquid or label band. One per product, repeating. */
const TINTS = ["#E6A9B0", "#EBC9A4", "#BFCB9F", "#DE9AA2", "#D5BACB", "#EED6A6"];

type Kind = "pump" | "bottle" | "dropper" | "jar" | "tube" | "tall";

/** Shape kind follows the sample product's first collection, so the packaging matches the range. */
const KIND_BY_COLLECTION: Record<string, Kind> = {
  "face-wash": "pump",
  toner: "bottle",
  serums: "dropper",
  creams: "jar",
  "sun-care": "tube",
  "hair-care": "tall",
};

/** Half-width of each container in local units, for its floor shadow. */
const HALF_WIDTH: Record<Kind, number> = {
  pump: 100,
  bottle: 92,
  dropper: 92,
  jar: 170,
  tube: 112,
  tall: 112,
};

/** Shared gradients: metal, soft plastic, and the light that rounds a flat shape into a cylinder. */
const DEFS = `<defs>
  <radialGradient id="wall" cx="0.5" cy="0.45" r="0.75">
    <stop offset="0" stop-color="#FDF6F3"/><stop offset="1" stop-color="#F1DAD2"/>
  </radialGradient>
  <linearGradient id="plinth" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#E3C0B5"/><stop offset="0.3" stop-color="#F6E3DC"/><stop offset="1" stop-color="#DDB6AA"/>
  </linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8A5A1C"/><stop offset="0.2" stop-color="#F3D38B"/>
    <stop offset="0.38" stop-color="#C98F35"/><stop offset="0.62" stop-color="#A86E20"/>
    <stop offset="0.82" stop-color="#F0C878"/><stop offset="1" stop-color="#7C4F17"/>
  </linearGradient>
  <linearGradient id="white" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#D3D3D3"/><stop offset="0.22" stop-color="#FFFFFF"/>
    <stop offset="0.7" stop-color="#F8F8F8"/><stop offset="1" stop-color="#C9C9C9"/>
  </linearGradient>
  <linearGradient id="round" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#000" stop-opacity="0.26"/><stop offset="0.1" stop-color="#000" stop-opacity="0.04"/>
    <stop offset="0.17" stop-color="#FFF" stop-opacity="0.65"/><stop offset="0.27" stop-color="#FFF" stop-opacity="0.08"/>
    <stop offset="0.72" stop-color="#FFF" stop-opacity="0"/><stop offset="0.88" stop-color="#000" stop-opacity="0.07"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.28"/>
  </linearGradient>
  <filter id="blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="13"/></filter>
  <filter id="contact" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>`;

/** Splits a product name into at most three short label lines. */
function labelLines(name: string): string[] {
  const words = name.toUpperCase().split(" ");
  return words.length <= 3 ? words : [words.slice(0, -2).join(" "), ...words.slice(-2)];
}

/** The shop's own wordmark, taken from the logo file, centred on x = 0 with its base at y. */
let wordmarkArt = "";
async function loadWordmark() {
  const logo = await readFile(path.join(process.cwd(), "public", "brand", "logo.svg"), "utf8");
  // The logo's groups are, in order: emblem, name, "By Sam", tagline.
  const groups = logo.match(/<g>[\s\S]*?<\/g>/g) ?? [];
  if (groups.length !== 4) throw new Error("Unexpected logo structure");
  wordmarkArt = groups[1]!;
}
function wordmark(y: number, width: number): string {
  const scale = width / 427;
  return `<g transform="translate(${-526.5 * scale} ${y - 517 * scale}) scale(${scale})">${wordmarkArt}</g>`;
}

/** Brand, rule and product name, centred on x = 0 with the brand's baseline at y. */
function label(name: string, y: number, width: number): string {
  const lines = labelLines(name);
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.min(19, (width / longest) * 1.25);
  const text = lines
    .map(
      (line, i) =>
        `<text x="0" y="${y + 58 + i * 25}" text-anchor="middle" font-family="${SANS}" font-size="${size}" letter-spacing="1" fill="${INK}">${line}</text>`,
    )
    .join("");
  return (
    wordmark(y, width * 0.92) +
    `<rect x="-22" y="${y + 18}" width="44" height="2" fill="${INK}" fill-opacity="0.6"/>` +
    text
  );
}

/** A filled shape with the cylinder light laid over it. */
function solid(d: string, fill: string, opacity = 1): string {
  return `<path d="${d}" fill="${fill}" fill-opacity="${opacity}"/><path d="${d}" fill="url(#round)"/>`;
}

function box(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x + r},${y} h${w - 2 * r} q${r},0 ${r},${r} v${h - 2 * r} q0,${r} -${r},${r} h-${w - 2 * r} q-${r},0 -${r},-${r} v-${h - 2 * r} q0,-${r} ${r},-${r} Z`;
}

function rect(x: number, y: number, w: number, h: number, r: number, fill: string): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
}

/** The pump head and gold collar, sitting on a bottle whose shoulder is at y. */
function pumpTop(y: number): string {
  return (
    rect(-13, y - 150, 26, 80, 4, "url(#white)") +
    `<path d="M-40,${y - 172} q0,-14 14,-14 h52 q14,0 14,14 v26 h-80 Z" fill="url(#white)"/>` +
    `<path d="M-34,${y - 184} h-66 q-26,2 -34,20 l12,4 q8,-8 24,-8 h64 Z" fill="#DCD6D3"/>` +
    rect(-46, y - 84, 92, 82, 6, "url(#gold)")
  );
}

/**
 * Draws one container with its base at (0, 0) in local coordinates, centred on x = 0.
 * Heights run upwards (negative y).
 */
function container(kind: Kind, tint: string, name: string): string {
  switch (kind) {
    case "pump":
      return pumpTop(-420) + solid(box(-100, -420, 200, 420, 26), tint) + label(name, -270, 170);
    case "tall":
      return (
        pumpTop(-480) +
        solid(box(-112, -480, 224, 480, 30), "#FAFAFA") +
        rect(-112, -86, 224, 16, 0, tint) +
        label(name, -310, 190)
      );
    case "bottle":
      return (
        rect(-42, -590, 84, 104, 8, "url(#gold)") +
        solid(
          "M-32,-490 h64 v20 q60,10 60,70 v374 q0,26 -26,26 h-132 q-26,0 -26,-26 v-374 q0,-60 60,-70 Z",
          tint,
        ) +
        label(name, -270, 158)
      );
    case "dropper":
      return (
        rect(-24, -590, 48, 118, 22, "url(#white)") +
        rect(-42, -486, 84, 80, 6, "url(#gold)") +
        solid(
          "M-32,-408 h64 v14 q60,8 60,58 v310 q0,26 -26,26 h-132 q-26,0 -26,-26 v-310 q0,-50 60,-58 Z",
          tint,
        ) +
        rect(-78, -300, 156, 210, 4, "#FFFFFF") +
        label(name, -240, 142)
      );
    case "jar":
      return (
        rect(-172, -270, 344, 92, 12, "url(#gold)") +
        solid(box(-166, -180, 332, 180, 36), "#FBFBFB") +
        `<g transform="translate(0 -22) scale(0.95)">${label(name, -110, 180)}</g>`
      );
    case "tube":
      return (
        solid("M-122,-560 h244 l-22,470 h-200 Z", "#FCFCFC") +
        rect(-124, -584, 248, 28, 3, "#E6E6E6") +
        `<path d="M-115,-410 h230 l-3,64 h-224 Z" fill="${tint}"/>` +
        rect(-84, -92, 168, 92, 12, "url(#white)") +
        label(name, -280, 160)
      );
  }
}

/** One container standing at (x, y), with a contact shadow and a longer one falling to the right. */
function placed(kind: Kind, tint: string, name: string, x: number, y: number, scale: number) {
  const half = HALF_WIDTH[kind] * scale;
  return {
    shadow:
      `<ellipse cx="${x + half * 0.9}" cy="${y - 2}" rx="${half * 1.7}" ry="13" fill="#000" fill-opacity="0.17" filter="url(#blur)"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${half * 0.98}" ry="7" fill="#000" fill-opacity="0.4" filter="url(#contact)"/>`,
    body: `<g transform="translate(${x} ${y}) scale(${scale})">${container(kind, tint, name)}</g>`,
  };
}

function frame(items: ReturnType<typeof placed>[], base: number, plinth: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  ${DEFS}
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#wall)"/>
  <path d="M${500 - plinth},${base} v${HEIGHT - base} h${plinth * 2} v-${HEIGHT - base} Z" fill="url(#plinth)"/>
  <ellipse cx="500" cy="${base}" rx="${plinth}" ry="${plinth * 0.13}" fill="#FBEFEA"/>
  <clipPath id="top"><ellipse cx="500" cy="${base}" rx="${plinth}" ry="${plinth * 0.13}"/></clipPath>
  <g clip-path="url(#top)">${items.map((item) => item.shadow).join("")}</g>
  ${items.map((item) => item.body).join("")}
</svg>`;
}

function tintFor(index: number): string {
  return TINTS[index % TINTS.length]!;
}

function productSvg(index: number, kind: Kind, name: string): string {
  return frame(
    [placed(kind, tintFor(index), name, 500, 1065, kind === "jar" ? 1.5 : 1.35)],
    1060,
    370,
  );
}

/** A bundle shows its real component products side by side. */
function bundleSvg(components: ReadonlyArray<{ slug: string }>): string {
  const step = 780 / components.length;
  const items = components.map((component, i) => {
    const index = SAMPLE_PRODUCTS.findIndex((product) => product.slug === component.slug);
    const product = SAMPLE_PRODUCTS[index]!;
    const kind = kindFor(product.collections);
    const x = 500 + (i - (components.length - 1) / 2) * step * 1.08;
    return placed(kind, tintFor(index), product.name, x, 1065, kind === "jar" ? 0.8 : 1.1);
  });
  return frame(items, 1060, 465);
}

function kindFor(collections: ReadonlyArray<string>): Kind {
  for (const slug of collections) {
    const kind = KIND_BY_COLLECTION[slug];
    if (kind) return kind;
  }
  return "bottle";
}

async function writeImage(slug: string, svg: string): Promise<string> {
  const file = `${slug}.webp`;
  const bytes = await sharp(Buffer.from(svg)).webp({ quality: 92, effort: 5 }).toBuffer();
  await writeFile(path.join(OUT_DIR, file), bytes);
  return file;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await loadWordmark();

  const lines: string[] = [];
  let count = 0;

  for (const [index, product] of SAMPLE_PRODUCTS.entries()) {
    const kind = kindFor(product.collections);
    const file = await writeImage(product.slug, productSvg(index, kind, product.name));
    lines.push(
      `- \`${file}\`: ${product.name}. Generated placeholder (${kind} packaging, shapes only).`,
    );
    count += 1;
  }

  for (const bundle of SAMPLE_BUNDLES) {
    const file = await writeImage(bundle.slug, bundleSvg(bundle.components));
    lines.push(
      `- \`${file}\`: ${bundle.name}. Generated placeholder (its component products, shapes only).`,
    );
    count += 1;
  }

  const sources = [
    "# Sample images",
    "",
    "Every image in this folder is a placeholder generated by `scripts/generate-sample-images.ts`.",
    "They are drawn from simple shapes with the shop's own wordmark. No photographs or third-party artwork.",
    "Replace them with approved product photography before launch.",
    "",
    "Served at `/samples/<file>`, referenced by `sampleImagePath()` in `src/server/seed/data.ts`.",
    "",
    ...lines,
    "",
  ].join("\n");
  await writeFile(path.join(OUT_DIR, "SOURCES.md"), sources);

  console.log(`Wrote ${count} placeholder images to ${path.relative(process.cwd(), OUT_DIR)}`);
  console.log(`Example path: ${sampleImagePath(SAMPLE_PRODUCTS[0]!.slug)}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

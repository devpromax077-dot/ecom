/**
 * Generates the placeholder images for the sample catalogue into public/samples/.
 *
 * Each image is drawn here as SVG from simple shapes (no photos, no third-party artwork),
 * rasterised to WebP, and listed in public/samples/SOURCES.md. Run with:
 *   npm run images:samples
 * The output is committed. Re-run only when the sample products or bundles change.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { SAMPLE_BUNDLES, SAMPLE_PRODUCTS, sampleImagePath } from "../src/server/seed/data";

const WIDTH = 800;
const HEIGHT = 1000;
const OUT_DIR = path.join(process.cwd(), "public", "samples");

const BACKGROUNDS = ["#F7E1E8", "#FBEFF3", "#F3DCE5", "#F9EDF1"];
const BODIES = ["#7A1E48", "#A33C6A", "#5B1737", "#C2578A", "#24131D", "#8E2F57"];
const CAPS = ["#F2B441", "#24131D", "#C2578A", "#5B1737"];
const INK = "#24131D";
const MUTED = "#6A5662";

type Kind = "pump" | "bottle" | "dropper" | "jar" | "tube" | "tall";

type Style = { body: string; cap: string };

/** Shape kind follows the sample product's first collection, so the packaging matches the range. */
const KIND_BY_COLLECTION: Record<string, Kind> = {
  "face-wash": "pump",
  toner: "bottle",
  serums: "dropper",
  creams: "jar",
  "sun-care": "tube",
  "hair-care": "tall",
};

/**
 * Draws one container with its base at (0, 0) in local coordinates, centred on x = 0.
 * Heights run upwards (negative y). `scale` is applied by the caller.
 */
function container(kind: Kind, style: Style): string {
  const label = (x: number, y: number, w: number, h: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#FFFFFF" fill-opacity="0.92"/>` +
    `<rect x="${x + w * 0.18}" y="${y + h * 0.3}" width="${w * 0.64}" height="10" rx="5" fill="${INK}" fill-opacity="0.45"/>` +
    `<rect x="${x + w * 0.28}" y="${y + h * 0.5}" width="${w * 0.44}" height="8" rx="4" fill="${INK}" fill-opacity="0.25"/>`;
  const body = (x: number, y: number, w: number, h: number, r: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${style.body}"/>`;
  const cap = (x: number, y: number, w: number, h: number, r: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${style.cap}"/>`;

  switch (kind) {
    case "bottle":
      return (
        body(-100, -560, 200, 560, 40) +
        body(-40, -640, 80, 84, 10) +
        cap(-52, -700, 104, 62, 12) +
        label(-74, -400, 148, 190)
      );
    case "pump":
      return (
        body(-110, -420, 220, 420, 52) +
        body(-22, -500, 44, 84, 6) +
        cap(-48, -520, 96, 22, 6) +
        cap(-70, -566, 120, 46, 14) +
        cap(40, -556, 70, 18, 6) +
        label(-84, -300, 168, 200)
      );
    case "dropper":
      return (
        body(-100, -500, 200, 500, 60) +
        cap(-50, -560, 100, 66, 14) +
        body(-22, -660, 44, 104, 8) +
        cap(-34, -760, 68, 104, 34) +
        label(-76, -360, 152, 180)
      );
    case "jar":
      return (
        cap(-190, -250, 380, 90, 24) + body(-180, -160, 360, 160, 56) + label(-130, -110, 260, 110)
      );
    case "tube":
      return (
        `<path d="M-100,-600 L100,-600 L100,-44 Q100,0 56,0 L-56,0 Q-100,0 -100,-44 Z" fill="${style.body}"/>` +
        cap(-100, -640, 200, 46, 10) +
        label(-70, -420, 140, 200)
      );
    case "tall":
      return (
        body(-90, -640, 180, 640, 40) + cap(-48, -700, 96, 64, 14) + label(-70, -420, 140, 200)
      );
  }
}

/** A single container centred on the canvas, with a soft floor shadow. */
function single(kind: Kind, style: Style): string {
  const scale = 0.9;
  const baseY = 880;
  return (
    `<ellipse cx="400" cy="${baseY + 14}" rx="${170 * scale}" ry="22" fill="${INK}" fill-opacity="0.14"/>` +
    `<g transform="translate(400 ${baseY}) scale(${scale})">${container(kind, style)}</g>`
  );
}

/** The bundle: three different containers from the starter range, side by side. */
function trio(styles: Style[]): string {
  const kinds: Kind[] = ["bottle", "jar", "pump"];
  const placements = [
    { x: 205, y: 760, s: 0.62 },
    { x: 400, y: 800, s: 0.5 },
    { x: 595, y: 760, s: 0.62 },
  ];
  const floor = placements
    .map(
      (p) =>
        `<ellipse cx="${p.x}" cy="${p.y + 12}" rx="${150 * p.s}" ry="18" fill="${INK}" fill-opacity="0.14"/>`,
    )
    .join("");
  const items = placements
    .map(
      (p, i) =>
        `<g transform="translate(${p.x} ${p.y}) scale(${p.s})">${container(kinds[i]!, styles[i]!)}</g>`,
    )
    .join("");
  return floor + items;
}

function frame(index: number, content: string, caption: string): string {
  const background = BACKGROUNDS[index % BACKGROUNDS.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${background}"/>
  <circle cx="650" cy="180" r="170" fill="#FFFFFF" fill-opacity="0.35"/>
  ${content}
  <rect x="40" y="40" width="${caption.length * 17 + 36}" height="44" rx="22" fill="#FFFFFF" fill-opacity="0.85"/>
  <text x="58" y="70" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" letter-spacing="2" fill="${MUTED}">${caption}</text>
</svg>`;
}

function styleFor(index: number): Style {
  return {
    body: BODIES[index % BODIES.length]!,
    cap: CAPS[index % CAPS.length]!,
  };
}

function productSvg(index: number, kind: Kind): string {
  return frame(index, single(kind, styleFor(index)), "SAMPLE IMAGE");
}

function bundleSvg(index: number): string {
  const styles = [0, 1, 2].map((offset) => styleFor(index + offset));
  return frame(index, trio(styles), "SAMPLE BUNDLE");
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
  const bytes = await sharp(Buffer.from(svg)).webp({ quality: 84, effort: 5 }).toBuffer();
  await writeFile(path.join(OUT_DIR, file), bytes);
  return file;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const lines: string[] = [];
  let count = 0;

  for (const [index, product] of SAMPLE_PRODUCTS.entries()) {
    const kind = kindFor(product.collections);
    const file = await writeImage(product.slug, productSvg(index, kind));
    lines.push(
      `- \`${file}\`: ${product.name}. Generated placeholder (${kind} packaging, shapes only).`,
    );
    count += 1;
  }

  for (const [index, bundle] of SAMPLE_BUNDLES.entries()) {
    const file = await writeImage(bundle.slug, bundleSvg(index));
    lines.push(
      `- \`${file}\`: ${bundle.name}. Generated placeholder (three containers, shapes only).`,
    );
    count += 1;
  }

  const sources = [
    "# Sample images",
    "",
    "Every image in this folder is a placeholder generated by `scripts/generate-sample-images.ts`.",
    "They are drawn from simple shapes and contain no photographs, logos, or third-party artwork.",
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

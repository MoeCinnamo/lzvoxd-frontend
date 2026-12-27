import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ZIP_PATH = path.join(ROOT_DIR, "fontawesome-7.3.1-chihiro.zip");
const ASSETS_DIR = path.join(ROOT_DIR, "internal", "assets");
const MANIFEST_PATH = path.join(ROOT_DIR, "internal", "icon", "icon_manifest.ts");

const ICON_ATLAS_MAX_SIZE = 512;
const ICON_CELL_SIZE = 64;
const ICON_INNER_SIZE = 52;
const ICON_PADDING = Math.floor((ICON_CELL_SIZE - ICON_INNER_SIZE) / 2);

/**
 * Icon packs split by style. Each pack compiles into a separate transparent
 * WebP atlas that must remain within 512x512 px.
 */
const ICON_PACKS = {
  solid: [
    "user",
    "lock",
    "shield-halved",
    "right-to-bracket",
    "circle-exclamation",
    "circle-check",
    "spinner",
    "globe",
    "moon",
    "sun",
    "wave-square",
    "microphone",
    "robot",
    "users",
    "gear",
    "right-from-bracket",
    "plus",
    "trash",
    "rotate",
    "arrow-left",
    "sidebar",
  ],
  regular: [
    "user",
    "eye",
    "eye-slash",
    "circle-check",
    "circle-xmark",
    "envelope",
  ],
};

/**
 * Detects an available Python 3 executable to read entries from the zip archive
 * without extracting all 66k files to disk.
 */
function icons_findPython() {
  for (const bin of ["python3", "python"]) {
    try {
      execFileSync(bin, ["--version"], { stdio: "ignore" });
      return bin;
    } catch {
      // Try next candidate
    }
  }
  throw new Error("[ERROR] Neither python3 nor python was found to read the zip archive");
}

/**
 * Reads selected SVG files from the local FontAwesome zip archive.
 */
function icons_readSvgsFromZip(pythonBin, pack, names) {
  const entryPaths = names.map((name) => `svgs/${pack}/${name}.svg`);
  const script = [
    "import json, sys, zipfile",
    "zip_path = sys.argv[1]",
    "entries = json.loads(sys.argv[2])",
    "out = {}",
    "with zipfile.ZipFile(zip_path, 'r') as z:",
    "    for entry in entries:",
    "        out[entry] = z.read(entry).decode('utf-8')",
    "sys.stdout.write(json.dumps(out))",
  ].join("\n");

  const stdout = execFileSync(pythonBin, ["-c", script, ZIP_PATH, JSON.stringify(entryPaths)], {
    encoding: "utf-8",
    maxBuffer: 16 * 1024 * 1024,
  });
  return JSON.parse(stdout);
}

/**
 * Rewrites SVG fill colors to solid white so the WebP atlas works cleanly as a
 * CSS alpha mask tinted via currentColor.
 */
function icons_normalizeSvg(rawSvg) {
  let svg = rawSvg.trim();
  if (!/fill=/i.test(svg)) {
    svg = svg.replace(/<svg\b/, '<svg fill="#ffffff"');
  } else {
    svg = svg.replace(/fill="currentColor"/gi, 'fill="#ffffff"');
  }
  svg = svg.replace(/<path\b(?![^>]*fill=)/gi, '<path fill="#ffffff"');
  return svg;
}

/**
 * Builds one transparent WebP sprite atlas for a single icon pack.
 */
async function icons_buildPack(pythonBin, pack, names) {
  const svgs = icons_readSvgsFromZip(pythonBin, pack, names);
  const cols = Math.min(names.length, Math.floor(ICON_ATLAS_MAX_SIZE / ICON_CELL_SIZE));
  const rows = Math.ceil(names.length / cols);
  const width = cols * ICON_CELL_SIZE;
  const height = rows * ICON_CELL_SIZE;

  if (width > ICON_ATLAS_MAX_SIZE || height > ICON_ATLAS_MAX_SIZE) {
    throw new Error(
      `[ERROR] Icon pack "${pack}" atlas (${width}x${height}) exceeds ${ICON_ATLAS_MAX_SIZE}x${ICON_ATLAS_MAX_SIZE}px`,
    );
  }

  const composites = await Promise.all(
    names.map(async (name, index) => {
      const entry = `svgs/${pack}/${name}.svg`;
      const rawSvg = svgs[entry];
      if (!rawSvg) {
        throw new Error(`[ERROR] Missing SVG entry in zip: ${entry}`);
      }
      const normalized = icons_normalizeSvg(rawSvg);
      const buffer = await sharp(Buffer.from(normalized, "utf-8"))
        .resize(ICON_INNER_SIZE, ICON_INNER_SIZE, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();

      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = col * ICON_CELL_SIZE;
      const y = row * ICON_CELL_SIZE;

      return {
        name,
        rect: { x, y, w: ICON_CELL_SIZE, h: ICON_CELL_SIZE },
        composite: { input: buffer, left: x + ICON_PADDING, top: y + ICON_PADDING },
      };
    }),
  );

  const outputPath = path.join(ASSETS_DIR, `icons-${pack}.webp`);
  await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites.map((item) => item.composite))
    .webp({ lossless: true, alphaQuality: 100 })
    .toFile(outputPath);

  const icons = {};
  for (const item of composites) {
    icons[item.name] = item.rect;
  }

  const stat = fs.statSync(outputPath);
  console.info(
    `[INFO] Generated internal/assets/icons-${pack}.webp (${width}x${height}px, ${names.length} icons, ${stat.size} bytes)`,
  );

  return { width, height, icons };
}

async function icons_main() {
  if (!fs.existsSync(ZIP_PATH)) {
    throw new Error(`[ERROR] FontAwesome archive not found at ${ZIP_PATH}`);
  }

  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });

  const pythonBin = icons_findPython();
  const packEntries = Object.entries(ICON_PACKS);
  const results = await Promise.all(
    packEntries.map(async ([pack, names]) => [pack, await icons_buildPack(pythonBin, pack, names)]),
  );

  const manifest = Object.fromEntries(results);
  const solidKeys = ICON_PACKS.solid.map((n) => `"${n}"`).join(" | ");
  const regularKeys = ICON_PACKS.regular.map((n) => `"${n}"`).join(" | ");

  const content = `// Auto-generated by scripts/build-icons.mjs. Do not edit manually.

export interface IconGlyphRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface IconAtlasMeta {
  readonly width: number;
  readonly height: number;
  readonly icons: Record<string, IconGlyphRect>;
}

export type IconPack = "solid" | "regular";
export type IconSolidName = ${solidKeys};
export type IconRegularName = ${regularKeys};

export const ICON_ATLAS_MAX_SIZE = ${ICON_ATLAS_MAX_SIZE};

export const ICON_MANIFEST: Record<IconPack, IconAtlasMeta> = ${JSON.stringify(manifest, null, 2)};
`;

  fs.writeFileSync(MANIFEST_PATH, content, "utf-8");
  console.info("[INFO] Wrote internal/icon/icon_manifest.ts");
}

icons_main().catch((err) => {
  console.error(err instanceof Error ? err.message : `[ERROR] ${String(err)}`);
  process.exit(1);
});

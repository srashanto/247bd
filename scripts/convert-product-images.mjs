// Convert SVG-wrapped product images to real JPG files at build/dev time.
//
// Some product photos in public/products/ are .svg files that only wrap an
// embedded base64 JPEG. Google product rich results expect raster images
// (JPG/PNG/WebP), so catalog/schema point at .jpg URLs and this script
// extracts the embedded JPEG next to each .svg before Next.js builds.
// The .svg files are kept so existing database rows that still reference
// them keep displaying.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "public", "products");
if (!existsSync(dir)) {
  console.log("[convert-product-images] no public/products dir, skipping");
  process.exit(0);
}

let converted = 0;
let skipped = 0;
for (const name of readdirSync(dir)) {
  if (!name.toLowerCase().endsWith(".svg")) continue;
  const text = readFileSync(join(dir, name), "utf8");
  const m = text.match(/data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)/);
  if (!m) {
    skipped++;
    continue;
  }
  const ext = m[1] === "jpeg" || m[1] === "jpg" ? "jpg" : m[1];
  const data = Buffer.from(m[2], "base64");
  if (ext === "jpg" && !(data[0] === 0xff && data[1] === 0xd8)) {
    throw new Error(`Invalid JPEG data embedded in ${name}`);
  }
  writeFileSync(join(dir, name.slice(0, -4) + "." + ext), data);
  converted++;
}
console.log(
  `[convert-product-images] converted ${converted} SVG-wrapped images to raster` +
    (skipped ? `, skipped ${skipped} without embedded raster` : "")
);

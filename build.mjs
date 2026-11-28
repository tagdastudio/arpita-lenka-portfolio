import { cp, mkdir, rm, writeFile } from "node:fs/promises";

// Build the deployable bundle into ./dist (the Worker's assets directory).
const out = new URL("./dist/", import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const file of ["index.html", "styles.css", "main.js"]) {
  await cp(new URL(file, import.meta.url), new URL(file, out));
}
await cp(new URL("vendor/", import.meta.url), new URL("vendor/", out), { recursive: true });
await cp(new URL("assets/", import.meta.url), new URL("assets/", out), { recursive: true });

await writeFile(
  new URL("_headers", out),
  [
    "/*",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
    "",
    "/index.html",
    "  Cache-Control: public, max-age=0, must-revalidate",
    "",
    "/vendor/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/assets/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    ""
  ].join("\n")
);

console.log("dist built: index.html, styles.css, main.js, vendor/, assets/");

#!/usr/bin/env node
/**
 * Packages the built Vite dist/ output into a single self-contained
 * docs/index.html file (inline CSS, inline JS, inline base64 hero image)
 * deployable directly to GitHub Pages.
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const docsDir = path.join(root, 'docs');

let html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

// Inline CSS links
html = html.replace(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/g, (_m, href) => {
  const rel = href.startsWith('/') ? href.slice(1) : href;
  const cssPath = path.join(distDir, rel);
  if (!fs.existsSync(cssPath)) return _m;
  const css = fs.readFileSync(cssPath, 'utf-8');
  return `<style>\n${css}\n</style>`;
});

// Inline module script
html = html.replace(/<script[^>]+type="module"[^>]+src="([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  const rel = src.startsWith('/') ? src.slice(1) : src;
  const jsPath = path.join(distDir, rel);
  if (!fs.existsSync(jsPath)) return _m;
  let js = fs.readFileSync(jsPath, 'utf-8');

  // Inline local /src/assets/images/... references as base64 data URIs
  const imgMatches = [...js.matchAll(/\/src\/assets\/images\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)/g)];
  const seen = new Set();
  for (const match of imgMatches) {
    const urlPath = match[0];
    if (seen.has(urlPath)) continue;
    seen.add(urlPath);
    const diskPath = path.join(root, urlPath.slice(1));
    if (fs.existsSync(diskPath)) {
      const ext = path.extname(diskPath).slice(1).toLowerCase();
      const mime = ext === 'jpg' ? 'jpeg' : ext;
      const b64 = fs.readFileSync(diskPath).toString('base64');
      js = js.split(urlPath).join(`data:image/${mime};base64,${b64}`);
    }
  }

  // Escape </script> inside JS bundle so HTML parser doesn't terminate early
  js = js.replace(/<\/script>/gi, '<\\/script>');
  return `<script type="module">\n${js}\n</script>`;
});

fs.mkdirSync(docsDir, { recursive: true });
const outFile = path.join(docsDir, 'index.html');
fs.writeFileSync(outFile, html, 'utf-8');
console.log(`Generated standalone ${outFile} (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`);

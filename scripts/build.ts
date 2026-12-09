import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

async function build(): Promise<void> {
  const result = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/ui/app.ts')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2022'],
    platform: 'browser',
    write: false,
    legalComments: 'none',
  });

  const bundledJs = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = await readFile(path.join(rootDir, 'src/ui/styles.css'), 'utf8');
  const template = await readFile(path.join(rootDir, 'src/ui/template.html'), 'utf8');

  const cssMinified = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .trim();

  const html = template
    .replace('/*__INLINE_CSS__*/', () => cssMinified)
    .replace('/*__INLINE_JS__*/', () => bundledJs);

  await mkdir(distDir, { recursive: true });
  const outHtmlPath = path.join(distDir, 'pqtmp.html');
  const outHashPath = path.join(distDir, 'pqtmp.html.sha256');

  const htmlBuffer = Buffer.from(html, 'utf8');
  const sha256Hex = createHash('sha256').update(htmlBuffer).digest('hex');

  await writeFile(outHtmlPath, htmlBuffer);
  await writeFile(outHashPath, `${sha256Hex}  pqtmp.html\n`, 'utf8');

  const sizeKb = (htmlBuffer.byteLength / 1024).toFixed(1);
  const shortHash = sha256Hex.slice(0, 16).toUpperCase().replace(/(.{4})(?=.)/g, '$1-');

  console.log(`Built ${path.relative(rootDir, outHtmlPath)} (${sizeKb} KB)`);
  console.log(`SHA-256 (short): ${shortHash}`);
  console.log(`SHA-256 (full) : ${sha256Hex}`);
}

await build();

import { cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const isWatch = process.argv.includes('--watch');

const copyStatic = async () => {
  await rm(distDir, { recursive: true, force: true });
  await cp(path.join(srcDir, 'assets'), path.join(distDir, 'assets'), {
    recursive: true
  });
  await cp(path.join(srcDir, 'manifest.json'), path.join(distDir, 'manifest.json'));
};

const build = async () => {
  await copyStatic();
  const ctx = await esbuild.context({
    entryPoints: [
      path.join(srcDir, 'background', 'index.ts'),
      path.join(srcDir, 'content', 'index.ts')
    ],
    alias: {
      '@': srcDir
    },
    bundle: true,
    format: 'esm',
    target: ['es2022'],
    outdir: distDir,
    outbase: srcDir,
    platform: 'browser',
    sourcemap: false
  });

  if (isWatch) {
    await ctx.watch();
    return;
  }

  await ctx.rebuild();
  await ctx.dispose();
};

build().catch((err) => {
  console.error(err);
  process.exit(1);
});

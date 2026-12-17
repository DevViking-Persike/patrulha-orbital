import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { chmod, copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const apkName = 'PatrulhaOrbital-Quest.apk';
const downloadPath = `/downloads/${apkName}`;
const apkSource = process.env.QUEST_APK_PATH
  ? resolve(process.env.QUEST_APK_PATH)
  : resolve(root, 'releases', apkName);

async function checksum(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return `${hash.digest('hex')}  ${apkName}\n`;
}

function questDownload() {
  return {
    name: 'quest-download',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path !== downloadPath && path !== `${downloadPath}.sha256`) return next();
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { Allow: 'GET, HEAD' }).end();
          return;
        }

        try {
          const isApk = path === downloadPath;
          const digest = isApk ? null : await checksum(apkSource);
          const size = isApk ? (await stat(apkSource)).size : Buffer.byteLength(digest);
          res.writeHead(200, {
            'Content-Disposition': `attachment; filename="${apkName}${isApk ? '' : '.sha256'}"`,
            'Content-Length': size,
            'Content-Type': isApk ? 'application/vnd.android.package-archive' : 'text/plain; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
          });
          if (req.method === 'HEAD') return res.end();
          if (isApk) {
            createReadStream(apkSource).on('error', () => res.destroy()).pipe(res);
          } else {
            res.end(digest);
          }
        } catch (error) {
          if (res.headersSent) return res.destroy(error);
          if (error.code === 'ENOENT') return res.writeHead(404).end();
          next(error);
        }
      });
    },
    async writeBundle(options) {
      const directory = resolve(options.dir, 'downloads');
      await mkdir(directory, { recursive: true });
      const target = resolve(directory, apkName);
      await copyFile(apkSource, target);
      // A imagem usa o usuário sem privilégios 65532. Só o artefato público precisa de leitura.
      await chmod(target, 0o644);
      await writeFile(`${target}.sha256`, await checksum(target));
    },
  };
}

export default defineConfig({
  plugins: [questDownload()],
  build: {
    rolldownOptions: {
      output: { chunkFileNames: 'assets/shared-[hash].js' },
      input: {
        vitrine: resolve(root, 'index.html'),
        jogo: resolve(root, 'jogar/index.html'),
        comparar: resolve(root, 'navinha/index.html'),
        vooA: resolve(root, 'navinha/a/index.html'),
        vooB: resolve(root, 'navinha/b/index.html'),
      },
    },
  },
});

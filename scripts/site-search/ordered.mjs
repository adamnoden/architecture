// Prospective private patch; not installed or hooked into any workflow.
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, fchmodSync, fsyncSync, lstatSync, openSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.6.4';
export const RESOLVED = 'https://registry.npmjs.org/vitepress/-/vitepress-1.6.4.tgz';
export const INTEGRITY = 'sha512-+2ym1/+0VVrbhNyRoFFesVvBvHAVMZMK0rw60E3X/5349M1GuVdKeazuksqopEdvkKwKGs21Q729jX81/bkBJg==';
export const LOCK_SHA = 'f84c7e43144cc1e3d2a5537f9b25143188e9c37dae0b660befc9342dbdb02fa8';
export const MINI_VERSION = '7.2.0';
export const MINI_RESOLVED = 'https://registry.npmjs.org/minisearch/-/minisearch-7.2.0.tgz';
export const MINI_INTEGRITY = 'sha512-dqT2XBYUOZOiC5t2HRnwADjhNS2cecp9u+TJRiJ1Qp/f5qjkeT5APcGPjHw+bz89Ms8Jp+cG4AlE+QZ/QnDglg==';
export const MINI_PACKAGE_SHA = '500de8938f1b4652e408895b98001f236d714e3f3a599815a8506ca915a1389b';
export const MINI_ES_SHA = '0393b3ba253b809d5e55707c7b0875ef9b518a296a006c6739b28876e154edb3';
export const PACKAGE_SHA = 'da038b347065c4543eb794a52f552140451974804800d99e20f6d6e624200ac4';
export const BEFORE_SHA = '07d45c356e7c850c2454904949f4b0b95c1d4a2d92119cbdaf4d419ae20dde98';
export const AFTER_SHA = 'cb6a01a59e8b257b2c742df160272719a3abc65a722af8b542f1c7b7d51e5175';
export const FILE = 'dist/node/chunk-D3CUZ4fa.js';
const before = Buffer.from("  async function indexFile(page) {\n    const file = path$1.join(siteConfig.srcDir, page);\n    const fileId = getDocId(file);\n    const locale = getLocaleForPath(siteConfig.site, page);\n    const index = getIndexByLocale(locale);\n    const html = await render(file);\n    const sections = (\n      // user provided generator\n      await options.miniSearch?._splitIntoSections?.(file, html) ?? // default implementation\n      splitPageIntoSections(html)\n    );\n    for await (const section of sections) {\n      if (!section || !(section.text || section.titles)) break;\n      const { anchor, text, titles } = section;\n      const id = anchor ? [fileId, anchor].join(\"#\") : fileId;\n      index.add({\n        id,\n        text,\n        title: titles.at(-1),\n        titles: titles.slice(0, -1)\n      });\n    }\n  }\n  async function scanForBuild() {\n    debug(\"\\u{1F50D}\\uFE0F Indexing files for search...\");\n    await pMap(siteConfig.pages, indexFile, {\n      concurrency: siteConfig.buildConcurrency\n    });\n    debug(\"\\u2705 Indexing finished...\");\n  }");
const after = Buffer.from("  async function collectFile(page) {\n    const file = path$1.join(siteConfig.srcDir, page);\n    const fileId = getDocId(file);\n    const locale = getLocaleForPath(siteConfig.site, page);\n    const records = [];\n    const html = await render(file);\n    const sections = (\n      // user provided generator\n      await options.miniSearch?._splitIntoSections?.(file, html) ?? // default implementation\n      splitPageIntoSections(html)\n    );\n    for await (const section of sections) {\n      if (!section || !(section.text || section.titles)) break;\n      const { anchor, text, titles } = section;\n      const id = anchor ? [fileId, anchor].join(\"#\") : fileId;\n      records.push({\n        id,\n        text,\n        title: titles.at(-1),\n        titles: titles.slice(0, -1)\n      });\n    }\n    return { locale, records };\n  }\n  function commitFile({ locale, records }) {\n    const index = getIndexByLocale(locale);\n    for (const record of records) index.add(record);\n  }\n  async function indexFile(page) {\n    commitFile(await collectFile(page));\n  }\n  async function scanForBuild() {\n    debug(\"\\u{1F50D}\\uFE0F Indexing files for search...\");\n    const files = await pMap(siteConfig.pages, collectFile, {\n      concurrency: siteConfig.buildConcurrency\n    });\n    for (const file of files) commitFile(file);\n    debug(\"\\u2705 Indexing finished...\");\n  }");
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function requireThat(ok, code) { if (!ok) throw new Error(code); }
export function validateInstalledIdentity(lockBytes, packageBytes, miniPackageBytes, miniESBytes) {
  requireThat(sha(lockBytes) === LOCK_SHA, 'LOCK_SHA256_MISMATCH');
  const records = JSON.parse(lockBytes.toString('utf8')).packages;
  const record = records?.['node_modules/vitepress'];
  requireThat(record?.version === VERSION && record.resolved === RESOLVED && record.integrity === INTEGRITY, 'LOCK_IDENTITY_MISMATCH');
  const mini = records?.['node_modules/minisearch'];
  requireThat(mini?.version === MINI_VERSION && mini.resolved === MINI_RESOLVED && mini.integrity === MINI_INTEGRITY, 'MINI_LOCK_IDENTITY_MISMATCH');
  requireThat(sha(miniPackageBytes) === MINI_PACKAGE_SHA, 'MINI_PACKAGE_JSON_HASH_MISMATCH');
  const miniPkg = JSON.parse(miniPackageBytes.toString('utf8'));
  requireThat(miniPkg.name === 'minisearch' && miniPkg.version === MINI_VERSION && miniPkg.exports?.['.']?.import === './dist/es/index.js', 'MINI_PACKAGE_IDENTITY_MISMATCH');
  requireThat(sha(miniESBytes) === MINI_ES_SHA, 'MINI_ES_HASH_MISMATCH');
  requireThat(sha(packageBytes) === PACKAGE_SHA, 'PACKAGE_JSON_HASH_MISMATCH');
  const pkg = JSON.parse(packageBytes.toString('utf8'));
  requireThat(pkg.name === 'vitepress' && pkg.version === VERSION, 'PACKAGE_IDENTITY_MISMATCH');
}
export function transform(bytes) {
  requireThat(Buffer.isBuffer(bytes), 'EXPECTED_RAW_BYTES');
  const actual = sha(bytes);
  if (actual === AFTER_SHA) return {status:'already-patched', bytes};
  requireThat(actual === BEFORE_SHA, 'UNKNOWN_CHUNK_SHA256');
  const offset = bytes.indexOf(before);
  requireThat(offset >= 0 && bytes.indexOf(before, offset + before.length) === -1 && bytes.indexOf(after) === -1, 'REPLACEMENT_NOT_UNIQUE');
  const revised = Buffer.concat([bytes.subarray(0,offset), after, bytes.subarray(offset+before.length)]);
  requireThat(sha(revised) === AFTER_SHA, 'PATCHED_HASH_MISMATCH');
  return {status:'patched', bytes:revised};
}
function regular(path) {
  const stat = lstatSync(path);
  requireThat(stat.isFile(), 'EXPECTED_REGULAR_FILE');
  requireThat(stat.nlink === 1, 'MULTIPLE_FILE_LINKS');
  return path;
}
function directory(path) {
  requireThat(lstatSync(path).isDirectory(), 'EXPECTED_REAL_DIRECTORY');
  return path;
}
function noShadowMini(path) {
  try { lstatSync(path); } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }
  throw new Error('SHADOW_MINISEARCH_PATH');
}
function installedPaths(base) {
  const lockPath = regular(join(base,'package-lock.json'));
  const modules = directory(join(base,'node_modules'));
  const pkgRoot = directory(join(modules,'vitepress'));
  const pkgPath = regular(join(pkgRoot,'package.json'));
  const dist = directory(join(pkgRoot,'dist'));
  const chunkDir = directory(join(dist,'node'));
  const target = regular(join(chunkDir,'chunk-D3CUZ4fa.js'));
  const miniRoot = directory(join(modules,'minisearch'));
  const miniPkgPath = regular(join(miniRoot,'package.json'));
  const miniESPath = regular(join(directory(join(directory(join(miniRoot,'dist')),'es')),'index.js'));
  // Standard ESM ancestor package lookup from the actual VitePress chunk.
  // Refuse competing identities, including dangling symlinks.
  for (const dir of [chunkDir,dist,pkgRoot,modules]) noShadowMini(join(dir,'node_modules','minisearch'));
  return {lockPath,pkgPath,chunkDir,target,miniPkgPath,miniESPath};
}
function checkIdentity(paths) {
  validateInstalledIdentity(readFileSync(paths.lockPath), readFileSync(paths.pkgPath), readFileSync(paths.miniPkgPath), readFileSync(paths.miniESPath));
}
export function patchInstalled(root) {
  // Single npm install/build owner only. Run before VitePress is imported.
  // This pins installed bytes, not proof of runtime invocation or custom loader effects.
  const base = realpathSync(root);
  const paths = installedPaths(base);
  const {chunkDir,target}=paths;
  checkIdentity(paths);
  const original = readFileSync(target);
  const updated = transform(original);
  if (updated.status === 'already-patched') return {status:updated.status, sha256:AFTER_SHA};
  const tmp = join(chunkDir,'.ovid-vitepress-'+randomUUID()+'.tmp');
  let fd, created=false, failed=false;
  try {
    const mode = lstatSync(target).mode & 0o777;
    fd = openSync(tmp,'wx',mode);
    created=true;
    fchmodSync(fd,mode);
    writeFileSync(fd,updated.bytes);
    fsyncSync(fd); closeSync(fd); fd=undefined;
    requireThat(sha(readFileSync(regular(tmp))) === AFTER_SHA, 'TEMP_HASH_MISMATCH');
    const freshPaths=installedPaths(base);
    checkIdentity(freshPaths);
    requireThat(sha(readFileSync(regular(target))) === BEFORE_SHA, 'INSTALL_CHANGED_DURING_PATCH');
    renameSync(tmp,target); created=false;
    requireThat(sha(readFileSync(regular(target))) === AFTER_SHA, 'FINAL_HASH_MISMATCH');
  } catch(error) {
    failed=true;
    throw error;
  } finally {
    let cleanupFailed=false, cleanupError;
    try {
      if(fd !== undefined) closeSync(fd);
    } catch(error) {
      cleanupFailed=true; cleanupError=error;
    } finally {
      try {
        if(created) unlinkSync(tmp);
      } catch(error) {
        if(!cleanupFailed){cleanupFailed=true;cleanupError=error;}
      }
    }
    // Do not override the operational failure if cleanup also fails.
    if(!failed && cleanupFailed) throw cleanupError;
  }
  return {status:updated.status,sha256:AFTER_SHA};
}

if (import.meta.url.startsWith('file:') && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(patchInstalled(process.cwd())));
}

#!/usr/bin/env node
/**
 * @fileoverview 零依赖跨平台 ZIP 打包脚本，输出可直接解压安装的 Release 插件包与 SHA-256 校验和。
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const PKG = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'plugin.json'), 'utf8'));
const VERSION = PKG.version || '1.0.0';

const PACK_FILES = [
  'plugin.json',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'README.zh-TW.md',
  'README.ja.md',
  'README.ko.md',
  'CHANGELOG.md',
  'package.json',
  'assets/logo.svg',
  'assets/banner.svg',
  'scripts/install.mjs',
  'sidecars/deck/package.json',
  'sidecars/deck/sidecar.json',
  'sidecars/deck/ui-locales.js',
  'sidecars/deck/command-catalog.mjs',
  'sidecars/deck/prefs-store.mjs',
  'sidecars/deck/cdp-overlay.mjs',
  'sidecars/deck/injected-client.js',
  'sidecars/deck/index.html',
  'sidecars/deck/main.mjs',
];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** 构造标准 Deflate ZIP 二进制 Buffer */
export function buildZipArchive(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { zipPath, data } of entries) {
    const nameBuf = Buffer.from(zipPath, 'utf8');
    const compressed = zlib.deflateRawSync(data);
    const useDeflate = compressed.length < data.length;
    const body = useDeflate ? compressed : data;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x5421, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);

    localParts.push(local, nameBuf, body);
    centralParts.push(central, nameBuf);
    offset += local.length + nameBuf.length + body.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function main() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  const entries = PACK_FILES.map((rel) => ({
    zipPath: `agy-slash-deck/${rel}`,
    data: fs.readFileSync(path.join(REPO_ROOT, rel)),
  }));
  const zipBuf = buildZipArchive(entries);
  const sha = crypto.createHash('sha256').update(zipBuf).digest('hex');

  const versionedName = `agy-slash-deck-v${VERSION}.zip`;
  const aliasName = 'agy-slash-deck-plugin.zip';
  fs.writeFileSync(path.join(DIST_DIR, versionedName), zipBuf);
  fs.writeFileSync(path.join(DIST_DIR, aliasName), zipBuf);
  fs.writeFileSync(
    path.join(DIST_DIR, 'SHA256SUMS.txt'),
    `${sha}  ${versionedName}\n${sha}  ${aliasName}\n`,
    'utf8'
  );

  console.log(JSON.stringify({
    ok: true,
    version: VERSION,
    filesIncluded: entries.length,
    bytes: zipBuf.length,
    sha256: sha,
    outputs: [
      path.join(DIST_DIR, versionedName),
      path.join(DIST_DIR, aliasName),
      path.join(DIST_DIR, 'SHA256SUMS.txt'),
    ],
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}

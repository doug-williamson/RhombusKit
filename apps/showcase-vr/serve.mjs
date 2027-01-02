#!/usr/bin/env node
// Serves one built showcase: node serve.mjs <dir> <port>
//
// Every route is prerendered, so an unknown path answers 404 instead of falling
// back to index.html, with the site's own 404 page if it has one, as its host does.
// The 404 is how the comparison tells a page that is new in your branch from one
// that changed.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

const [dir, port] = process.argv.slice(2);
const root = resolve(dir);
const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = join(root, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const known = file.startsWith(root + sep) && existsSync(file);
  if (!known) file = join(root, '404.html');
  if (!existsSync(file)) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(known ? 200 : 404, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(res);
}).listen(Number(port), '127.0.0.1');

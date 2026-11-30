// Local, read-only preview. Reads an explicitly configured receiver; never deploys.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'html');
if (!process.env.TAR1090_PREVIEW_UPSTREAM) throw new Error('Set TAR1090_PREVIEW_UPSTREAM to an existing tar1090 base URL');
const upstream = new URL(process.env.TAR1090_PREVIEW_UPSTREAM);
if (!['http:','https:'].includes(upstream.protocol) || upstream.username || upstream.password) throw new Error('Use an HTTP(S) receiver URL without embedded credentials');
if (!upstream.pathname.endsWith('/')) upstream.pathname += '/';
const port = Number(process.env.TAR1090_PREVIEW_PORT || 5190);
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.json':'application/json', '.gz':'application/gzip', '.zst':'application/zstd', '.geojson':'application/geo+json' };
let db = 'db2';
try {
    const response = await fetch(new URL('version.json', upstream), { signal:AbortSignal.timeout(5000) });
    if (response.ok) {
        const version = await response.json();
        if (/^[\w-]+$/.test(version.databaseVersion)) db = `db-${version.databaseVersion}`;
    }
} catch { console.log('Receiver unavailable at startup; requests will retry individually.'); }

const server = http.createServer(async (req, res) => {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    try {
        const url = new URL(req.url, 'http://localhost');
        let name = decodeURIComponent(url.pathname).replace(/^\/+/, '');
        if (name.startsWith('tar1090/')) name = name.slice(8);
        if (!name || name.endsWith('/')) name += 'index.html';
        const target = path.resolve(root, name);
        if (!target.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
        // Receiver/history/database paths stay live. No fabricated demo observations.
        const live = /^(data\/|db2\/|db-[\w-]+\/|config\.js$|version\.json$)/.test(name);
        if (!live && await stat(target).then(s => s.isFile()).catch(() => false)) {
            let body = await readFile(target);
            if (name === 'index.html') {
                body = Buffer.from(body.toString().replace('let databaseFolder = "db2";', `let databaseFolder = "${db}";`));
            }
            res.writeHead(200, { 'Content-Type':types[path.extname(name)] || 'application/octet-stream', 'Cache-Control':'no-store' });
            res.end(req.method === 'HEAD' ? undefined : body);
            return;
        }
        const remoteName = name.replace(/^db2\//, `${db}/`);
        const remoteURL = new URL(remoteName + url.search, upstream);
        if (remoteURL.origin !== upstream.origin || !remoteURL.pathname.startsWith(upstream.pathname)) { res.writeHead(403).end(); return; }
        const response = await fetch(remoteURL, { signal:AbortSignal.timeout(10000) });
        const body = Buffer.from(await response.arrayBuffer());
        res.writeHead(response.status, { 'Content-Type':response.headers.get('content-type') || types[path.extname(name)] || 'application/octet-stream', 'Cache-Control':'no-store' });
        res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
        res.writeHead(502, { 'Content-Type':'text/plain' });
        res.end('Receiver data is temporarily unavailable. ' + error.message);
    }
});
server.listen(port, '127.0.0.1', () => console.log(`Local preview: http://127.0.0.1:${server.address().port}/?interface=modern`));

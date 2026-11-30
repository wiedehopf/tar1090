// Package static assets only. Preserve the installed site's configuration and data.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const database = process.argv[2];
if (!/^db-[a-z0-9]+$/.test(database || '')) throw new Error('Pass the installed database directory');
const out = process.argv[3] || '.production-release';
if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error('Release directory must be empty; archive or remove the generated directory first');
fs.mkdirSync(out, {recursive:true});
fs.cpSync('html', out, {recursive:true, filter: source => !['config.js','aircraft-icons-preview.html'].includes(path.basename(source))});
const hash = body => crypto.createHash('md5').update(body).digest('hex');
let index = fs.readFileSync(`${out}/index.html`, 'utf8').replace('let databaseFolder = "db2";', `let databaseFolder = "${database}";`);
// Match the native installer: hash only index references. Worker URLs inside
// scripts keep their stable filenames, including jsonWorker.js and geomag2020.js.
for (const name of fs.readFileSync('cachebust.list','utf8').trim().split(/\r?\n/).filter(Boolean)) {
    if (name.includes('..') || path.isAbsolute(name)) throw new Error('Invalid cachebust path');
    if (!index.includes(`"${name}"`) && !index.includes(`'${name}'`)) throw new Error(`Missing index reference: ${name}`);
    const body = fs.readFileSync(`${out}/${name}`);
    const hashed = name.replace(/(\.[^.]+)$/, `_${hash(body)}$1`);
    fs.renameSync(`${out}/${name}`, `${out}/${hashed}`);
    index = index.replaceAll(`"${name}"`, `"${hashed}"`).replaceAll(`'${name}'`, `'${hashed}'`);
}
fs.writeFileSync(`${out}/index.html`, index);
console.log(`Static release built in ${out}; installed config.js and ${database} must be retained.`);

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const repo = fileURLToPath(new URL('../', import.meta.url));
const run = (database, out) => spawnSync(process.execPath, ['build-production.mjs',database,out], {cwd:repo,encoding:'utf8',windowsHide:true});

test('release resolves index assets and worker URLs without relying on an old deployment', () => {
    const temporary = fs.mkdtempSync(path.join(os.tmpdir(),'tar1090-package-'));
    try {
        const out = path.join(temporary,'release');
        const build = run('db-test123',out);
        assert.equal(build.status,0,build.stderr);
        const index = fs.readFileSync(path.join(out,'index.html'),'utf8');
        assert.match(index,/databaseFolder = "db-test123"/);
        assert.equal(fs.existsSync(path.join(out,'config.js')),false,'retain installed configuration');
        assert.equal(fs.existsSync(path.join(out,'aircraft-icons-preview.html')),false,'omit review gallery');
        const assets = [...index.matchAll(/(?:src|href)="([^"#]+)"/g)].map(match=>match[1]);
        for (const asset of assets.filter(asset=>!asset.includes('://') && asset !== 'config.js')) {
            assert.ok(fs.existsSync(path.join(out,asset)),`Missing ${asset}`);
        }
        for (const file of fs.readdirSync(out).filter(file=>file.endsWith('.js'))) {
            const script = fs.readFileSync(path.join(out,file),'utf8');
            for (const match of script.matchAll(/new Worker\(["']([^"']+)["']\)/g)) {
                assert.ok(fs.existsSync(path.join(out,match[1])),`Worker ${match[1]} referenced by ${file}`);
            }
        }
        for (const name of ['modern','modern-aircraft']) assert.match(index,new RegExp(`${name}_[a-f0-9]{32}\\.js`));
        const atlas = index.match(/let modernSpriteSrc = '([^']+)'/)[1];
        assert.match(atlas,/modern-aircraft_[a-f0-9]{32}\.svg$/);
        assert.ok(fs.existsSync(path.join(out,atlas)));
        assert.notEqual(run('db-test123',out).status,0,'refuse to mix two builds');
        assert.equal(fs.readFileSync(path.join(out,'index.html'),'utf8'),index);
        assert.notEqual(run('../invalid',path.join(temporary,'invalid')).status,0);
        assert.equal(fs.existsSync(path.join(temporary,'invalid')),false);
    } finally {
        fs.rmSync(temporary,{recursive:true,force:true});
    }
});

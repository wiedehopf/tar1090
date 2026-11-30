import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
const repo=fileURLToPath(new URL('../',import.meta.url));

test('preview requires an explicit receiver and proxies its discovered database', {timeout:15000}, async()=>{
    const missing=spawnSync(process.execPath,['preview-server.mjs'],{
        cwd:repo,encoding:'utf8',windowsHide:true,env:{...process.env,TAR1090_PREVIEW_UPSTREAM:''},
    });
    assert.notEqual(missing.status,0);
    assert.match(missing.stderr,/Set TAR1090_PREVIEW_UPSTREAM/);
    const requests=[];
    const receiver=http.createServer((req,res)=>{
        requests.push({method:req.method,url:req.url});
        if(req.url==='/receiver/version.json') res.end(JSON.stringify({databaseVersion:'test123'}));
        else if(req.url==='/receiver/config.js') res.end('// test receiver configuration');
        else if(req.url==='/receiver/db-test123/example.js') res.end('/* test database asset */');
        else res.writeHead(404).end();
    });
    receiver.listen(0,'127.0.0.1');await once(receiver,'listening');
    const child=spawn(process.execPath,['preview-server.mjs'],{cwd:repo,windowsHide:true,stdio:['ignore','pipe','pipe'],env:{
        ...process.env,TAR1090_PREVIEW_UPSTREAM:`http://127.0.0.1:${receiver.address().port}/receiver`,TAR1090_PREVIEW_PORT:'0',
    }});
    try {
        const base=await new Promise((resolve,reject)=>{
            let output='';
            child.stdout.on('data',chunk=>{
                output+=chunk;const match=output.match(/Local preview: (http:\/\/127\.0\.0\.1:\d+)/);
                if(match) resolve(match[1]);
            });
            child.once('error',reject);
            child.once('exit',code=>reject(new Error(`Preview exited: ${code}`)));
        });
        const index=await (await fetch(base)).text();
        assert.match(index,/databaseFolder = "db-test123"/);
        assert.match(await (await fetch(`${base}/config.js`)).text(),/test receiver configuration/);
        assert.match(await (await fetch(`${base}/db2/example.js`)).text(),/test database asset/);
        assert.equal((await fetch(base,{method:'POST'})).status,405);
        assert.equal((await fetch(`${base}/https://example.invalid/test`)).status,403);
        assert.ok(requests.every(request=>request.method==='GET'));
        assert.ok(requests.some(request=>request.url==='/receiver/db-test123/example.js'));
    } finally {
        const exited=once(child,'exit');child.kill();await exited;
        receiver.closeAllConnections();await new Promise(resolve=>receiver.close(resolve));
    }
});

// Build a static SVG sprite atlas; no added runtime dependencies or raster tools.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const context = { usp:{has:()=>false} };
vm.createContext(context);
vm.runInContext(fs.readFileSync('html/markers.js','utf8') + '\n' + fs.readFileSync('html/modern-aircraft.js','utf8') + '\nglobalThis.assetShapes=modernAircraftShapes;globalThis.classicShapes=shapes;globalThis.shapeSVG=svgShapeToSVG;', context);
const original = fs.readFileSync('html/images/sprites.png');
const width = original.readUInt32BE(16), height = original.readUInt32BE(20);
assert.equal(width, 16 * 86, 'Recheck atlas columns and slot dimensions after upstream changes');
for (const [name, shape] of Object.entries(context.assetShapes)) {
    const classic = context.classicShapes[name];
    assert.ok(classic, `Missing upstream shape ${name}`);
    for (const field of ['id', 'w', 'h']) assert.equal(shape[field], classic[field], `${name}: preserve ${field}`);
    assert.notEqual(shape.name, classic.name, `${name}: isolate SVG cache keys`);
    assert.ok((Math.floor(shape.id / 16) + 1) * 86 <= height, `${name}: atlas slot bounds`);
}
let holes = '', icons = '';
for (const shape of Object.values(context.assetShapes)) {
    const x = shape.id % 16 * 86, y = Math.floor(shape.id / 16) * 86;
    holes += `<rect x="${x}" y="${y}" width="86" height="86" fill="black"/>`;
    const scale = 86 / Math.max(shape.w,shape.h);
    const w=shape.w*scale,h=shape.h*scale;
    icons += `<svg x="${x+(86-w)/2}" y="${y+(86-h)/2}" width="${w}" height="${h}" viewBox="0 0 64 64" preserveAspectRatio="none"><path d="${shape.path}" fill="white" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" paint-order="stroke"/></svg>`;
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><mask id="original"><rect width="${width}" height="${height}" fill="white"/>${holes}</mask></defs><image width="${width}" height="${height}" mask="url(#original)" xlink:href="data:image/png;base64,${original.toString('base64')}"/>${icons}</svg>`;
fs.writeFileSync('html/images/modern-aircraft.svg',svg);
console.log(`Built ${Object.keys(context.assetShapes).length} Modern silhouettes; original atlas slots retained (${width}x${height}).`);
const samples = [['a320','Airbus A320'],['a321','Airbus A321'],['b738','Boeing 737-800'],['jet_swept','Regional jet'],['jet_nonswept','Business jet'],['heavy_4e','Four-engine heavy'],['cessna','Single-engine light'],['twin_small','Twin-engine light'],['helicopter','Helicopter']];
const rows = samples.map(([name,label]) => {
    const old=context.classicShapes[name], modern=context.assetShapes[name];
    const render=(shape,color,scale=1.4)=>context.shapeSVG(shape,color,'#12263a',.63,scale);
    return `<tr><th>${label}</th><td>${render(old,'#f2bd54')}</td><td>${render(modern,'#f2bd54')}</td><td class="night">${render(modern,'#63c4ee')}</td><td class="heading">${render(modern,'#f2bd54')}</td></tr>`;
}).join('');
fs.writeFileSync('html/aircraft-icons-preview.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Aircraft icon comparison</title><style>body{margin:0;background:#f8fafc;color:#20394f;font:15px/1.5 system-ui,sans-serif}header{padding:24px;background:#101e32;color:#eaf2ff}h1{margin:0;font-size:25px}header p{margin:6px 0}a{color:#8fcaff}main{max-width:940px;margin:24px auto;padding:0 16px}table{width:100%;border-collapse:collapse}td,th{padding:14px;border-bottom:1px solid #dce5ef;text-align:center}tbody th{text-align:left;font-weight:500}thead{background:#e7eef6}svg{vertical-align:middle}.night{background:#172638}.heading svg{transform:rotate(90deg)}.scroll{overflow:auto}footer{padding:16px 0;color:#60748a}</style><header><h1>Aircraft symbols</h1><p>Classic and Modern at the same scale. Altitude colors and heading behavior are retained.</p><a href="/?interface=modern">Return to the live Modern preview</a></header><main><div class="scroll"><table><thead><tr><th>Aircraft family</th><th>Classic</th><th>Modern</th><th>On dark</th><th>Heading 90°</th></tr></thead><tbody>${rows}</tbody></table></div><footer>Illustrative symbols, not live observations. Original type mappings and dimensions remain in use. Specialist symbols outside this first pass retain their original artwork.</footer></main></html>`);

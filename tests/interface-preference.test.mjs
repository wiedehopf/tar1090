import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../html/modern.js',import.meta.url),'utf8');
const preference = vm.runInNewContext(source.slice(0,source.indexOf('\n(() => {')) + '\nmodernInterfacePreference;');
test('Classic is the default and Modern requires a saved choice or explicit URL',()=>{
    for (const saved of [null,undefined,'','invalid','classic']) assert.equal(preference(saved,null),'classic');
    assert.equal(preference('modern',null),'modern');
    assert.equal(preference(null,'modern'),'modern');
    assert.equal(preference('classic','modern'),'modern');
    assert.equal(preference('modern','classic'),'classic');
    assert.equal(preference('modern','invalid'),'modern');
    assert.equal(preference('invalid','invalid'),'classic');
});

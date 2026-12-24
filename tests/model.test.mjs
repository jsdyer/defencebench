import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculate,scenario,exportSeries} from '../web/model.mjs';
const config=JSON.parse(readFileSync(new URL('../web/gdp.json',import.meta.url)));
const first=config.releases[0];
test('2025 nominal GDP, endpoint shares and baseline',()=>{
  const d=calculate(first.millions['2025'],{core:3.5,security:1.5,base:3.5});
  assert.equal(d.point,32472080000);assert.equal(d.total,162360400000);
  assert.equal(d.gap,48708120000);assert.equal(d.core+d.security,d.total);
});
test('arbitrary custom scenario rounds at basis points, allows a negative gap',()=>{
  const s=scenario(new URLSearchParams('core=1.23&security=0.11&base=2'),config);
  const d=calculate(1234567,s);
  assert.equal(d.pp,-.66);assert.equal(d.gap,-8148142200);
  assert.equal(exportSeries(first,s).split('\r\n').length,Object.keys(first.millions).length+1);
});
test('untrusted query fields and exact zero',()=>{
  const s=scenario(new URLSearchParams('core=0&security=NaN&base=-2'),config);
  assert.equal(s.core,0);assert.equal(s.security,config.presets[0].security);
  assert.equal(s.base,config.presets[0].base);assert.equal(calculate(1,{core:0,security:0,base:0}).total,0);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getRows, createCsv} from '../src/domain.mjs';
const data=JSON.parse(readFileSync(new URL('../data/cases.json',import.meta.url)));
test('受付台帳6行',()=>assert.equal(getRows(data).length,6));
test('出力列を維持',()=>assert.equal(createCsv([]).split('\n')[0],'id,decision,rule'));

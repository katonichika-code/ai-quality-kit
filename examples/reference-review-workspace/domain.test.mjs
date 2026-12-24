import {test} from 'node:test';import assert from 'node:assert/strict';import {initial,change,exportCsv} from './domain.mjs';
test('未確認は出力されない',()=>assert.equal(exportCsv(initial()).split('\r\n').length,1));
test('正常な書類のみ出力し台帳順を維持',()=>{let s=change(initial(),'R-1043','確認済み');s=change(s,'R-1042','確認済み');assert.match(exportCsv(s),/R-1042.*\r\n.*R-1043/)});
test('要確認・未処理は確定不可、他対象は継続',()=>{let s=initial();for(const id of ['R-1044','R-1045'])assert.throws(()=>change(s,id,'確認済み'));assert.doesNotThrow(()=>change(s,'R-1042','確認済み'))});
test('保留理由と取り消し',()=>{assert.throws(()=>change(initial(),'R-1044','保留',''));let s=change(initial(),'R-1044','保留','原本確認待ち');s=change(s,'R-1044','未確認');assert.equal(s.get('R-1044').reason,'')});

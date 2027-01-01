global.window={};
require('../dist/engine.js');
const q={criteria:[{label:'回収遅延が資金繰り悪化につながる因果を説明。回収遅延の示唆のみで半点',full:'回収遅延で資金繰りが悪化|入金の遅れが手元資金を圧迫',partial:'回収遅延|入金の遅れ',max:4}]};
const examples=[
 ['回収遅延で資金繰りが悪化する。',4],
 ['入金の遅れが手元資金を圧迫する。',4],
 ['回収遅延の疑い。',2],
 ['経営者と面談する。',0],
 ['売掛債権の現金化が遅れ、支払いに使える現預金が不足する。',4],
 ['回収遅延で資金繰りが悪化、という説明は誤り。',0],
 ['回収遅延で資金繰りが悪化する可能性は否定できない。',4],
 ['回収遅延で資金繰りが悪化するとは限らないが、資金不足のリスクがある。',4]
];
console.log('仮説点\t仮点\t注意\t答案');
let exact=0,mae=0,fp=0,fn=0;
for(const [text,target] of examples){
 const [{score,flag}]=window.grade(q,text);
 exact+=Number(score===target);
 mae+=Math.abs(score-target);
 fp+=Number(score>=3&&target<3);
 fn+=Number(score<3&&target>=3);
 console.log([target,score,flag||'—',text].join('\t'));
}
console.log({n:examples.length,exact,MAE:mae/examples.length,fp,fn});

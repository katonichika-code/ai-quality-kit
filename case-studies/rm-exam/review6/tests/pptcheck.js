async function pptcheck(w,ok){
 const {rows,notes,warnings}=await w.readPpt(await (await fetch('mixed.pptx')).blob())
 const msg=warnings.join('\n')
 ok(rows.length===2&&rows.every(r=>r[5]!==1)&&rows[1][0]==='燃費'&&rows[1][5]===3,'B01 混合資料・旧版除外')
 ok(JSON.stringify(rows[0])===JSON.stringify(['運賃',3,'単価を比較','1点 金額のみ','記載なし',2,1,2]),'B01 異なる列順と出典')
 ok(['前年と比較','船便も認める','遠隔地は別扱い','積載率も参考','調整中'].every(t=>notes.includes(t)),'B01 原文保存')
 ok(['旧版','改訂','画像','図形','脚注・例外','備考','未対応','3行目'].every(t=>msg.includes(t)),'B01 注意事項')
 ok(msg.includes('記載 4点、表の取込分 3点')&&msg.includes('記載 6点、スライドの取込分 3点'),'B01 記載合計の照合')
}

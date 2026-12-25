// 每道菜都有画、每样料步骤里都提到（没提到的打印出来人工看），忌口标对没有
const fs=require('fs');eval(fs.readFileSync(__dirname+'/../art.js','utf8')+fs.readFileSync(__dirname+'/../dishes.js','utf8')+`
console.log(DISHES.length,DISHES.map(d=>d.i).filter(i=>!Art.ids.includes(i)),Art.ids.filter(i=>!DISHES.find(d=>d.i==i)));
DISHES.forEach(d=>{const txt=d.s.join('')+(d.p||'');const miss=d.g.map(g=>g[0].replace(/（.*/,'')).flatMap(n=>n.split('、')).filter(n=>!txt.includes(n)&&!txt.includes(n.replace(/^(干|鲜|熟|熟白|大|长|细|甜|去骨|带皮|猪|全脂|去芯|剩|嫩|老|白|牛)/,'')));console.log(d.n,allergens(d).join('/'),'| 步骤没提到:',miss.join(' '))})`);

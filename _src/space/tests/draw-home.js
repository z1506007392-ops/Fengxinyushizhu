// 把首页的画存成图看看。node draw-home.js 图.png
const fs=require('fs'),{Resvg}=require('@resvg/resvg-js');
const h=fs.readFileSync(__dirname+'/../home.html','utf8').replace(/var\(--sky\)/g,'#a9d6ea');
const m=[...h.matchAll(/<svg viewBox="0 0 344 200"[\s\S]*?<\/svg>/g)].map(x=>x[0].replace(/^<svg[^>]*>/,'').replace('</svg>',''));
fs.writeFileSync(process.argv[2],new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1376" height="800" viewBox="0 0 688 400"><rect width="344" height="400" fill="#cfe7de"/><rect x="344" width="344" height="400" fill="#6a58a0"/><g transform="translate(0 100)">${m[0]}</g><g transform="translate(344 100)">${m[1]}</g></svg>`).render().asPng());

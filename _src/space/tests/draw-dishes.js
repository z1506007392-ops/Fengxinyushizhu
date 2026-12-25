// 把所有菜的画排成一张图看看。node draw-dishes.js 图.png
const fs=require('fs'),{Resvg}=require('@resvg/resvg-js');
eval(fs.readFileSync(__dirname+'/../art.js','utf8')+';global.Art=Art');
const S=150,W=8;let o='';Art.ids.forEach((id,i)=>{o+=`<svg x="${i%W*S+5}" y="${(i/W|0)*S+5}" width="${S-10}" height="${S-10}" viewBox="0 0 120 120">`+Art.draw(id).replace(/^<svg[^>]*>/,'')});
const H=Math.ceil(Art.ids.length/W)*S;
fs.writeFileSync(process.argv[2],new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${W*S}" height="${H}"><rect width="100%" height="100%" fill="#dcebf2"/>${o}</svg>`).render().asPng());
console.log(Art.ids.length, Art.ids.reduce((a,i)=>a+Art.draw(i).length,0));

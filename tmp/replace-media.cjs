const fs=require('fs'); const path=require('path');
const map = JSON.parse(fs.readFileSync('tmp/cloudinary-media-map.json','utf8'));
const roots = ['apps/web/app','apps/web/components','apps/web/lib','apps/api/src/scripts','packages/shared/src'];
function walk(d){ let out=[]; for(const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); if(e.isDirectory()) out.push(...walk(p)); else if(/\.(ts|tsx|js|mjs|json)$/.test(e.name)) out.push(p); } return out; }
let changed=0;
for(const root of roots){ if(!fs.existsSync(root)) continue; for(const f of walk(root)){
  let s=fs.readFileSync(f,'utf8'); let o=s;
  for(const [k,v] of Object.entries(map)){
    s=s.split(k).join(v);
    // also try decoded variant
    try{ const dec = '/media/'+decodeURIComponent(k.replace(/^\/media\//,'')); if(dec!==k) s=s.split(dec).join(v); }catch{}
  }
  if(s!==o){ fs.writeFileSync(f,s); console.log('updated', f); changed++; }
}}
console.log('changed files', changed);

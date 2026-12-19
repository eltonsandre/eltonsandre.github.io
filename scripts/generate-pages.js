import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),SITE="https://eltonsandre.github.io";
const plugins=JSON.parse(await fs.readFile(path.join(ROOT,"data/plugins.json"),"utf8"));
let history={snapshots:[]};try{history=JSON.parse(await fs.readFile(path.join(ROOT,"data/history.json"),"utf8"))}catch{}
const categories={18622:"Spring & Frameworks",23564:"Spring & Frameworks",22284:"Messaging & Streaming",23999:"Databases",19360:"Databases",19027:"Project Generators",23687:"Project Generators",26970:"Project Generators",24568:"Project Generators"};
const slug=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const plain=s=>String(s??"").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/\s+/g," ").trim();
function safeDescription(html){
 let source=String(html??"").replace(/<!--[\\s\\S]*?-->/g,"");
 source=source.replace(/<(script|style|iframe|object|embed|form)\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>/gi,"");
 const allowed=new Set(["p","h2","h3","h4","ul","ol","li","strong","b","em","i","code","pre","a","blockquote","br","hr","img","span","div"]);
 return source.replace(/<\\/?([a-z0-9]+)\\b([^>]*)>/gi,function(match,tag,attrs){
  const name=tag.toLowerCase(),closing=match.startsWith("</");
  if(!allowed.has(name))return "";
  if(closing)return ["br","hr","img"].includes(name)?"":"</"+name+">";
  if(name==="a"){
   const m=attrs.match(/href=["']([^"']+)["']/i),href=m&&m[1];
   return href&&/^https:\\/\\//i.test(href)?'<a href="'+esc(href)+'" target="_blank" rel="nofollow noopener noreferrer">':"";
  }
  if(name==="img"){
   const m=attrs.match(/src=["']([^"']+)["']/i),a=attrs.match(/alt=["']([^"']*)["']/i),src=m&&m[1],alt=a&&a[1]||"";
   return src&&/^https:\\/\\//i.test(src)?'<img src="'+esc(src)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async">':"";
  }
  if(name==="br"||name==="hr")return "<"+name+">";
  return "<"+name+">";
 });
}
const fmt=n=>Number.isFinite(Number(n))?new Intl.NumberFormat("pt-BR").format(Number(n)):"Não informado";
function status(p){if(!p.lastUpdatedAt)return["Atualização não informada","unknown","A API não forneceu a data da última versão."];const days=(Date.now()-new Date(p.lastUpdatedAt).getTime())/86400000;if(!Number.isFinite(days)||days<0)return["Atualização não informada","unknown","Não foi possível validar a data da última versão."];if(days<=180)return["Mantido recentemente","active","Última versão publicada há menos de 6 meses."];if(days<=365)return["Atenção à manutenção","warning","Última versão publicada entre 6 e 12 meses atrás."];return["Sem atualização recente","stale","Última versão publicada há mais de 12 meses."];}
function page(p){
 const name=esc(p.name),description=plain(p.description),short=description.slice(0,300),slugName=slug(p.name),url=SITE+"/plugins/"+slugName+"/",state=status(p);
 const rows=(history.snapshots||[]).map(s=>({date:s.date,...(s.plugins||{})[String(p.id)]})).filter(s=>s.date&&(s.downloads!=null||s.rating!=null)).map(s=>({date:s.date,downloads:s.downloads??null,rating:s.rating??null}));
 const schema={"@context":"https://schema.org","@type":"SoftwareApplication",name:p.name,applicationCategory:"DeveloperApplication",operatingSystem:"JetBrains IDEs",description:short,url:url,downloadUrl:p.url,softwareVersion:p.version||undefined,aggregateRating:p.rating!=null?{"@type":"AggregateRating",ratingValue:p.rating,bestRating:5,worstRating:1,ratingCount:p.ratingVotes||undefined}:undefined,author:{"@type":"Person",name:"Elton S. André",url:SITE}};
 const icon=p.icon?"../../"+p.icon.replace(/^\.\//,""):"";
 let h='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
 h+='<title>'+name+' para IntelliJ IDEA | Elton S. André</title><meta name="description" content="'+esc(short)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+url+'">';
 h+='<meta property="og:type" content="website"><meta property="og:title" content="'+name+' para IntelliJ IDEA"><meta property="og:description" content="'+esc(short)+'"><meta property="og:url" content="'+url+'"><meta name="twitter:card" content="summary"><link rel="stylesheet" href="../../assets/site.css">';
 h+='<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,"\\u003c")+'</script></head><body><main class="shell detail-shell"><a class="back-link" href="../../">← Todos os plugins</a><header class="detail-hero">';
 if(icon)h+='<img class="detail-icon" src="'+esc(icon)+'" alt="" width="72" height="72">';
 h+='<div><p class="eyebrow">'+esc(categories[p.id]||"JetBrains Plugin")+'</p><h1>'+name+'</h1><p class="lead">'+esc(short)+'</p></div></header>';
 h+='<section class="metric-grid"><div class="metric"><span>Versão</span><strong>'+esc(p.version||"Não informada")+'</strong></div><div class="metric"><span>Downloads</span><strong>'+fmt(p.downloads)+'</strong></div><div class="metric"><span>Avaliação</span><strong>'+(p.rating!=null?"★ "+Number(p.rating).toFixed(2)+" / 5":"Sem avaliações")+'</strong><small>'+(p.ratingVotes!=null?fmt(p.ratingVotes)+" votos":"Votos indisponíveis")+'</small></div><div class="metric"><span>Última atualização</span><strong>'+esc(p.lastUpdatedAt?new Date(p.lastUpdatedAt).toLocaleDateString("pt-BR"):"Não informada")+'</strong></div></section>';
 h+='<section class="health-card health-'+state[1]+'"><strong>'+state[0]+'</strong><p>'+state[2]+'</p></section><section class="content-section"><h2>Sobre o plugin</h2><div class="description-content">'+safeDescription(p.description)+'</div></section>';
 h+='<section class="content-section"><h2>Evolução das métricas</h2><p class="muted">Histórico coletado automaticamente. Os registros começam a partir da ativação deste recurso.</p><div class="history-grid"><div><h3>Downloads</h3><svg id="downloads-chart" role="img" aria-label="Histórico de downloads"></svg></div><div><h3>Avaliação</h3><svg id="rating-chart" role="img" aria-label="Histórico de avaliação"></svg></div></div><p id="history-empty" class="muted"></p></section>';
 h+='<div class="detail-actions"><a class="primary-link" href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">Abrir no JetBrains Marketplace ↗</a><a class="secondary-link" href="https://plugins.jetbrains.com/vendor/eltonsandre" target="_blank" rel="noopener noreferrer">Perfil do desenvolvedor</a></div><footer class="footer">Dados sincronizados com JetBrains Marketplace · <a href="../../">Catálogo de plugins</a></footer></main>';
 h+='<script>window.PLUGIN_HISTORY='+JSON.stringify(rows).replace(/</g,"\\u003c")+';</script><script src="../../assets/detail.js" defer></script></body></html>';return h;
}
await fs.mkdir(path.join(ROOT,"plugins"),{recursive:true});
for(const p of plugins){const dir=path.join(ROOT,"plugins",slug(p.name));await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,"index.html"),page(p));}
const urls=plugins.map(p=>"  <url><loc>"+SITE+"/plugins/"+slug(p.name)+"/</loc></url>").join("\n");
await fs.writeFile(path.join(ROOT,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>'+SITE+'/</loc></url>\n'+urls+'\n</urlset>\n');
await fs.writeFile(path.join(ROOT,"robots.txt"),"User-agent: *\nAllow: /\nSitemap: "+SITE+"/sitemap.xml\n");
console.log("Generated "+plugins.length+" SEO pages, sitemap.xml and robots.txt.");

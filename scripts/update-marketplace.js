import fs from "node:fs/promises";
const DATA_FILE=new URL("../data/plugins.json",import.meta.url),HISTORY_FILE=new URL("../data/history.json",import.meta.url),BASE="https://plugins.jetbrains.com/api";
async function getJson(path){const r=await fetch(BASE+path,{headers:{accept:"application/json","user-agent":"eltonsandre.github.io marketplace sync"},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error("HTTP "+r.status+" for "+path);return r.json();}
function nonEmpty(v){return typeof v==="string"?v.trim().length>0:v!==null&&v!==undefined;}
function iconUrl(v,id){if(typeof v!=="string"||!v.trim())return "https://plugins.jetbrains.com/api/icon?pluginId="+id;if(v.startsWith("//"))return "https:"+v;if(v.startsWith("/"))return "https://plugins.jetbrains.com"+v;return v;}
function parseDate(value){
 if(value===null||value===undefined||value==="")return null;
 let date;
 if(typeof value==="number"||(typeof value==="string"&&/^\\d{10,13}$/.test(value))){const n=Number(value);date=new Date(n<1000000000000?n*1000:n);}
 else date=new Date(value);
 return Number.isNaN(date.getTime())||date.getUTCFullYear()<2000||date.getUTCFullYear()>2100?null:date.toISOString();
}
function updateDate(u){
 if(!u||typeof u!=="object")return null;
 for(const k of ["updateDate","updatedAt","lastUpdatedAt","lastUpdateDate","date","dateTime","cdate","createdAt"]){const parsed=parseDate(u[k]);if(parsed)return parsed;}
 return null;
}
async function syncPlugin(p){const updated={...p};delete updated.lastSyncedAt;
 try{const d=await getJson("/plugins/"+p.id);for(const f of ["name","description","downloads"])if(nonEmpty(d[f]))updated[f]=d[f];const metadataDate=parseDate(d.updatedAt??d.updateDate??d.lastUpdatedAt??d.lastUpdateDate);if(metadataDate)updated.lastUpdatedAt=metadataDate;updated.icon=nonEmpty(d.icon)?iconUrl(d.icon,p.id):iconUrl(p.icon,p.id);}catch(e){console.warn("[plugin "+p.id+"] metadata unavailable:",e.message);}
 try{const u=await getJson("/plugins/"+p.id+"/updates?size=1&page=0"),latest=Array.isArray(u)?u[0]:u?.content?.[0]??u?.updates?.[0]??u?.[0];if(latest&&nonEmpty(latest.version))updated.version=latest.version;const dt=updateDate(latest);if(dt)updated.lastUpdatedAt=dt;}catch(e){console.warn("[plugin "+p.id+"] version unavailable:",e.message);}
 delete updated.rating;delete updated.ratingVotes;
 try{const r=await getJson("/plugins/"+p.id+"/rating"),votes=r?.votes,mean=Number(r?.meanRating??r?.meanVote);if(votes&&typeof votes==="object"&&Number.isFinite(mean)){let n=0,sum=0;for(const [s,c0] of Object.entries(votes)){const star=Number(s),c=Number(c0);if(Number.isInteger(star)&&star>=1&&star<=5&&Number.isFinite(c)&&c>0){n+=c;sum+=star*c;}}if(n>0){updated.rating=Number(((sum+2*mean)/(n+2)).toFixed(2));updated.ratingVotes=n;}}}catch(e){console.warn("[plugin "+p.id+"] rating unavailable:",e.message);}
 return updated;}
function snapshot(ps,date){const values={};for(const p of ps)values[String(p.id)]={name:p.name,downloads:Number.isFinite(Number(p.downloads))?Number(p.downloads):null,rating:Number.isFinite(Number(p.rating))?Number(p.rating):null,ratingVotes:Number.isFinite(Number(p.ratingVotes))?Number(p.ratingVotes):null,version:p.version??null};return{date,plugins:values};}
const plugins=JSON.parse(await fs.readFile(DATA_FILE,"utf8")),synced=[];for(const p of plugins)synced.push(await syncPlugin(p));await fs.writeFile(DATA_FILE,JSON.stringify(synced,null,2)+"\n");
let history={snapshots:[]};try{history=JSON.parse(await fs.readFile(HISTORY_FILE,"utf8"));}catch(e){if(e.code!=="ENOENT")throw e;}if(!Array.isArray(history.snapshots))history.snapshots=[];
const today=new Date().toISOString().slice(0,10),snap=snapshot(synced,today),i=history.snapshots.findIndex(s=>s.date===today);if(i>=0)history.snapshots[i]=snap;else history.snapshots.push(snap);history.snapshots.sort((a,b)=>a.date.localeCompare(b.date));history.snapshots=history.snapshots.slice(-365);await fs.writeFile(HISTORY_FILE,JSON.stringify(history,null,2)+"\n");
console.log("Marketplace sync finished: "+synced.length+" plugins; "+history.snapshots.length+" history snapshots.");

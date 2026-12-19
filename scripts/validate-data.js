import fs from "node:fs/promises";
const plugins=JSON.parse(await fs.readFile(new URL("../data/plugins.json",import.meta.url),"utf8"));
const errors=[],ids=new Set();
if(!Array.isArray(plugins)||!plugins.length)errors.push("plugins.json deve conter uma lista não vazia.");
for(const p of plugins){
 const id=Number(p.id);
 if(!Number.isInteger(id)||id<=0)errors.push("ID inválido: "+p.id);
 if(ids.has(id))errors.push("ID duplicado: "+id);ids.add(id);
 if(!p.name||typeof p.name!=="string")errors.push("Plugin "+id+": nome ausente.");
 if(typeof p.description!=="string"||!p.description.trim())errors.push("Plugin "+id+": descrição ausente.");
 if(typeof p.url!=="string"||!p.url.startsWith("https://plugins.jetbrains.com/plugin/"))errors.push("Plugin "+id+": URL Marketplace inválida.");
 if(p.rating!==undefined&&(!Number.isFinite(Number(p.rating))||Number(p.rating)<0||Number(p.rating)>5))errors.push("Plugin "+id+": avaliação fora de 0–5.");
 if(p.ratingVotes!==undefined&&(!Number.isInteger(Number(p.ratingVotes))||Number(p.ratingVotes)<0))errors.push("Plugin "+id+": quantidade de votos inválida.");
 if(p.downloads!==undefined&&(!Number.isFinite(Number(p.downloads))||Number(p.downloads)<0))errors.push("Plugin "+id+": downloads inválidos.");
 if(p.icon&&!String(p.icon).startsWith("./assets/plugin-icons/"))errors.push("Plugin "+id+": ícone não aponta para arquivo local.");
}
if(errors.length)throw new Error("Validação do catálogo falhou:\n"+errors.join("\n"));
console.log("Catálogo validado: "+plugins.length+" plugins.");

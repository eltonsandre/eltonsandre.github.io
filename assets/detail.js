(() => {
 const rows=Array.isArray(window.PLUGIN_HISTORY)?window.PLUGIN_HISTORY:[];
 const empty=document.getElementById("history-empty");
 function draw(id,key){
  const svg=document.getElementById(id),values=rows.filter(r=>Number.isFinite(Number(r[key]))).map(r=>({date:r.date,value:Number(r[key])}));
  if(!svg||values.length<2)return false;
  const w=560,h=180,l=42,r=12,t=16,b=28,min=Math.min(...values.map(v=>v.value)),max=Math.max(...values.map(v=>v.value)),spread=max-min||1;
  const x=i=>l+i*(w-l-r)/(values.length-1),y=v=>h-b-(v-min)*(h-t-b)/spread;
  const ns="http://www.w3.org/2000/svg",line=document.createElementNS(ns,"polyline");
  line.setAttribute("points",values.map((v,i)=>x(i)+","+y(v.value)).join(" "));line.setAttribute("fill","none");line.setAttribute("stroke",key==="rating"?"#79c99a":"#8ab4ff");line.setAttribute("stroke-width","3");svg.setAttribute("viewBox","0 0 "+w+" "+h);svg.append(line);
  [values[0].date,values[values.length-1].date].forEach((v,i)=>{const label=document.createElementNS(ns,"text");label.setAttribute("x",i? w-r:l);label.setAttribute("y",h-4);label.textContent=v;svg.append(label)});
  const top=document.createElementNS(ns,"text");top.setAttribute("x",l);top.setAttribute("y",t);top.textContent=max.toLocaleString("pt-BR");svg.append(top);return true;
 }
 const a=draw("downloads-chart","downloads"),b=draw("rating-chart","rating");
 if(empty)empty.textContent=a||b?"Histórico diário disponível desde a ativação deste recurso.":"O histórico está sendo formado. Os primeiros pontos aparecerão após novas sincronizações diárias.";
})();
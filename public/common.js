const $=s=>document.querySelector(s),MED=["🥇","🥈","🥉"];
function h(t,a,...k){const e=document.createElement(t);for(const x in a||{}){if(x==="on")for(const y in a.on)e.addEventListener(y,a.on[y]);else e.setAttribute(x,a[x])}for(const c of k.flat())if(c!=null)e.append(c);return e}
const api=(p,b)=>fetch("/api/"+p,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)}).then(r=>r.json().then(j=>({ok:r.ok,...j})),()=>({ok:false,error:"Server non raggiungibile"}));
const live=(cb,q="")=>{const es=new EventSource("/events"+q);es.onmessage=e=>cb(JSON.parse(e.data));return es};
const bar=(n,m)=>h("div",{class:"bar"},h("i",{style:"width:"+(m?n/m*100:0)+"%"}));
const av=(name,on,i1,i0)=>h("div",{class:"av"+(on?" on":"")},h("b",{},on?i1:i0),h("span",{},name));
if(!matchMedia("(prefers-reduced-motion:reduce)").matches)for(let i=0;i<14;i++)document.body.append(h("div",{class:"fl",style:"left:"+(i*7+3)+"%;font-size:"+(12+i%4*5)+"px;animation-duration:"+(9+i%5*3)+"s;animation-delay:-"+i*1.7+"s"},"❄"));

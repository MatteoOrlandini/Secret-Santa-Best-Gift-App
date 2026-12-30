// Secret Santa – server senza dipendenze. Avvio: node server.js
const http=require("http"),fs=require("fs"),path=require("path"),os=require("os");
const PORT=+process.env.PORT||3000,PIN=process.env.PIN||"1234";
const FILE=path.join(__dirname,"data.json"),PUB=path.join(__dirname,"public");
const CATS=[["orig","Originalità","💡"],["fun","Divertente","😂"],["tema","A tema","🎯"],["util","Utilità","🛠️"],["conf","Confezione","🎀"],["sorp","Effetto sorpresa","🎉"]];
let S={participants:[],votes:{},started:false,forced:false,wifi:null};
try{S={...S,...JSON.parse(fs.readFileSync(FILE,"utf8"))}}catch{}
const clients=new Map();
const rk=u=>/\/\/192\.168\./.test(u)?0:/\/\/10\./.test(u)?1:/\/\/172\.(1[6-9]|2\d|3[01])\./.test(u)?2:3;
const urls=()=>Object.values(os.networkInterfaces()).flat().filter(i=>i&&(i.family==="IPv4"||i.family===4)&&!i.internal).map(i=>`http://${i.address}:${PORT}`).sort((a,b)=>rk(a)-rk(b));
const phase=()=>{const P=S.participants;if(P.length<2)return"setup";if(S.forced||P.every(p=>S.votes[p.id]))return"results";if(S.started||P.every(p=>p.joined))return"voting";return"lobby"};
function state(tv){const P=S.participants,ph=phase();
 const o={phase:ph,cats:CATS,urls:urls(),participants:P.map(p=>({id:p.id,name:p.name,joined:!!p.joined,voted:!!S.votes[p.id]}))};
 if(ph==="results")o.ranking=P.map(p=>{const cat={};let tot=0;
  for(const[k]of CATS){let s=0;for(const v in S.votes){const x=v!==p.id&&S.votes[v][p.id]&&S.votes[v][p.id][k];if(x)s+=x}cat[k]=s;tot+=s}
  return{id:p.id,name:p.name,cat,tot}}).sort((a,b)=>b.tot-a.tot||a.name.localeCompare(b.name));
 if(tv&&S.wifi&&S.wifi.ssid){const e=s=>String(s).replace(/([\\;,:"])/g,"\\$1");o.wifiName=S.wifi.ssid;o.wifi=S.wifi.pass?`WIFI:T:WPA;S:${e(S.wifi.ssid)};P:${e(S.wifi.pass)};;`:`WIFI:T:nopass;S:${e(S.wifi.ssid)};;`}
 return o}
const commit=()=>{fs.writeFileSync(FILE,JSON.stringify(S,null,1));for(const[c,tv]of clients)c.write(`data: ${JSON.stringify(state(tv))}\n\n`)};
const body=r=>new Promise(ok=>{let b="";r.on("data",c=>{b+=c;if(b.length>1e5)r.destroy()});r.on("end",()=>{try{ok(JSON.parse(b||"{}"))}catch{ok({})}})});
const TYPES={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://x"),j=(c,o)=>{res.writeHead(c,{"content-type":"application/json"});res.end(JSON.stringify(o))};
 if(u.pathname==="/events"){res.writeHead(200,{"content-type":"text/event-stream","cache-control":"no-cache",connection:"keep-alive"});const tv=u.searchParams.has("tv");res.write(`data: ${JSON.stringify(state(tv))}\n\n`);clients.set(res,tv);req.on("close",()=>clients.delete(res));return}
 if(u.pathname==="/api/state")return j(200,state(u.searchParams.has("tv")));
 if(req.method==="POST"&&u.pathname.startsWith("/api/")){
  const b=await body(req),P=S.participants,p=P.find(x=>x.id===b.id),ok=()=>{commit();j(200,{ok:true,state:state()})};
  switch(u.pathname){
  case"/api/join":
   if(!p)return j(404,{error:"Nome non trovato"});
   if(p.joined)return j(409,{error:"Questo nome è già stato scelto"});
   p.joined=true;return ok();
  case"/api/vote":{
   if(!p||!p.joined)return j(404,{error:"Non sei registrato"});
   if(phase()!=="voting")return j(409,{error:"Le votazioni non sono aperte"});
   if(S.votes[p.id])return j(409,{error:"Hai già votato"});
   const sc=b.scores||{},clean={};
   for(const o of P.filter(x=>x.id!==p.id)){clean[o.id]={};for(const[k]of CATS){const n=sc[o.id]&&sc[o.id][k];if(!Number.isInteger(n)||n<0||n>10)return j(400,{error:"Voti incompleti o non validi"});clean[o.id][k]=n}}
   S.votes[p.id]=clean;return ok()}
  case"/api/admin":{
   if(b.pin!==PIN)return j(403,{error:"PIN errato"});
   if(b.action==="add"){const n=String(b.name||"").trim().slice(0,40);
    if(!n||P.some(x=>x.name.toLowerCase()===n.toLowerCase()))return j(400,{error:"Nome vuoto o già presente"});
    P.push({id:Math.random().toString(36).slice(2,8),name:n,joined:false})}
   else if(b.action==="remove"){S.participants=P.filter(x=>x.id!==b.id);delete S.votes[b.id]}
   else if(b.action==="free"&&p){p.joined=false;delete S.votes[p.id]}
   else if(b.action==="start")S.started=true;
   else if(b.action==="results")S.forced=true;
   else if(b.action==="reset"){S.votes={};S.started=false;S.forced=false}
   else if(b.action==="wifi")S.wifi={ssid:String(b.ssid||"").trim().slice(0,32),pass:String(b.pass||"").slice(0,63)};
   else if(b.action==="resetall")S={participants:[],votes:{},started:false,forced:false,wifi:S.wifi};
   return ok()}}
  return j(404,{error:"?"})}
 const f=u.pathname==="/"?"index.html":u.pathname==="/tv"?"tv.html":u.pathname.slice(1);
 const fp=path.join(PUB,path.normalize(f));
 if(!fp.startsWith(PUB+path.sep)||!TYPES[path.extname(fp)]||!fs.existsSync(fp)){res.writeHead(404);return res.end("404")}
 res.writeHead(200,{"content-type":TYPES[path.extname(fp)]});res.end(fs.readFileSync(fp))
}).listen(PORT,"0.0.0.0",()=>{
 console.log(`\n🎁 Secret Santa attivo\n  Telefoni: ${urls().join("  ")||"http://localhost:"+PORT}\n  TV:       ${(urls()[0]||"http://localhost:"+PORT)}/tv\n  Admin:    ${(urls()[0]||"http://localhost:"+PORT)}/tv?admin  (PIN: ${PIN})\n`);
 setInterval(()=>clients.forEach((tv,c)=>c.write(":\n\n")),25000)});

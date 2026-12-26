// Local, disposable sales API for UI development. No DB or external network.
import http from "node:http";
const port = 5055;
let nextId = 100;
let cons = [{id:1,title:"NärCon Vinter (test)"}];
const examples = [
  ["Cat Sticker",30,"Swish","T"],
  ["Paw Keychain",89,"Kort","M"],
  ["Art Print",120,"Swish","T-M"],
  ["Bunny Sticker",35,"Kontant","T"],
  ["Star Keychain",99,"Kort","M"],
  ["Forest Print",150,"Swish, Kort","T-M"],
  ["Little Frog",50,"Kontant","M"],
  ["Moon Charm",85,"Swish","T"],
  ["Sticker Pack",70,"Kort","T-M"],
  ["Flower Pin",60,"Kontant","M"],
  ["Mystery Bag",100,"Swish","T"],
  ["Star Print",125,"Kort","T-M"],
];
let active = examples.map(([product,price,payment,maker], i) => ({id:i+1,product,price,payment,maker,conid:1,created_at:new Date().toISOString()}));
let stored = [
  ...examples.slice(0,6).map(([product,price,payment,maker],i)=>({id:40+i,conId:2,title:"NärCon Sommar",date:"2026-07-25",end_date:"2026-07-26",product,price,payment,maker})),
  ...examples.slice(6).map(([product,price,payment,maker],i)=>({id:50+i,conId:3,title:"Artist Alley Stockholm",date:"2025-11-01",end_date:"2025-11-02",product,price,payment,maker})),
];
const group = () => [...new Map(stored.map(s=>[s.conId,{conId:s.conId,title:s.title,date:s.date,end_date:s.end_date}])).values()].sort((a,b)=>b.date.localeCompare(a.date));
const readBody = async req => { let data=""; for await (const chunk of req) data+=chunk; return JSON.parse(data || "{}"); };
const server = http.createServer(async (req,res)=>{
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Headers","Content-Type");
  res.setHeader("Access-Control-Allow-Methods","GET,POST,DELETE,OPTIONS");
  res.setHeader("Content-Type","application/json");
  const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
  if(req.method==="OPTIONS"){res.statusCode=204;return res.end();}
  const url = new URL(req.url,"http://localhost");
  const path=url.pathname;
  try {
    if(req.method==="GET"&&path==="/api/cons/active")return reply(200,cons);
    if(req.method==="POST"&&path==="/api/cons"){const {title}=await readBody(req);const id=nextId++;cons.push({id,title});return reply(201,{conId:id});}
    if(req.method==="GET"&&path==="/api/products"){const id=url.searchParams.get("conId");return reply(200,id?active.filter(s=>String(s.conid)===id):active);}
    if(req.method==="POST"&&path==="/api/products"){const {product,price,payment,maker,conId}=await readBody(req);const id=nextId++;active.push({id,product,price,payment,maker,conid:conId,created_at:new Date().toISOString()});return reply(201,{productId:id});}
    if(req.method==="DELETE"&&/^\/api\/products\/\d+$/.test(path)){const id=Number(path.split("/").at(-1));active=active.filter(s=>s.id!==id);return reply(200,{message:"Deleted"});}
    if(req.method==="GET"&&path==="/api/stored_products")return reply(200,stored);
    if(req.method==="GET"&&path==="/api/stored_products/recent")return reply(200,group().slice(0,3));
    if(req.method==="GET"&&/^\/api\/stored_products\/top-products\/\d+$/.test(path)){const id=Number(path.split("/").at(-1));const counts={};for(const item of stored.filter(s=>s.conId===id))counts[item.product]=(counts[item.product]||0)+1;return reply(200,Object.entries(counts).map(([product,total_sold])=>({product,total_sold})).sort((a,b)=>b.total_sold-a.total_sold).slice(0,5));}
    if(req.method==="GET"&&/^\/api\/stored_products\/\d+$/.test(path)){const id=Number(path.split("/").at(-1));return reply(200,stored.filter(s=>s.conId===id));}
    if(req.method==="POST"&&path==="/api/stored_products/store"){
      const {conId,conTitle,conDate,products}=await readBody(req);
      const selected=products.map(p=>active.find(s=>s.id===Number(p.productId)));
      if(selected.some(s=>!s))return reply(404,{error:"Missing product"});
      stored.push(...selected.map(s=>({...s,conId:Number(conId),title:conTitle,date:conDate,end_date:conDate,id:nextId++})));
      active=[]; cons=cons.filter(c=>c.id!==Number(conId));return reply(201,{message:"Stored"});
    }
    return reply(404,{error:"Demo endpoint not available"});
  }catch(error){return reply(500,{error:error.message});}
});
server.listen(port,"127.0.0.1",()=>console.log(`Pawsisters demo API på http://localhost:${port} (testdata i minnet)`));

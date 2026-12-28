// Lokal testserver på port 5055. All exempeldata återställs vid omstart.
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
const today = new Date();
const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
const weekDate = (offset) => {
  const date = new Date(monday);
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
};
// Exempel för kalender och checklista, räknat från veckans måndag.
let events = [
  {id: 23,date:weekDate(9),title:"Packa inför konventet",description:"Kontrollera packlistan."},
  {id: 20,date:weekDate(1),title:"Förbereda Artist Alley",description:"Packa produkter, prislappar och material."},
  {id: 21,date:weekDate(4),title:"Pawsisters planering",description:"Gå igenom produkter inför nästa konvent."},
  {id: 22,date:weekDate(5),title:"Artist Alley (test)",description:"Förbered bordet och glöm inte betalningsskyltarna."},
];
let tasks = [
  {task_id:30,assignee:"T",date:weekDate(1),task:"Packa stickers",completed:true},
  {task_id:31,assignee:"M",date:weekDate(1),task:"Skriv ut prislappar",completed:false},
  {task_id:32,assignee:"T-M",date:weekDate(5),task:"Ta med Swish-skylt",completed:false},
  {task_id:33,date:weekDate(5),task:"Packa displayställ",completed:false},
];
// Exempelprodukter för lagersidan.
let inventory = [
  ["Cat Sticker",30,24,"Stickers","T"],
  ["Bunny Sticker",35,4,"Stickers","T"],
  ["Paw Keychain",89,12,"Övrigt","M"],
  ["Star Keychain",99,0,"Övrigt","M"],
  ["Little Frog",50,3,"Virkat","M"],
  ["Moon Charm",85,8,"Övrigt","T"],
  ["Flower Pin",60,17,"Pins","M"],
  ["Sticker Pack",70,22,"Stickers","T+M"],
  ["Forest Print",150,6,"Övrigt","T+M"],
  ["Art Print",120,15,"Övrigt","T+M"],
  ["Star Print",125,2,"Övrigt","T+M"],
  ["Crochet Cat",150,8,"Virkat","T"],
  ["Mystery Bag",100,5,"Övrigt","T"],
  ["Strawberry Pin",55,19,"Pins","M"],
].map(([name,price,quantity,category,maker],index)=>({id:60+index,name,price,quantity,category,maker,image:""}));
async function readMultipart(req) {
  const buffers=[];
  let bytes=0;
  for await (const chunk of req) {
    bytes+=chunk.length;
    if(bytes>12*1024*1024)throw new Error("Demo upload is too large");
    buffers.push(chunk);
  }
  return new Request("http://localhost/inventory",{method:"POST",headers:{"Content-Type":req.headers["content-type"]},body:Buffer.concat(buffers)}).formData();
}
const group = () => [...new Map(stored.map(s=>[s.conId,{conId:s.conId,title:s.title,date:s.date,end_date:s.end_date}])).values()].sort((a,b)=>b.date.localeCompare(a.date));
const readBody = async req => { let data=""; for await (const chunk of req) data+=chunk; return JSON.parse(data || "{}"); };
const server = http.createServer(async (req,res)=>{
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Headers","Content-Type");
  res.setHeader("Access-Control-Allow-Methods","GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Content-Type","application/json");
  const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
  if(req.method==="OPTIONS"){res.statusCode=204;return res.end();}
  const url = new URL(req.url,"http://localhost");
  const path=url.pathname;
  try {
    if(req.method==="GET"&&path==="/api/cons/active")return reply(200,cons);
    if(req.method==="POST"&&path==="/api/cons"){const {title}=await readBody(req);const id=nextId++;cons.push({id,title});return reply(201,{conId:id});}
    if(req.method==="GET"&&path==="/api/products"){const id=url.searchParams.get("conId");return reply(200,id?active.filter(s=>String(s.conid)===id):active);}
    if(req.method==="POST"&&path==="/api/products"){
      const {product,price,payment,maker,conId,inventoryId}=await readBody(req);
      const fromInventory=inventoryId!==undefined&&inventoryId!==null;
      if(!product||!price||!payment||!maker)return reply(400,{error:"Missing required fields"});
      if(fromInventory&&(!["number","string"].includes(typeof inventoryId)||!/^\d+$/.test(String(inventoryId))||!Number.isSafeInteger(Number(inventoryId))||Number(inventoryId)<=0||Number(inventoryId)>2147483647||typeof product!=="string"||!product.trim()))return reply(400,{error:"Ogiltig lagerprodukt"});
      if(conId&&!cons.some(c=>String(c.id)===String(conId)))return reply(409,{error:"Convention is no longer active"});
      let saleProduct=product;
      if(fromInventory){
        const selected=inventory.find(item=>item.id===Number(inventoryId)&&item.quantity>0&&item.name.trim().toLowerCase()===product.trim().toLowerCase());
        if(!selected)return reply(409,{code:"INVENTORY_UNAVAILABLE",error:"Produkten har ändrats eller är slut i lager"});
        selected.quantity--;
        saleProduct=selected.name;
      }else{
        const name=typeof product==="string"?product:product?.name;
        if(name)inventory=inventory.map(item=>item.name.trim().toLowerCase()===name.trim().toLowerCase()&&item.quantity>0?{...item,quantity:item.quantity-1}:item);
      }
      const id=nextId++;
      active.push({id,product:saleProduct,price,payment,maker,conid:conId,created_at:new Date().toISOString()});
      return reply(201,{productId:id});
    }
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
    // Kalendern använder samma adresser som server/routes/calendar.js.
    if (req.method === "GET" && path === "/api/calendar/upcoming") {
      const start = url.searchParams.get("start");
      return reply(200, events.filter(event => event.date >= start)
        .sort((a,b) => a.date.localeCompare(b.date) || a.id-b.id).slice(0,3));
    }
    if (req.method === "PUT" && /^\/api\/calendar\/events\/\d+$/.test(path)) {
      const event = events.find(item => item.id === Number(path.split("/").at(-1)));
      if (!event) return reply(404, {error:"Eventet saknas"});
      const { date, title, description = "" } = await readBody(req);
      if (!date || !title?.trim()) return reply(400, {error:"Kontrollera datum och namn"});
      Object.assign(event, {date, title:title.trim(), description:description.trim()});
      return reply(200, event);
    }
    if(req.method==="GET"&&path==="/api/calendar/events"){
      const start=url.searchParams.get("start"),end=url.searchParams.get("end");
      if(!start||!end)return reply(400,{err:"Missing date range"});
      return reply(200,events.filter(event=>event.date>=start&&event.date<=end).sort((a,b)=>a.date.localeCompare(b.date)));
    }
    if(req.method==="GET"&&path==="/api/calendar/monthly-note")return reply(200,[]);
    if(req.method==="GET"&&path==="/api/calendar/details"){
      const date=url.searchParams.get("date");
      const matches=events.filter(event=>event.date===date);
      return matches.length?reply(200,matches):reply(400,{message:"No events for this date."});
    }
    if(req.method==="POST"&&path==="/api/calendar/events"){
      const {date,title,description}=await readBody(req);
      if(!date||!title)return reply(400,{err:"Missing required fields: date and title"});
      events.push({id:nextId++,date,title,description});return reply(201,{message:"Event created!"});
    }
    if(req.method==="DELETE"&&/^\/api\/calendar\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1));events=events.filter(event=>event.id!==id);return reply(200,{message:"Borttagning lyckad!"});
    }
    if(req.method==="GET"&&/^\/api\/tasks\/\d{4}-\d{2}-\d{2}$/.test(path)){
      const date=path.split("/").at(-1);return reply(200,{task:tasks.filter(task=>task.date===date)});
    }
    if(req.method==="POST"&&path==="/api/tasks"){
      const {date,task,assignee=null}=await readBody(req);
      if(!date||!task)return reply(400,{error:"Missing required fields"});
      const item={task_id:nextId++,date,task,assignee,completed:false};tasks.push(item);return reply(200,{message:"Uppgift sparad",task:item});
    }
    if(req.method==="PUT"&&/^\/api\/tasks\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1)),{completed,assignee}=await readBody(req);
      const item=tasks.find(task=>task.task_id===id);
      if(!item)return reply(404,{error:"Task not found"});
      if (assignee !== undefined) {
        if (![null,"T","M","T-M"].includes(assignee)) return reply(400,{error:"Ogiltig ansvarig"});
        item.assignee = assignee;
      } else item.completed = completed;
      return reply(200,{task:item});
    }
    if(req.method==="DELETE"&&path.startsWith("/api/tasks/date/")){
      const date=path.split("/").at(-1);tasks=tasks.filter(task=>task.date!==date);return reply(200,{task:[]});
    }
    if(req.method==="DELETE"&&/^\/api\/tasks\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1));tasks=tasks.filter(task=>task.task_id!==id);return reply(200,{task:[]});
    }
    if(req.method==="GET"&&path==="/api/inventory")return reply(200,inventory);
    if(req.method==="POST"&&path==="/api/inventory"){
      const form=await readMultipart(req);
      const name=String(form.get("name")||"").trim(),category=String(form.get("category")||""),maker=String(form.get("maker")||"");
      const price=Number(form.get("price")),quantity=Number(form.get("quantity"));
      const file=form.get("image");
      if(!name||!category||!maker||!form.get("price")||!form.get("quantity")||!Number.isFinite(price)||price<0||!Number.isInteger(quantity)||quantity<0||!file||typeof file.arrayBuffer!=="function"||!["image/jpeg","image/png"].includes(file.type))return reply(400,{error:"Missing or invalid inventory fields"});
      const image="data:"+file.type+";base64,"+Buffer.from(await file.arrayBuffer()).toString("base64");
      const product={id:nextId++,name,price,quantity,category,maker,image};
      inventory.push(product);
      return reply(201,{message:"Produkt är sparad",product,image});
    }
    // Demoläget följer samma kontrakt som det riktiga lager-API:et.
    if(req.method==="POST"&&/^\/api\/inventory\/\d+\/adjust-stock$/.test(path)){
      const id=Number(path.split("/").at(-2)),{delta}=await readBody(req);
      if(!Number.isInteger(delta)||delta===0||Math.abs(delta)>2147483647)return reply(400,{error:"Ogiltig saldoändring"});
      const product=inventory.find(item=>item.id===id);
      if(!product||product.quantity+delta<0||product.quantity+delta>2147483647)return reply(409,{error:"Saldot har ändrats eller produkten saknas"});
      product.quantity+=delta;
      return reply(200,{product});
    }
    if(req.method==="PUT"&&/^\/api\/inventory\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1));
      let body, image;
      if(req.headers["content-type"]?.startsWith("multipart/form-data")){
        const form=await readMultipart(req);
        body=Object.fromEntries(form.entries());
        const file=body.image;
        delete body.image;
        if(file){
          if(typeof file.arrayBuffer!=="function"||!["image/jpeg","image/png"].includes(file.type)||file.size>10*1024*1024)return reply(400,{error:"Ogiltig bild"});
          image="data:"+file.type+";base64,"+Buffer.from(await file.arrayBuffer()).toString("base64");
        }
      } else body=await readBody(req);
      const fields={};
      for(const key of ["name","category","maker"]){
        if(body[key]===undefined)continue;
        if(typeof body[key]!=="string"||!body[key].trim()||(key==="maker"&&!["T","M","T+M","T-M"].includes(body[key].trim())))return reply(400,{error:"Ogiltig produktinformation"});
        fields[key]=body[key].trim();
      }
      if(body.price!==undefined){
        const value=String(body.price).trim().replace(",",".");
        if(!/^\d+(?:\.\d{1,2})?$/.test(value)||!Number.isFinite(Number(value)))return reply(400,{error:"Ogiltigt pris"});
        fields.price=Number(value);
      }
      const validQuantity=value=>/^\d+$/.test(String(value))&&Number(value)<=2147483647;
      if(body.quantity!==undefined){
        if(!validQuantity(body.quantity)||(body.expectedQuantity!==undefined&&!validQuantity(body.expectedQuantity)))return reply(400,{error:"Ogiltigt antal"});
        fields.quantity=Number(body.quantity);
      }
      if(image)fields.image=image;
      if(!Object.keys(fields).length)return reply(400,{error:"Inga ändringar"});
      const product=inventory.find(item=>item.id===id);
      if(!product||("quantity" in fields&&body.expectedQuantity!==undefined&&product.quantity!==Number(body.expectedQuantity)))return reply(409,{error:"Produkten eller saldot har ändrats"});
      Object.assign(product,fields);
      return reply(200,{product});
    }
    if(req.method==="DELETE"&&/^\/api\/inventory\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1));
      inventory=inventory.filter(item=>item.id!==id);
      return reply(200,{message:"Borttagning lyckades!"});
    }
    return reply(404,{error:"Demo endpoint not available"});
  }catch(error){return reply(500,{error:error.message});}
});
server.listen(port,"127.0.0.1",()=>console.log(`Pawsisters demo API på http://localhost:${port} (testdata i minnet)`));

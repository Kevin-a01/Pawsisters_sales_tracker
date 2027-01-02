// Lokal testserver på port 5055. All exempeldata återställs vid omstart.
import http from "node:http";
import expenseData from "../../server/utils/expenseData.js";
const { parseExpense, positiveInteger: expenseInteger } = expenseData;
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
  ["Paw Keychain",89,12,"Keychains","M"],
  ["Star Keychain",99,0,"Keychains","M"],
  ["Little Frog",50,3,"Plushies","M"],
  ["Moon Charm",85,8,"Övrigt","T"],
  ["Flower Pin",60,17,"Pins","M"],
  ["Sticker Pack",70,22,"Stickers","T+M"],
  ["Forest Print",150,6,"Övrigt","T+M"],
  ["Art Print",120,15,"Övrigt","T+M"],
  ["Star Print",125,2,"Övrigt","T+M"],
  ["Crochet Cat",150,8,"Virkat","T"],
  ["Mystery Bag",100,5,"Övrigt","T"],
  ["Strawberry Pin",55,19,"Övrigt","M"],
  ["Eevee Sticker",35,16,"Stickers","T",1],
  ["Vaporeon Sticker",35,4,"Stickers","T",1],
  ["Jolteon Sticker",40,0,"Stickers","T",1],
  ["Flareon Sticker",35,9,"Stickers","T",1],
  ["Bee Plushie",150,2,"Plushies","T",null,10],
].map(([name,price,quantity,category,maker,group_id=null,stock_goal=null],index)=>({id:60+index,name,price,quantity,category,maker,image:"",group_id,stock_goal}));
let inventoryGroups = [{id:1,name:"Eevee"}];
// Specialbeställningar: egen testdata, oberoende av konvent och lager.
const daysAgo = days => new Date(Date.now() - days * 86400000).toISOString();
let commissions = [
  ["Virkad katt", "Pastellrosa med en liten rosett.", 450, "T", 2, null],
  ["Personlig illustration", "En illustration med två husdjur.", 650, "M", 4, null],
  ["Matchande nyckelringar", "Två matchande nyckelringar i valfria färger.", 220, "T-M", 7, null],
  ["Specialbeställd färgvariant", "Grön och lila.", 180, "T", 20, 3],
  ["Personligt art print", "A5-format.", 350, "M", 30, 8],
].map(([title,description,price,maker,created,archived],i)=>({
  id:80+i,title,description,price,maker,created_at:daysAgo(created),
  archived_at:archived===null?null:daysAgo(archived),version:1,
}));
// Äldre commissions för att kunna prova årsfiltret oavsett när demon startas.
const demoYear = today.getFullYear();
commissions.push(
  {id:85,title:"Äldre pågående beställning",description:"Exempel från förra året.",price:125,maker:"T",created_at:new Date(demoYear-1,5,15,12).toISOString(),archived_at:null,version:1},
  {id:86,title:"Äldre lagrad beställning",description:"Exempel från ett tidigare år.",price:200,maker:"M",created_at:new Date(demoYear-2,5,15,12).toISOString(),archived_at:new Date(demoYear-2,6,1,12).toISOString(),version:1},
  {id:87,title:"Beställning över årsskiftet",description:"Skapad förra året och lagrad i år.",price:300,maker:"T-M",created_at:new Date(demoYear-1,11,15,12).toISOString(),archived_at:new Date(demoYear,0,1,0).toISOString(),version:1},
);
// En separat utgiftslista, med exempel från flera år. Ingen kontakt med Railway.
let expenses = [
  { id: 90, title: "Garn och fyllning", amount: 249.90, expense_date: "2026-12-10", maker: "T", notes: "Material till plushies", version: 1 },
  { id: 91, title: "Bordsavgift", amount: 800, expense_date: "2026-07-24", maker: "T-M", notes: "NärCon", version: 1 },
  { id: 92, title: "Stickerpapper", amount: 129, expense_date: "2025-11-01", maker: "M", notes: "", version: 1 },
];
const commissionInteger = value => {
  const number=Number(value);
  return ["string","number"].includes(typeof value)&&/^\d+$/.test(String(value))&&Number.isInteger(number)&&number>0&&number<=2147483647?number:null;
};
function commissionData(body) {
  const title=typeof body.title==="string"?body.title.trim():"";
  const description=typeof body.description==="string"?body.description.trim():body.description===undefined?"":null;
  const price=["number","string"].includes(typeof body.price)?String(body.price).trim().replace(",","."):"";
  if(!title||title.length>160||description===null||description.length>4000||!/^\d+(?:\.\d{1,2})?$/.test(price)||!Number.isFinite(Number(price))||Number(price)>99999999.99||!["T","M","T-M"].includes(body.maker))return null;
  return {title,description,price:Number(price),maker:body.maker};
}
const groupIdValue = value => {
  if(value===null||value==="")return null;
  if(!["string","number"].includes(typeof value)||!/^\d+$/.test(String(value)))return undefined;
  const id=Number(value);
  return Number.isInteger(id)&&id>0&&id<=2147483647?id:undefined;
};
const groupName = value => typeof value==="string"&&value.trim().length<=100?value.trim():"";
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
    if(req.method==="GET"&&path==="/api/expenses")
      return reply(200,[...expenses].sort((a,b)=>b.expense_date.localeCompare(a.expense_date)||b.id-a.id));
    if(req.method==="POST"&&path==="/api/expenses"){
      const data=parseExpense(await readBody(req));
      if(!data)return reply(400,{error:"Ogiltig utgift."});
      const expense={id:nextId++,...data,version:1};
      expenses.push(expense);
      return reply(201,{expense});
    }
    const expenseRoute=path.match(/^\/api\/expenses\/([^/]+)$/);
    if(expenseRoute && ["PUT","DELETE"].includes(req.method)){
      const body=await readBody(req);
      const id=expenseInteger(expenseRoute[1]),version=expenseInteger(body?.version);
      if(!id||!version)return reply(400,{error:"Ogiltig utgift eller version."});
      const item=expenses.find(row=>row.id===id&&row.version===version);
      if(!item)return reply(409,{code:"EXPENSE_CHANGED",error:"Utgiften har ändrats eller saknas."});
      if(req.method==="DELETE"){
        expenses=expenses.filter(row=>row.id!==id);
        return reply(200,{id});
      }
      const data=parseExpense(body);
      if(!data)return reply(400,{error:"Ogiltig utgift."});
      Object.assign(item,data,{version:item.version+1});
      return reply(200,{expense:item});
    }
    if(req.method==="GET"&&path==="/api/commissions")
      return reply(200,[...commissions].sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id));
    if(req.method==="POST"&&path==="/api/commissions"){
      const data=commissionData((await readBody(req))||{});
      if(!data)return reply(400,{error:"Kontrollera beställningens namn, pris och ansvarig."});
      const commission={id:nextId++,...data,created_at:new Date().toISOString(),archived_at:null,version:1};
      commissions.push(commission);
      return reply(201,{commission});
    }
    const commissionRoute=path.match(/^\/api\/commissions\/([^/]+)(?:\/(archive|restore))?$/);
    if(commissionRoute){
      const [,id,action]=commissionRoute;
      if(!(action?req.method==="POST":["PUT","DELETE"].includes(req.method)))return reply(404,{error:"Okänd åtgärd"});
      const body=(await readBody(req))||{};
      const key=commissionInteger(id),version=commissionInteger(body.version);
      if(!key||!version)return reply(400,{error:"Ogiltig commission eller version."});
      const item=commissions.find(row=>row.id===key&&row.version===version&&Boolean(row.archived_at)===(action==="restore"));
      if(!item)return reply(409,{code:"COMMISSION_CHANGED",error:"Beställningen har ändrats eller saknas. Uppdatera listan."});
      if(req.method==="DELETE"){
        commissions=commissions.filter(row=>row.id!==key);
        return reply(200,{id:key});
      }
      if(req.method==="PUT"){
        const data=commissionData(body);
        if(!data)return reply(400,{error:"Kontrollera beställningens namn, pris och ansvarig."});
        Object.assign(item,data);
      }else item.archived_at=action==="archive"?new Date().toISOString():null;
      item.version++;
      return reply(200,{commission:item});
    }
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
        // Samma namn som riktiga API:et, men lagersaldot ändras fortfarande via ID.
        const group=inventoryGroups.find(g=>String(g.id)===String(selected.group_id));
        saleProduct=group?`${group.name} – ${selected.name}`:selected.name;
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
    // Demogrupper använder samma API och återställs tillsammans med exempellagret.
    if(req.method==="GET"&&path==="/api/inventory/groups")return reply(200,inventoryGroups);
    if(req.method==="POST"&&path==="/api/inventory/groups"){
      const body=await readBody(req),name=groupName(body.name),productId=groupIdValue(body.productId??null);
      if(!name||productId===undefined)return reply(400,{error:"Ogiltig produktgrupp"});
      if(inventoryGroups.some(g=>g.name.toLowerCase()===name.toLowerCase()))return reply(409,{error:"Namnet används"});
      const product=productId===null?null:inventory.find(p=>p.id===productId&&p.group_id==null);
      if(productId!==null&&!product)return reply(409,{error:"Produkten saknas eller tillhör en grupp"});
      const group={id:nextId++,name};
      inventoryGroups.push(group);
      if(product)product.group_id=group.id;
      return reply(201,{group,product});
    }
    if(req.method==="PUT"&&/^\/api\/inventory\/groups\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1)),{name:raw}=await readBody(req),name=groupName(raw);
      const group=inventoryGroups.find(g=>g.id===id);
      if(!name)return reply(400,{error:"Ogiltigt namn"});
      if(!group)return reply(404,{error:"Gruppen saknas"});
      if(inventoryGroups.some(g=>g.id!==id&&g.name.toLowerCase()===name.toLowerCase()))return reply(409,{error:"Namnet används"});
      group.name=name; return reply(200,{group});
    }
    if(req.method==="DELETE"&&/^\/api\/inventory\/groups\/\d+$/.test(path)){
      const id=Number(path.split("/").at(-1));
      if(!inventoryGroups.some(g=>g.id===id))return reply(404,{error:"Gruppen saknas"});
      inventoryGroups=inventoryGroups.filter(g=>g.id!==id);
      inventory=inventory.map(p=>p.group_id===id?{...p,group_id:null}:p);
      return reply(200,{message:"Gruppen har tagits bort. Produkterna finns kvar."});
    }
    if(req.method==="GET"&&path==="/api/inventory")return reply(200,inventory);
    if(req.method==="POST"&&path==="/api/inventory"){
      const form=await readMultipart(req);
      const name=String(form.get("name")||"").trim(),category=String(form.get("category")||""),maker=String(form.get("maker")||"");
      const price=Number(form.get("price")),quantity=Number(form.get("quantity"));
      const file=form.get("image");
      if(!name||!category||!maker||!/^\d+(?:\.\d{1,2})?$/.test(String(form.get("price")??"").trim())||!Number.isFinite(price)||!/^\d+$/.test(String(form.get("quantity")??"").trim())||!Number.isInteger(quantity)||quantity<0||quantity>2147483647||(file!==null&&(typeof file.arrayBuffer!=="function"||!["image/jpeg","image/png"].includes(file.type))))return reply(400,{error:"Missing or invalid inventory fields"});
      const image=file?"data:"+file.type+";base64,"+Buffer.from(await file.arrayBuffer()).toString("base64"):"";
      const group_id=groupIdValue(form.get("group_id"));
      if(group_id===undefined)return reply(400,{error:"Ogiltig produktgrupp"});
      if(group_id!==null&&!inventoryGroups.some(group=>group.id===group_id))return reply(409,{error:"Gruppen saknas"});
      const stock_goal=groupIdValue(form.get("stock_goal"));
      if(stock_goal===undefined)return reply(400,{error:"Ogiltigt lagermål"});
      const product={id:nextId++,name,price,quantity,category,maker,image,group_id,stock_goal};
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
      if(body.group_id!==undefined){
        const id=groupIdValue(body.group_id),expected=groupIdValue(body.expectedGroupId);
        if(id===undefined||(body.expectedGroupId!==undefined&&expected===undefined))return reply(400,{error:"Ogiltig produktgrupp"});
        if(id!==null&&!inventoryGroups.some(group=>group.id===id))return reply(409,{error:"Gruppen saknas"});
        fields.group_id=id;
      }
      if(body.stock_goal!==undefined){
        const goal=groupIdValue(body.stock_goal),expected=groupIdValue(body.expectedStockGoal);
        if(goal===undefined||(body.expectedStockGoal!==undefined&&expected===undefined))return reply(400,{error:"Ogiltigt lagermål"});
        fields.stock_goal=goal;
      }
      if(image)fields.image=image;
      if(!Object.keys(fields).length)return reply(400,{error:"Inga ändringar"});
      const product=inventory.find(item=>item.id===id);
      if(!product||("quantity" in fields&&body.expectedQuantity!==undefined&&product.quantity!==Number(body.expectedQuantity)))return reply(409,{error:"Produkten eller saldot har ändrats"});
      if("group_id" in fields&&body.expectedGroupId!==undefined&&(product.group_id??null)!==groupIdValue(body.expectedGroupId))return reply(409,{error:"Gruppen har ändrats"});
      if("stock_goal" in fields&&body.expectedStockGoal!==undefined&&(product.stock_goal??null)!==groupIdValue(body.expectedStockGoal))return reply(409,{error:"Målet har ändrats"});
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

const ASSETS=Object.freeze({});
const STATUSES=['new','accepted','preparing','ready','completed','cancelled'];
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}})}
async function initAccess(env){
 const token=crypto.randomUUID()+crypto.randomUUID();
 await env.DB.prepare('INSERT OR IGNORE INTO admin_access(id,token_hash,bootstrap_token,created_at) VALUES(1,?,?,?)').bind(await hash(token),token,new Date().toISOString()).run();
}
async function admin(request,env){
 const token=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('sudan_admin='))?.slice(12);
 if(!token||token.length!==72)return false;
 return !!await env.DB.prepare('SELECT token_hash FROM admin_sessions WHERE token_hash = ? AND expires_at > ?').bind(await hash(token),new Date().toISOString()).first();
}
async function login(request,env){
 const url=new URL(request.url);if(request.headers.get('Origin')!==url.origin)return json({error:'מקור בקשת ההתחברות אינו מורשה.'},403);
 const now=new Date().toISOString(),windowStart=new Date(Date.now()-600000).toISOString();
 const ipHash=await hash((request.headers.get('CF-Connecting-IP')||'unknown')+'|admin');
 const attempts=await env.DB.prepare('SELECT window_start, attempts FROM auth_attempts WHERE ip_hash = ?').bind(ipHash).first();
 if(attempts&&attempts.window_start>windowStart&&attempts.attempts>=8)return json({error:'יותר מדי ניסיונות. נסו שוב בעוד עשר דקות.'},429);
 await env.DB.prepare('INSERT INTO auth_attempts(ip_hash,window_start,attempts) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_start = CASE WHEN window_start < ? THEN excluded.window_start ELSE window_start END, attempts = CASE WHEN window_start < ? THEN 1 ELSE attempts+1 END').bind(ipHash,now,windowStart,windowStart).run();
 let body;try{body=await readJson(request)}catch(e){return json({error:e.message},400)}
 if(typeof body.key!=='string'||body.key.length!==72)return json({error:'מפתח הניהול אינו תקין.'},401);
 const access=await env.DB.prepare('SELECT token_hash FROM admin_access WHERE id = 1 AND token_hash = ?').bind(await hash(body.key)).first();
 if(!access)return json({error:'מפתח הניהול אינו תקין.'},401);
 const token=crypto.randomUUID()+crypto.randomUUID();
 await env.DB.batch([env.DB.prepare('INSERT INTO admin_sessions(token_hash,expires_at) VALUES(?,?)').bind(await hash(token),new Date(Date.now()+86400000).toISOString()),env.DB.prepare('UPDATE admin_access SET bootstrap_token = NULL WHERE id = 1')]);
 const response=json({success:true});response.headers.set('Set-Cookie','sudan_admin='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400');return response;
}

function clean(value,max){return typeof value==='string'?value.trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,max+1):''}
export function normalize(input){
 if(!input||typeof input!=='object'||!uuid.test(input.requestKey||''))throw Error('בקשה לא תקינה. יש לרענן את הדף ולנסות שוב.');
 const name=clean(input.name,50),notes=clean(input.notes,300),pickup=input.pickup;
 if(name.length<2||name.length>50)throw Error('יש להזין שם באורך 2–50 תווים.');
 if(notes.length>300||!['soon','30','60'].includes(pickup))throw Error('פרטי האיסוף אינם תקינים.');
 if(!Array.isArray(input.items)||!input.items.length||input.items.length>15)throw Error('יש לבחור 1–15 הרכבי מנות.');
 const items=input.items.map(x=>{if(!x||!['pita','plate','balls'].includes(x.id)||!Number.isInteger(x.qty)||x.qty<1||x.qty>10||!['classic','spicy','fire'].includes(x.heat)||typeof x.salad!=='boolean'||typeof x.tahini!=='boolean')throw Error('אחת המנות אינה תקינה.');return {id:x.id,qty:x.qty,heat:x.heat,salad:x.salad,tahini:x.tahini}});
 if(items.reduce((n,x)=>n+x.qty,0)>20)throw Error('אפשר להזמין עד 20 מנות בכל הזמנה.');
 return {name,notes,pickup,items,requestKey:input.requestKey};
}
async function readJson(request){if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('נדרש תוכן JSON.');if(Number(request.headers.get('Content-Length')||0)>16384)throw Error('הבקשה גדולה מדי.');const reader=request.body?.getReader();if(!reader)throw Error('חסרים פרטי בקשה.');const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw Error('הבקשה גדולה מדי.')}chunks.push(value)}const merged=new Uint8Array(size);let offset=0;for(const c of chunks){merged.set(c,offset);offset+=c.length}try{return JSON.parse(new TextDecoder().decode(merged))}catch{throw Error('הבקשה אינה תקינה.')}}
async function hash(value){const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function receipt(row){return {id:row.id,token:row.tracking_token,status:row.status,createdAt:row.created_at}}
async function route(request,env){
 const url=new URL(request.url),path=url.pathname;
 if(request.method==='OPTIONS')return new Response(null,{status:204});
 if(!env.DB)return json({error:'מסד הנתונים אינו זמין כרגע.'},503);if(request.method==='POST')await initAccess(env);
 if(path==='/api/admin/session'&&request.method==='POST')return login(request,env);
 if(path==='/api/admin/logout'&&request.method==='POST'){if(request.headers.get('Origin')!==url.origin)return json({error:'מקור לא מורשה.'},403);const res=json({success:true});res.headers.set('Set-Cookie','sudan_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');return res;}
 if(path==='/api/health'&&request.method==='GET'){if(!env.DB)return json({ready:false},503);await env.DB.prepare('SELECT 1 FROM orders LIMIT 1').first();return json({ready:true})}
 if(path.startsWith('/api/admin/')){
  if(!await admin(request,env))return json({error:'רק בעל החנות רשאי לנהל הזמנות.'},403);
  if(path==='/api/admin/orders'&&request.method==='GET'){
   const active=url.searchParams.get('active')==='1';const q=active?"SELECT id, customer_name, items_json, notes, pickup, status, created_at, updated_at FROM orders WHERE status NOT IN ('completed','cancelled') ORDER BY created_at DESC LIMIT 100":"SELECT id, customer_name, items_json, notes, pickup, status, created_at, updated_at FROM orders ORDER BY created_at DESC LIMIT 100";
   const rows=await env.DB.prepare(q).all();return json({orders:rows.results.map(r=>({id:r.id,name:r.customer_name,items:JSON.parse(r.items_json),notes:r.notes,pickup:r.pickup,status:r.status,createdAt:r.created_at,updatedAt:r.updated_at}))});
  }
  const match=path.match(/^\/api\/admin\/orders\/([a-f0-9-]{36})$/i);
  if(match&&uuid.test(match[1])&&request.method==='PATCH'){
   if(request.headers.get('Origin')!==url.origin)return json({error:'בקשת הניהול חייבת להישלח מאתר החנות.'},403);
   let input;try{input=await readJson(request)}catch(e){return json({error:e.message},400)}
   if(!STATUSES.includes(input.status)||!STATUSES.includes(input.expectedStatus))return json({error:'מצב הזמנה לא תקין.'},400);
   const result=await env.DB.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND status = ?').bind(input.status,new Date().toISOString(),match[1],input.expectedStatus).run();
   if(!result.meta.changes)return json({error:'מצב ההזמנה השתנה או שההזמנה לא נמצאה. רעננו ונסו שוב.'},409);
   return json({success:true,status:input.status});
  }
  return json({error:'הפעולה אינה זמינה.'},404);
 }
 if(path==='/api/orders'&&request.method==='POST'){
  let input;try{input=normalize(await readJson(request))}catch(e){return json({error:e.message},400)}
  if(!env.DB)return json({error:'החנות אינה מקבלת הזמנות כרגע. הבקשה לא נשמרה.'},503);
  const fingerprint=await hash(JSON.stringify(input));
  const existing=await env.DB.prepare('SELECT id, tracking_token, status, created_at, fingerprint FROM orders WHERE request_key = ?').bind(input.requestKey).first();
  if(existing)return existing.fingerprint===fingerprint?json(receipt(existing)):json({error:'הבקשה שונתה. יש לרענן ולשלוח מחדש.'},409);
  const now=new Date().toISOString(),ip=request.headers.get('CF-Connecting-IP')||'unknown';
  const ipHash=await hash(ip+'|'+now.slice(0,10)+'|'+(await env.DB.prepare('SELECT token_hash FROM admin_access WHERE id=1').first()).token_hash);
  const recent=await env.DB.prepare('SELECT COUNT(*) AS count FROM orders WHERE ip_hash = ? AND created_at > ?').bind(ipHash,new Date(Date.now()-10*60*1000).toISOString()).first();
  if(recent.count>=6)return json({error:'נשלחו הרבה בקשות בזמן קצר. נסו שוב בעוד כמה דקות.'},429);
  const id=crypto.randomUUID(),token=crypto.randomUUID();
  const result=await env.DB.prepare("INSERT INTO orders (id,tracking_token,request_key,fingerprint,customer_name,items_json,notes,pickup,status,ip_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,'new',?,?,?) ON CONFLICT(request_key) DO NOTHING").bind(id,token,input.requestKey,fingerprint,input.name,JSON.stringify(input.items),input.notes,input.pickup,ipHash,now,now).run();
  if(!result.meta.changes){const row=await env.DB.prepare('SELECT id, tracking_token, status, created_at, fingerprint FROM orders WHERE request_key = ?').bind(input.requestKey).first();return row&&row.fingerprint===fingerprint?json(receipt(row)):json({error:'הבקשה שונתה. נסו שוב.'},409)}
  return json({id,token,status:'new',createdAt:now},201);
 }
 const match=path.match(/^\/api\/orders\/([a-f0-9-]{36})$/i);
 if(match&&uuid.test(match[1])&&request.method==='GET'){
  const token=request.headers.get('X-Order-Token');if(!uuid.test(token||''))return json({error:'אין הרשאה לצפות בהזמנה.'},403);
  const row=await env.DB.prepare('SELECT id, status, created_at, updated_at FROM orders WHERE id = ? AND tracking_token = ?').bind(match[1],token).first();
  return row?json({id:row.id,status:row.status,createdAt:row.created_at,updatedAt:row.updated_at}):json({error:'ההזמנה לא נמצאה.'},404);
 }
 if(path.startsWith('/api/'))return json({error:'הפעולה אינה זמינה.'},404);
 if(!['GET','HEAD'].includes(request.method))return json({error:'הפעולה אינה נתמכת.'},405);
 if(path==='/admin.html')return json({error:'העמוד נמצא בכתובת /admin.'},404);
 return asset(path==='/'?'/index.html':path);
}
function asset(path){const a=ASSETS[path];return a?new Response(a.body,{headers:{'Content-Type':a.type,'Cache-Control':'no-cache'}}):new Response('העמוד לא נמצא',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
export default {async fetch(request,env){const url=new URL(request.url),origin=request.headers.get('Origin');const allowed=[url.origin,'https://username1113.github.io'];if(origin&&!allowed.includes(origin))return json({error:'מקור הבקשה אינו מורשה.'},403);let res;try{res=await route(request,env)}catch{res=json({error:'לא ניתן להשלים את הפעולה כרגע. לא התקבל אישור להזמנה. נסו שוב.'},503)}const headers=new Headers(res.headers);headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','same-origin');headers.set('Content-Security-Policy',"frame-ancestors 'self' https://higgsfield.ai https://*.higgsfield.ai https://higgsfield.app https://*.higgsfield.app https://supercomputer.higgsfield.ai; base-uri 'self'");headers.set('Strict-Transport-Security','max-age=63072000; includeSubDomains');headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/admin'))headers.set('Cache-Control','no-store');if(origin&&allowed.includes(origin)){headers.set('Access-Control-Allow-Origin',origin);headers.set('Vary','Origin');headers.set('Access-Control-Allow-Methods','GET, POST, PATCH, OPTIONS');headers.set('Access-Control-Allow-Headers','Content-Type, X-Order-Token')}return new Response(request.method==='HEAD'?null:res.body,{status:res.status,headers})}};

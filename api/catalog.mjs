import { collections, collectionPath } from "../collection-pages.mjs";
import { pieceSEO } from "../product-seo.mjs";
import { deliveryPhoto } from "../photo-delivery.mjs";
const BASE = "https://www.olivevintage.store";
const DB = "https://jxjpvhszkkqorxpjzqot.supabase.co";
const KEY = "sb_publishable_5zOIqJ-yzoqdsK52EumUHQ_K_mwN-Of";
const CATEGORIES = ["Contemporary Studio Glass","Vintage & Antique Glass","American Art Glass","European & Italian Glass","Marbles & Paperweights"];
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const clean = v => typeof v === "string" ? v.trim() : "";
const canonical = id => BASE+"/piece/"+id;
const safeImage = v => {try{ const u=new URL(v,BASE); return u.protocol==="https:" && !u.username && !u.password ? u.href : ""; }catch{return ""}};
const jsonLd = v => JSON.stringify(v).replace(/</g,"\\u003c");
async function rows(params) {
 const url = new URL(DB+"/rest/v1/products");
 const q = {status:"eq.available",category:'in.("'+CATEGORIES.join('","')+'")',...params};
 for(const [k,v] of Object.entries(q))url.searchParams.set(k,String(v));
 const r=await fetch(url,{headers:{apikey:KEY,Accept:"application/json"},signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw new Error("Catalog unavailable");
 const data=await r.json();if(!Array.isArray(data))throw new Error("Unexpected response");return data;
}
function send(res,status,type,body,cache="no-store"){
 res.statusCode=status;res.setHeader("Content-Type",type);res.setHeader("Cache-Control",cache);res.setHeader("X-Content-Type-Options","nosniff");if(status>=400)res.setHeader("X-Robots-Tag","noindex");res.end(body);
}
function render(p){
 const {name,description,meta,pageTitle}=pieceSEO(p);const url=canonical(p.id);
 const desc=clean(p.description);const maker=clean(p.maker);const period=clean(p.date_period);
 const photos=[...new Set([p.gallery_cover_image,...(Array.isArray(p.images)?p.images:[])].filter(Boolean).map(safeImage).filter(Boolean).map(src=>deliveryPhoto(p.id,src)))];
 const priceVisible=p.inquire_only===false&&p.price!==null&&p.price!==""&&Number.isFinite(Number(p.price))&&Number(p.price)>0;
 const price=priceVisible?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(p.price)):"Price on request";
 const schema={"@context":"https://schema.org","@type":"Product",name,url,category:p.category,description:description,...(photos.length?{image:photos}:{}),...(p.sku?{sku:p.sku}:{})};
 if(priceVisible)schema.offers={"@type":"Offer",url,price:Number(p.price).toFixed(2),priceCurrency:"USD",availability:"https://schema.org/InStock",seller:{"@type":"Organization",name:"Olive Vintage Gallery"}};
 const mail="mailto:Olivejewelvintage@gmail.com?subject="+encodeURIComponent("Olive Vintage Gallery inquiry: "+name);
 const details=[["Maker",maker],["Period",period],["Origin",clean(p.origin)],["Medium",clean(p.medium)],["Condition",clean(p.condition)]].filter(x=>x[1]);
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(pageTitle)}</title><meta name="description" content="${esc(meta)}"><link rel="canonical" href="${esc(url)}"><meta name="robots" content="index,follow"><meta property="og:type" content="product"><meta property="og:title" content="${esc(pageTitle)}"><meta property="og:description" content="${esc(meta)}"><meta property="og:url" content="${esc(url)}">${photos.length?'<meta property="og:image" content="'+esc(photos[0])+'">':''}<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/styles.css"><script type="module" src="/photo-delivery.mjs"></script><script type="application/ld+json">${jsonLd(schema)}</script><style>body{margin:0;background:#10130e;color:#f2eee4;font:16px/1.6 system-ui,sans-serif}.piece-shell{max-width:1180px;margin:auto;padding:28px 24px 64px}.piece-nav{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:0 0 24px;border-bottom:1px solid #454b3c}.piece-nav a,.piece-shell a{color:#e6d4a1}.piece-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:42px;padding-top:35px}.piece-photos{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:start}.piece-photos a:first-child{grid-column:1/-1}.piece-photos img{width:100%;aspect-ratio:1;object-fit:contain;background:#20251b;display:block;border-radius:5px}.piece-info h1{font:500 clamp(30px,4vw,52px)/1.14 Georgia,serif;color:#f2eee4;margin:8px 0 20px}.piece-info p{white-space:pre-wrap;overflow-wrap:anywhere}.piece-category{color:#b6c19b;text-transform:uppercase;letter-spacing:.09em;font-size:.78rem}.piece-price{font-size:1.35rem}.piece-inquire{display:inline-block;background:#c6d39b;color:#141a0e!important;padding:13px 22px;text-decoration:none;border-radius:4px;font-weight:650}.piece-details{margin:20px 0}.piece-details div{display:grid;grid-template-columns:95px 1fr;gap:12px;border-top:1px solid #454b3c;padding:9px 0}.piece-details dt{color:#b6c19b}.piece-details dd{margin:0}.piece-footer{border-top:1px solid #454b3c;margin-top:45px;padding-top:20px}@media(max-width:700px){.piece-layout{grid-template-columns:1fr;gap:22px}.piece-shell{padding:18px 16px 40px}}</style></head><body><main class="piece-shell"><nav class="piece-nav" aria-label="Gallery navigation"><a href="/">Olive Vintage Gallery</a><a href="/collection.html">Browse collection</a></nav><div class="piece-layout"><section class="piece-photos" aria-label="Original listing photographs">${photos.map((photo,i)=>'<a href="'+esc(photo)+'" target="_blank" rel="noopener"><img '+(i?'loading="lazy" ':'')+'src="'+esc(photo)+'" alt="'+esc(name+' — photograph '+(i+1))+'"></a>').join("")||'<p>Photographs are being added.</p>'}</section><section class="piece-info"><p class="piece-category">${esc(p.category)}</p><h1>${esc(name)}</h1><p>Available · Confirm availability with the gallery</p><p class="piece-price">${esc(price)}</p><a class="piece-inquire" href="${esc(mail)}">Inquire about this piece</a><dl class="piece-details">${details.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join("")}</dl><h2>About this piece</h2><p>${esc(description)}</p></section></div><footer class="piece-footer"><a href="/collection.html">Explore the full art glass collection</a> · <a href="/return-policy.html">Returns &amp; Refunds</a></footer></main></body></html>`;
}

function categoryPage(def, products) {
 const url=BASE+collectionPath(def.slug);
 const title=def.title+" | Olive Vintage Gallery";
 const list=products.map((p,i)=>{
  const {name}=pieceSEO(p);
  const source=[p.gallery_cover_image,...(Array.isArray(p.images)?p.images:[])].filter(Boolean).map(safeImage).find(Boolean);
  const photo=source?deliveryPhoto(p.id,source):"";
  const price=p.inquire_only===false&&Number(p.price)>0?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(p.price)):"Price on request";
  return '<li class="category-object"><a href="'+esc(canonical(p.id))+'">'+(photo?'<img src="'+esc(photo)+'" alt="'+esc(name)+'" '+(i>2?'loading="lazy" ':'')+'decoding="async" width="360" height="360">':'<div class="category-placeholder">Photographs pending</div>')+'<div class="category-object-copy"><h2>'+esc(name)+'</h2><p>'+esc(price)+'</p><span>View piece &rarr;</span></div></a></li>';
 }).join("");
 const nav=collections.map(c=>'<a href="'+collectionPath(c.slug)+'"'+(c.slug===def.slug?' aria-current="page"':'')+'>'+esc(c.title)+'</a>').join("");
 const schema={"@context":"https://schema.org","@type":"CollectionPage",name:def.title,url,description:def.intro,mainEntity:{"@type":"ItemList",numberOfItems:products.length,itemListElement:products.map((p,i)=>({"@type":"ListItem",position:i+1,url:canonical(p.id),name:pieceSEO(p).name}))}};
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(def.intro)+'"><meta name="robots" content="'+(products.length?"index,follow":"noindex,follow")+'"><link rel="canonical" href="'+esc(url)+'"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(def.intro)+'"><meta property="og:url" content="'+esc(url)+'"><link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/category-pages.css"><script type="module" src="/photo-delivery.mjs"></script><script type="application/ld+json">'+jsonLd(schema)+'</script></head><body><main class="category-shell"><header class="category-top"><a class="category-brand" href="/"><img src="/assets/olive-brand.jpg" alt="">Olive Vintage Gallery</a><a href="/collection.html">Full collection</a></header><section class="category-intro"><p class="eyebrow">THE LIVE COLLECTION</p><h1>'+esc(def.title)+'</h1><p>'+esc(def.intro)+'</p></section><nav class="category-nav" aria-label="Browse collections">'+nav+'</nav><p class="category-count">'+products.length+' available '+(products.length===1?"piece":"pieces")+'</p>'+(products.length?'<ul class="category-list">'+list+'</ul>':'<p>No pieces are currently listed in this category. Browse the other collections for available glass.</p>')+'<div class="category-bottom"><a href="/collection.html">Explore the complete gallery &rarr;</a> · <a href="/return-policy.html">Returns &amp; Refunds</a></div></main></body></html>';
}
async function readAll(params){
 const found=new Map();let offset=0;
 for(let i=0;i<500;i++){
  const page=await rows({...params,order:"id.asc",limit:100,offset});
  if(!page.length)return [...found.values()];
  const before=found.size;
  for(const p of page)if(typeof p.id==="string"&&ID.test(p.id))found.set(p.id,p);
  if(before===found.size)throw new Error("Catalog pagination stalled");
  offset+=page.length;
 }
 throw new Error("Catalog pagination exceeded");
}

export default async function handler(req,res){
 if(req.method!=="GET"&&req.method!=="HEAD")return send(res,405,"text/plain; charset=utf-8","Method not allowed");
 try{
 const q=req.query||{};
 if(q.sitemap==="1"){
 const all=await readAll({select:"id,category"});
 const present=new Set(all.map(p=>p.category));
 const urls=[...collections.filter(c=>present.has(c.category)).map(c=>BASE+collectionPath(c.slug)),...all.map(p=>canonical(p.id))];
 return send(res,200,"application/xml; charset=utf-8",'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+esc(url)+'</loc></url>').join("")+'</urlset>',"public, max-age=0, s-maxage=300");
 }
 if(q.category!==undefined){
 const def=typeof q.category==="string"?collections.find(c=>c.slug===q.category):null;
 if(!def)return send(res,404,"text/html; charset=utf-8",'<h1>Collection not found</h1><a href="/collection.html">Browse the collection</a>');
 const products=await readAll({select:"id,title,category,gallery_cover_image,images,price,inquire_only",category:"eq."+def.category});
 products.sort((a,b)=>String(a.title||"").localeCompare(String(b.title||"")));
 return send(res,200,"text/html; charset=utf-8",categoryPage(def,products));
 }
 const id=q.id;if(typeof id!=="string"||!ID.test(id))return send(res,404,"text/html; charset=utf-8",'<h1>Piece not found</h1><a href="/collection.html">Browse the collection</a>');
 const data=await rows({select:"id,title,category,description,maker,date_period,origin,medium,condition,images,gallery_cover_image,price,inquire_only,sku",id:"eq."+id,limit:1});
 if(!data.length)return send(res,404,"text/html; charset=utf-8",'<h1>This piece is not currently available</h1><a href="/collection.html">Browse available pieces</a>');
 return send(res,200,"text/html; charset=utf-8",render(data[0]));
 }catch{return send(res,503,"text/html; charset=utf-8",'<h1>Collection temporarily unavailable</h1><p>Please try again.</p><a href="/collection.html">Return to collection</a>')}
}

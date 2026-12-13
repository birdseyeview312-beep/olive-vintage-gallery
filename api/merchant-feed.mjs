import { deliveryPhoto } from "../photo-delivery.mjs";
const BASE = "https://www.olivevintage.store";
const DB = "https://jxjpvhszkkqorxpjzqot.supabase.co";
const KEY = "sb_publishable_5zOIqJ-yzoqdsK52EumUHQ_K_mwN-Of";
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CATEGORIES = ["Contemporary Studio Glass","Vintage & Antique Glass","American Art Glass","European & Italian Glass","Marbles & Paperweights"];
// Strip XML 1.0 forbidden control characters and escape text (not markup).
const clean = value => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu,"").trim() : "";
const xml = value => clean(String(value ?? "")).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[c]);
const tag = (name,value) => "<g:"+name+">"+xml(value)+"</g:"+name+">";
const positive = v => v!==null && v!=="" && Number.isFinite(Number(v)) && Number(v)>0;
function photoURL(value){
 if(typeof value!=="string"||!value.trim())return "";
 try{const u=new URL(value,BASE);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}
}
function condition(value){
 const s=clean(value).toLowerCase();
 if(/^(pre[- ]owned|used|second[- ]hand)\b/.test(s))return "used";
 if(/^(new|brand new|new with tags|new without tags)$/.test(s))return "new";
 if(s==="refurbished")return "refurbished";
 return "";
}
// Separate explicit approval from catalog availability. Do not enable until direct
// checkout, stock locking across channels, prices, shipping and returns are tested.
// Approval metadata is reviewed by the owner: condition and identifiers are not guessed.
function approvals(){
 if(process.env.OLIVE_MERCHANT_FEED_ENABLED!=="true")return new Map();
 const entries=JSON.parse(process.env.OLIVE_MERCHANT_APPROVALS_JSON||"{}");
 return new Map(Object.entries(entries).filter(([id,v])=>ID.test(id)&&v&&typeof v==="object"));
}
export function productItem(p,approval){
 if(!p||!approval||!ID.test(p.id)||p.status!=="available"||p.inquire_only!==false||!CATEGORIES.includes(p.category))return "";
 const name=clean(p.title).slice(0,150),desc=clean(p.description).slice(0,5000);
 const cond=condition(p.condition);
 if(!name||!desc||!cond||cond!==approval.condition||!positive(p.price))return "";
 if(![p.shipping_weight_oz,p.shipping_length_in,p.shipping_width_in,p.shipping_height_in].every(positive))return "";
 const photos=[...new Set([p.gallery_cover_image,...(Array.isArray(p.images)?p.images:[])].map(photoURL).filter(Boolean))].map(src=>deliveryPhoto(p.id,src));
 if(!photos.length)return "";
 const brand=clean(approval.brand),gtin=clean(approval.gtin),mpn=clean(approval.mpn);
 // Only send identifier_exists=no for explicitly verified identifier-free objects.
 const noIds=approval.identifier_exists===false&&!brand&&!gtin&&!mpn;
 if(!noIds&&!(brand&&(mpn||/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(gtin))))return "";
 const tags=[tag("id",p.id),tag("title",name),tag("description",desc),tag("link",BASE+"/piece/"+p.id),tag("image_link",photos[0]),...photos.slice(1,11).map(src=>tag("additional_image_link",src)),tag("availability","in_stock"),tag("price",Number(p.price).toFixed(2)+" USD"),tag("condition",cond),tag("product_type",p.category),tag("shipping_weight",Number(p.shipping_weight_oz)/16+" lb"),tag("shipping_length",Number(p.shipping_length_in)+" in"),tag("shipping_width",Number(p.shipping_width_in)+" in"),tag("shipping_height",Number(p.shipping_height_in)+" in"),tag("excluded_destination","Shopping_ads")];
 if(noIds)tags.push(tag("identifier_exists","no"));
 else{tags.push(tag("brand",brand));if(gtin)tags.push(tag("gtin",gtin));if(mpn)tags.push(tag("mpn",mpn))}
 return "<item>"+tags.join("")+"</item>";
}
export function feedXML(items){
 return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Olive Vintage Gallery</title><link>'+BASE+'/</link><description>Olive Vintage Gallery United States product feed</description>'+items.join("\n")+'</channel></rss>';
}
async function checkoutEnabled(){
 const r=await fetch(DB+"/functions/v1/payment-status",{headers:{apikey:KEY},signal:AbortSignal.timeout(7000),cache:"no-store"});
 if(!r.ok)return false;return (await r.json()).enabled===true;
}
async function readProducts(ids){
 const all=[];
 for(let i=0;i<ids.length;i+=40){
 const url=new URL(DB+"/rest/v1/products");
 url.searchParams.set("select","id,title,description,category,status,inquire_only,price,condition,images,gallery_cover_image,shipping_weight_oz,shipping_length_in,shipping_width_in,shipping_height_in");
 url.searchParams.set("id","in.("+ids.slice(i,i+40).join(",")+")");
 url.searchParams.set("status","eq.available");url.searchParams.set("inquire_only","eq.false");
 const response=await fetch(url,{headers:{apikey:KEY,Accept:"application/json"},signal:AbortSignal.timeout(10000),cache:"no-store"});
 if(!response.ok)throw new Error("Inventory unavailable");
 const page=await response.json();if(!Array.isArray(page))throw new Error("Invalid catalog");
 all.push(...page);
 }
 return all;
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="GET"&&req.method!=="HEAD"){res.statusCode=405;res.setHeader("Allow","GET, HEAD");return res.end()}
 try{
 const approved=approvals();
 let items=[];
 if(approved.size){
 if(!await checkoutEnabled())throw new Error("Checkout not ready");
 items=(await readProducts([...approved.keys()])).map(p=>productItem(p,approved.get(p.id))).filter(Boolean);
 }
 res.statusCode=200;res.setHeader("Content-Type","application/xml; charset=utf-8");
 res.setHeader("X-Olive-Feed-State",approved.size?"approved-items-only":"disabled");
 return res.end(req.method==="HEAD"?"":feedXML(items));
 }catch{
 // Do not replace a previously populated feed with an empty one on an outage.
 res.statusCode=503;res.setHeader("Content-Type","text/plain; charset=utf-8");return res.end("Product feed temporarily unavailable.");
 }
}

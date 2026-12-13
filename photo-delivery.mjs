const PHOTO_ENDPOINT="https://jxjpvhszkkqorxpjzqot.supabase.co/functions/v1/olive-public-photo";
export function deliveryPhoto(id,src){
 if(typeof src!=="string"||!id)return src;
 try{if(new URL(src).origin!=="https://images.whatnot.com")return src;}catch{return src;}
 return PHOTO_ENDPOINT+"?"+new URLSearchParams({id:String(id),src});
}
export function originalPhoto(src){
 try{const u=new URL(src);if(u.origin+u.pathname!==PHOTO_ENDPOINT)return null;const original=u.searchParams.get("src");return new URL(original).origin==="https://images.whatnot.com"?original:null;}catch{return null;}
}
// Browser-only fallback; no changes to inventory or original image references.
if(typeof document!=="undefined")document.addEventListener("error",event=>{
 const el=event.target;
 if(el?.tagName!=="IMG")return;
 const original=originalPhoto(el.src);
 if(original)el.src=original;
},true);

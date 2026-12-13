// Website-only presentation. Never write inferred information back to Whatnot.
const tidy = v => typeof v==="string" ? v.replace(/\s+/g," ").trim() : "";
const keep = new Set(["USA","UK","US","XL","XXL","L","M","S","UV","UVA","UVB","LED","AB","NGC","COA","OOAK","NIB","NOS","MCM","ART","GLASS"]);
const categoryNames = {"Contemporary Studio Glass":"contemporary studio glass","Vintage & Antique Glass":"vintage and antique glass","American Art Glass":"American art glass","European & Italian Glass":"European and Italian glass","Marbles & Paperweights":"collectible marbles and paperweights"};
export function displayTitle(value){
 let s=tidy(value)||"Art glass";
 // Do not guess spelling, rewrite attribution, or alter mixed-case brand names.
 if(/[A-Z]/.test(s)&&s===s.toUpperCase()){
  s=s.split(/(\s+)/).map(word=>{
   if(!/[A-Z]{2,}/.test(word)||/\d/.test(word)||keep.has(word)&&word!=="ART"&&word!=="GLASS")return word;
   return word.toLowerCase().replace(/(^|[-/])([a-z])/g,(_,a,b)=>a+b.toUpperCase());
  }).join("");
 }
 // Exact observed listing phrase: correct case only, not identity or spelling.
 return s.replace(/\bJeremy driskel\b/g,"Jeremy Driskel");
}
function clip(s,n){
 if(s.length<=n)return s;
 const cut=s.slice(0,n-1);const i=cut.lastIndexOf(" ");
 return (i>n*.65?cut.slice(0,i):cut).trimEnd()+"…";
}
const comparable = v=>tidy(v).toLowerCase().replace(/[^a-z0-9]/g,"");
export function pieceSEO(p){
 const name=displayTitle(p.title), category=categoryNames[p.category]||"collectible art glass";
 const source=tidy(p.description);
 const details=[["Maker",p.maker],["Period",p.date_period],["Origin",p.origin],["Medium",p.medium],["Condition",p.condition]].map(([k,v])=>[k,tidy(v)]).filter(([k,v])=>v&&!comparable(name).includes(comparable(v)));
 const factText=details.map(([k,v])=>k+": "+v).join(". ");
 const meaningful=source&&comparable(source)!==comparable(name);
 const note=meaningful?source:"";
 const numericOnly=/^[\d.,\s]+$/.test(note);
 // A bare number in a marketplace note is not necessarily a dimension.
 const noteText=note?(numericOnly?"Listing note: "+note:note):"";
 const lead=name+". From the "+category+" collection at Olive Vintage Gallery.";
 const description=[lead,noteText,factText].filter(Boolean).join(" ");
 const meta=clip([name+".",noteText&&clip(noteText,85),!noteText&&factText&&clip(factText,75),"Explore "+category+" at Olive Vintage Gallery."].filter(Boolean).join(" "),160);
 const pageTitle=clip(name,88)+" | Olive Vintage Gallery";
 return {name,description,meta,pageTitle};
}

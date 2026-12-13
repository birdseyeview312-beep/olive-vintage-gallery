import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { getGalleryProducts } from "./gallery-data.js";
import { bindProductImageGalleries } from "./product-gallery.js";

const grid = document.getElementById("collectionGrid");
const countEl = document.getElementById("collectionCount");
const filters = document.querySelectorAll("[data-collection-filter]");
const categoryFilters = document.querySelectorAll("[data-category-filter]");
const esc = (s="") => String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
const money = value => value === null || value === undefined || value === "" ? "Price on request" : new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(Number(value));
const needsPriceInquiry = product => product?.inquire_only || product?.price === null || product?.price === undefined || product?.price === "";
const inquiryHref = product => `mailto:Olivejewelvintage@gmail.com?subject=${encodeURIComponent(`Olive Vintage Gallery inquiry — ${product?.title || "Artwork"}`)}`;
const isShippingReady = product => [
  product?.shipping_weight_oz,
  product?.shipping_length_in,
  product?.shipping_width_in,
  product?.shipping_height_in
].every(value => Number(value) > 0);
let rows = [];
let activeFilter = "available";
let activeCategory = "";
let checkoutEnabled = false;

async function getCheckoutEnabled(){
  try{
    const response=await fetch(`${SUPABASE_URL}/functions/v1/payment-status`,{method:"GET",headers:{apikey:SUPABASE_ANON_KEY},cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    return response.ok&&data?.enabled===true;
  }catch{return false;}
}

function checkoutNotice(message, type = "") {
  let el = document.getElementById("checkoutNotice");
  if (!el) { el = document.createElement("div"); el.id="checkoutNotice"; el.className="checkout-notice"; el.setAttribute("role","status"); document.body.appendChild(el); }
  el.className=`checkout-notice show ${type}`.trim(); el.textContent=message;
  clearTimeout(checkoutNotice.timer); checkoutNotice.timer=setTimeout(()=>el.classList.remove("show"),6500);
}

async function beginBuyNow(productId, button){
  const original=button.innerHTML; button.disabled=true; button.innerHTML="Opening secure checkout…";
  try{
    const response=await fetch(`${SUPABASE_URL}/functions/v1/square-checkout`,{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,"Content-Type":"application/json"},body:JSON.stringify({action:"create",product_id:productId})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.approve_url) throw new Error(data.error||"Secure checkout is temporarily unavailable.");
    window.location.assign(data.approve_url);
  }catch(error){checkoutNotice(error.message||"Secure checkout is temporarily unavailable.","error");button.disabled=false;button.innerHTML=original;}
}

function card(p,index){
  const image=p.gallery_cover_image||p.images?.[0];
  const isSold=p.status==="sold";
  const canBuy=checkoutEnabled&&isShippingReady(p)&&!!p.id&&p.status==="available"&&!p.inquire_only&&p.price!==null&&p.price!==undefined&&Number(p.price)>0;
  const inquirySubject=encodeURIComponent(`Olive Vintage Gallery inquiry — ${p.title||"Artwork"}`);
  const action=isSold?`<span class="collection-status sold">Sold</span>`:canBuy?`<button class="product-buy-now" type="button" data-buy-product="${esc(p.id)}">Buy Now <span>↗</span></button>`:`<a class="product-inquire" href="mailto:Olivejewelvintage@gmail.com?subject=${inquirySubject}" data-inquiry-type="buyer">Inquire <span>↗</span></a>`;
  return `<article class="product-card reveal visible ${isSold?"collection-sold":""}" data-product-id="${esc(p.id||"")}">
    ${image?`<button class="product-image live-product-image product-gallery-trigger" type="button" data-gallery-product="${esc(p.id)}" aria-label="View ${p.images?.length>1?`all ${p.images.length} photos`:"larger photo"} of ${esc(p.title)}"><div class="live-product-stage"><img src="${esc(image)}" alt="${esc(p.title)}" loading="lazy" decoding="async"></div><div class="product-image-topline"><span>${isSold?"Gallery Archive":"Available"}</span></div><div class="product-image-number">${p.images?.length>1?`${p.images.length} PHOTOS`:String(index+1).padStart(2,"0")}</div></button>`:`<div class="product-image live-product-image awaiting-product-image"><div class="awaiting-product-art" aria-hidden="true"><span class="awaiting-product-ring"></span><span class="awaiting-product-mark">OV</span></div><div class="product-image-topline"><span>${isSold?"Gallery Archive":"Photos being added"}</span></div><div class="awaiting-product-copy"><strong>${isSold?"Archive imagery in recovery":"Original imagery in recovery"}</strong><small>Exact marketplace photos only</small></div></div>`}
    <div class="product-info"><div class="product-meta-line"><p class="eyebrow">${esc(p.category||"COLLECTIBLE")}</p>${!isSold&&needsPriceInquiry(p)?`<a class="product-price price-inquiry-button" href="${inquiryHref(p)}" data-inquiry-type="buyer">Price on request <span aria-hidden="true">↗</span></a>`:`<span class="product-price">${isSold?"Sold":esc(money(p.price))}</span>`}</div><h3>${p.status==="available"&&/^[0-9a-f-]{36}$/i.test(p.id||"")?`<a href="/piece/${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:underline;text-underline-offset:3px">${esc(p.title)}</a>`:esc(p.title)}</h3><div class="product-detail-row"><p>${esc([p.maker,p.date_period].filter(Boolean).join(" · ")||"Olive Vintage Gallery")}</p>${action}</div></div>
  </article>`;
}

function updateCategoryRepresentatives(){
  document.querySelectorAll("[data-category-image]").forEach(image=>{
    const category=image.dataset.categoryImage;
    const categoryRows=rows.filter(p=>p.category===category);
    const representative=categoryRows.find(p=>p.status==="available"&&(p.gallery_cover_image||p.images?.[0]))
      ||categoryRows.find(p=>p.gallery_cover_image||p.images?.[0]);
    if(!representative)return;
    image.src=representative.gallery_cover_image||representative.images[0];
    image.alt=`Representative listing: ${representative.title}`;
    const button=image.closest("[data-category-filter]");
    button?.setAttribute("aria-label",`Browse ${category}, represented by ${representative.title}`);
    button?.setAttribute("title",representative.title);
  });
}

function render(){
  const statusRows=activeFilter==="all"?rows:rows.filter(p=>p.status===activeFilter);
  const visible=activeCategory?statusRows.filter(p=>p.category===activeCategory):statusRows;
  const photoFirst=[...visible.filter(p=>p.images?.length),...visible.filter(p=>!p.images?.length)];
  grid.innerHTML=photoFirst.length?photoFirst.map(card).join(""):`<div class="collection-empty">No products in this view.</div>`;
  const categoryLabel=activeCategory?` in ${activeCategory}`:"";
  countEl.textContent=`${visible.length} ${activeFilter==="all"?"public records":activeFilter==="sold"?"sold works":"available works"}${categoryLabel}`;
  document.querySelectorAll("[data-category-count]").forEach(el=>{
    const category=el.dataset.categoryCount;
    const total=category?statusRows.filter(p=>p.category===category).length:statusRows.length;
    el.textContent=`${total} ${total===1?"work":"works"}`;
  });
  grid.querySelectorAll("[data-buy-product]").forEach(btn=>btn.addEventListener("click",()=>beginBuyNow(btn.dataset.buyProduct,btn)));
  bindProductImageGalleries(photoFirst,grid);
}

filters.forEach(btn=>btn.addEventListener("click",()=>{activeFilter=btn.dataset.collectionFilter;filters.forEach(b=>b.classList.toggle("active",b===btn));render();}));
categoryFilters.forEach(btn=>btn.addEventListener("click",()=>{
  activeCategory=btn.dataset.categoryFilter||"";
  categoryFilters.forEach(b=>{const selected=b===btn;b.classList.toggle("active",selected);b.setAttribute("aria-pressed",String(selected));});
  render();
  document.querySelector(".collection-controls")?.scrollIntoView({behavior:"smooth",block:"start"});
}));

async function boot(){
  try{
    const [inventory,paymentsReady]=await Promise.all([getGalleryProducts({status:null}),getCheckoutEnabled()]);
    checkoutEnabled=paymentsReady;
    rows=inventory.filter(p=>["available","reserved","sold"].includes(p.status));
    updateCategoryRepresentatives();
    const available=rows.filter(p=>p.status==="available").length;
    const sold=rows.filter(p=>p.status==="sold").length;
    document.querySelector('[data-collection-filter="available"]').textContent=`Available · ${available}`;
    document.querySelector('[data-collection-filter="sold"]').textContent=`Sold Archive · ${sold}`;
    document.querySelector('[data-collection-filter="all"]').textContent=`All Public · ${rows.length}`;
    render();
  }catch(error){grid.innerHTML=`<div class="collection-empty">The collection could not be loaded right now.</div>`;console.error(error);}
}
boot();

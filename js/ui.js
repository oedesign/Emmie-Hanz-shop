const WHATSAPP_NUMBER = "2348164186464"; // change to seller number (no +)

function fmtNaira(amount){
  try{
    return new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(amount);
  }catch{
    return "₦"+String(amount);
  }
}

function qs(sel, root=document){ return root.querySelector(sel); }
function qsa(sel, root=document){ return Array.from(root.querySelectorAll(sel)); }

function setActiveNav(){
  const path = location.pathname.split("/").pop() || "index.html";
  qsa("[data-nav]").forEach(a=>{
    const href=a.getAttribute("href");
    if(href===path) a.classList.add("active");
    else a.classList.remove("active");
  });
}

function setupHamburger(){
  const btn=qs("#hamburgerBtn");
  const menu=qs("#mobileMenu");
  if(!btn||!menu) return;
  btn.addEventListener("click", ()=>{
    const open=menu.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
}

function setupFloatingWhatsApp(){
  const floater=qs("#floatingWhatsApp");
  if(!floater) return;
  const showAfter=420;
  function onScroll(){
    if(window.scrollY>showAfter) floater.classList.add("show");
    else floater.classList.remove("show");
  }
  window.addEventListener("scroll", onScroll, {passive:true});
  onScroll();
}

function toast(msg){
  const t=qs("#toast");
  if(!t) return;
  t.textContent=msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t=setTimeout(()=>t.classList.remove("show"), 1800);
}

// Cart (LocalStorage)
const CART_KEY="oe_cart";

function readCart(){
  try{
    const raw=localStorage.getItem(CART_KEY);
    const cart=raw?JSON.parse(raw):[];
    return Array.isArray(cart)?cart:[];
  }catch{ return []; }
}
function writeCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}
function updateCartBadge(){
  const badge=qs("#cartBadge");
  if(!badge) return;
  const cart=readCart();
  const count=cart.reduce((s,it)=>s+(it.qty||0),0);
  badge.textContent=String(count);
  badge.style.display=count>0?"flex":"none";
}

function addToCart(productId, qty=1){
  const cart=readCart();
  const existing=cart.find(it=>it.id===productId);
  if(existing) existing.qty+=qty;
  else cart.push({id:productId, qty});
  writeCart(cart);
}
function removeFromCart(productId){
  writeCart(readCart().filter(it=>it.id!==productId));
}
function setQty(productId, qty){
  const cart=readCart();
  const item=cart.find(it=>it.id===productId);
  if(!item) return;
  item.qty=Math.max(1, Math.min(99, qty));
  writeCart(cart);
}

function cartLines(){
  const cart=readCart();
  return cart.map(line=>{
    const p=PRODUCTS.find(x=>x.id===line.id);
    if(!p) return null;
    return {...line, product:p, lineTotal:p.price*line.qty};
  }).filter(Boolean);
}
function cartTotals(){
  const lines=cartLines();
  const subtotal=lines.reduce((s,l)=>s+l.lineTotal,0);
  const delivery=0;
  const total=subtotal+delivery;
  return {lines, subtotal, delivery, total};
}

function buildWhatsAppOrderMessage({customerName, customerPhone, deliveryLocation, note}){
  const {lines, subtotal, total}=cartTotals();
  const items=lines.map(l=>`- ${l.product.name} x${l.qty} = ${fmtNaira(l.lineTotal)}`).join("\n");

  const parts=[
    "Hello! I want to order the following items:",
    "",
    items || "- (No items selected)",
    "",
    `Subtotal: ${fmtNaira(subtotal)}`,
    `Total: ${fmtNaira(total)}`,
    "",
    "Customer details:",
    `Name: ${customerName || "-"}`,
    `Phone: ${customerPhone || "-"}`,
    `Delivery Location: ${deliveryLocation || "-"}`,
    note ? `Note: ${note}` : null
  ].filter(Boolean);

  return parts.join("\n");
}

function openWhatsAppChat(text){
  const base=`https://wa.me/${WHATSAPP_NUMBER}`;
  const url=text ? `${base}?text=${encodeURIComponent(text)}` : base;
  window.open(url, "_blank");
}
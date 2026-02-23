document.addEventListener("DOMContentLoaded", ()=>{
  setActiveNav();
  setupHamburger();
  setupFloatingWhatsApp();
  updateCartBadge();

  const y=qs("#year");
  if(y) y.textContent=new Date().getFullYear();

  const page=document.body.dataset.page;
  if(page==="home") initHome();
  if(page==="shop") initShop();
  if(page==="cart") initCart();
  if(page==="contact") initContact();
});

function initHome(){
  const featured=qs("#featuredGrid");
  if(!featured) return;
  const picks=PRODUCTS.slice(0,6);
  featured.innerHTML=picks.map(productCardHTML).join("");

  featured.addEventListener("click",(e)=>{
    const add=e.target.closest("[data-add]");
    const view=e.target.closest("[data-view]");
    if(add){
      addToCart(add.getAttribute("data-add"),1);
      toast("Added to cart ✅");
    }else if(view){
      openProductModal(view.getAttribute("data-view"));
    }
  });
}

function initShop(){
  const cat=qs("#categorySelect");
  const sort=qs("#sortSelect");
  const q=qs("#searchInput");
  const grid=qs("#productGrid");
  if(!cat||!grid) return;

  cat.innerHTML=CATEGORIES.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

  const state=readShopState();
  cat.value=state.category;
  sort.value=state.sort;
  q.value=state.q;

  function render(){
    const category=cat.value;
    const query=q.value.trim().toLowerCase();
    const sortVal=sort.value;

    writeShopState({category, q:q.value, sort:sortVal});

    let list=[...PRODUCTS];
    if(category!=="All") list=list.filter(p=>p.category===category);
    if(query) list=list.filter(p=>(p.name+" "+p.category).toLowerCase().includes(query));

    if(sortVal==="price_asc") list.sort((a,b)=>a.price-b.price);
    if(sortVal==="price_desc") list.sort((a,b)=>b.price-a.price);
    if(sortVal==="name_asc") list.sort((a,b)=>a.name.localeCompare(b.name));

    grid.innerHTML=list.map(productCardHTML).join("");
    const c=qs("#resultsCount");
    if(c) c.textContent=`${list.length} item(s)`;
  }

  ["change","input"].forEach(evt=>{
    cat.addEventListener(evt,render);
    sort.addEventListener(evt,render);
    q.addEventListener(evt,render);
  });

  grid.addEventListener("click",(e)=>{
    const add=e.target.closest("[data-add]");
    const view=e.target.closest("[data-view]");
    if(add){
      addToCart(add.getAttribute("data-add"),1);
      toast("Added to cart ✅");
    }else if(view){
      openProductModal(view.getAttribute("data-view"));
    }
  });

  const backdrop=qs("#modalBackdrop");
  if(backdrop){
    backdrop.addEventListener("click",(e)=>{ if(e.target===backdrop) closeModal(); });
  }
  const close=qs("#modalClose");
  if(close) close.addEventListener("click", closeModal);

  render();
}

function readShopState(){
  try{
    const raw=localStorage.getItem("oe_shop_state");
    const s=raw?JSON.parse(raw):{};
    return {category:s.category||"All", q:s.q||"", sort:s.sort||"featured"};
  }catch{
    return {category:"All", q:"", sort:"featured"};
  }
}
function writeShopState(state){
  localStorage.setItem("oe_shop_state", JSON.stringify(state));
}

function openProductModal(id){
  const p=PRODUCTS.find(x=>x.id===id);
  if(!p) return;
  const b=qs("#modalBackdrop");
  if(!b) return;

  qs("#modalTitle").textContent=p.name;
  const img=qs("#modalImg");
  img.src=p.image; img.alt=p.name;
  qs("#modalPrice").textContent=fmtNaira(p.price);
  qs("#modalCategory").textContent=p.category;
  qs("#modalSpecs").innerHTML=(p.specs||[]).map(s=>`<li>${escapeHtml(s)}</li>`).join("");

  qs("#modalAddBtn").onclick=()=>{
    addToCart(p.id,1);
    toast("Added to cart ✅");
  };
  qs("#modalBuyBtn").onclick=()=>{
    addToCart(p.id,1);
    toast("Added to cart ✅");
    location.href="cart.html";
  };

  b.classList.add("open");
  b.setAttribute("aria-hidden","false");
}
function closeModal(){
  const b=qs("#modalBackdrop");
  if(!b) return;
  b.classList.remove("open");
  b.setAttribute("aria-hidden","true");
}

function initCart(){
  renderCart();

  const wa=qs("#checkoutWhatsAppBtn");
  if(wa){
    wa.addEventListener("click", ()=>{
      if(readCart().length===0){ toast("Your cart is empty."); return; }
      const message=buildWhatsAppOrderMessage({
        customerName: qs("#custName")?.value?.trim()||"",
        customerPhone: qs("#custPhone")?.value?.trim()||"",
        deliveryLocation: qs("#custLocation")?.value?.trim()||"",
        note: qs("#custNote")?.value?.trim()||""
      });
      openWhatsAppChat(message);
    });
  }

  const clear=qs("#clearCartBtn");
  if(clear){
    clear.addEventListener("click", ()=>{
      writeCart([]);
      renderCart();
      toast("Cart cleared.");
    });
  }
}

function renderCart(){
  const tbody=qs("#cartBody");
  const empty=qs("#emptyCart");
  const sumSubtotal=qs("#sumSubtotal");
  const sumDelivery=qs("#sumDelivery");
  const sumTotal=qs("#sumTotal");
  if(!tbody) return;

  const {lines, subtotal, delivery, total}=cartTotals();

  if(lines.length===0){
    tbody.innerHTML="";
    if(empty) empty.style.display="block";
  }else{
    if(empty) empty.style.display="none";
    tbody.innerHTML=lines.map(l=>`
      <tr>
        <td>
          <div class="flex" style="align-items:center">
            <div style="width:54px;height:42px;border-radius:12px;border:1px solid rgba(226,232,240,.9);background:linear-gradient(135deg, rgba(11,92,255,.10), rgba(103,232,249,.12));display:flex;align-items:center;justify-content:center;overflow:hidden;">
              <img src="${escapeAttr(l.product.image)}" alt="${escapeAttr(l.product.name)}" style="width:80%;filter: drop-shadow(0 10px 18px rgba(2,6,23,.22));">
            </div>
            <div>
              <div style="font-weight:900;letter-spacing:-.01em">${escapeHtml(l.product.name)}</div>
              <div class="small">${escapeHtml(l.product.category)}</div>
            </div>
          </div>
        </td>
        <td class="price">${fmtNaira(l.product.price)}</td>
        <td>
          <div class="qty">
            <button type="button" data-dec="${escapeAttr(l.product.id)}" aria-label="Decrease quantity">−</button>
            <input type="text" value="${l.qty}" inputmode="numeric" data-qty="${escapeAttr(l.product.id)}" aria-label="Quantity">
            <button type="button" data-inc="${escapeAttr(l.product.id)}" aria-label="Increase quantity">+</button>
          </div>
        </td>
        <td class="price">${fmtNaira(l.lineTotal)}</td>
        <td><button class="btn danger" type="button" data-remove="${escapeAttr(l.product.id)}">Remove</button></td>
      </tr>
    `).join("");
  }

  if(sumSubtotal) sumSubtotal.textContent=fmtNaira(subtotal);
  if(sumDelivery) sumDelivery.textContent=fmtNaira(delivery);
  if(sumTotal) sumTotal.textContent=fmtNaira(total);

  tbody.onclick=(e)=>{
    const inc=e.target.closest("[data-inc]");
    const dec=e.target.closest("[data-dec]");
    const rem=e.target.closest("[data-remove]");
    if(inc){
      const id=inc.getAttribute("data-inc");
      const line=readCart().find(it=>it.id===id);
      if(line) setQty(id,(line.qty||1)+1);
      renderCart(); return;
    }
    if(dec){
      const id=dec.getAttribute("data-dec");
      const line=readCart().find(it=>it.id===id);
      if(line) setQty(id,(line.qty||1)-1);
      renderCart(); return;
    }
    if(rem){
      removeFromCart(rem.getAttribute("data-remove"));
      renderCart();
      toast("Removed.");
    }
  };

  tbody.oninput=(e)=>{
    const inp=e.target.closest("[data-qty]");
    if(!inp) return;
    const id=inp.getAttribute("data-qty");
    const val=parseInt(inp.value.replace(/\D/g,""),10);
    if(Number.isFinite(val)&&val>0){
      setQty(id,val);
      renderCart();
    }
  };
}

function initContact(){
  const btn=qs("#contactWhatsAppBtn");
  if(!btn) return;
  btn.addEventListener("click", ()=>{
    const name=qs("#cName")?.value?.trim()||"";
    const msg=qs("#cMessage")?.value?.trim()||"";
    const text=`Hello! My name is ${name||"—"}.${msg? "\n\nMessage:\n"+msg:""}`;
    openWhatsAppChat(text);
  });
}

// helpers
function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#39;");
}
function escapeAttr(str){ return escapeHtml(str); }

function productCardHTML(p){
  return `
    <article class="card product">
      <div class="thumb">
        <span class="tag">${escapeHtml(p.tag || p.category)}</span>
        <img loading="lazy" src="${escapeAttr(p.image)}" alt="${escapeAttr(p.name)}">
      </div>
      <div class="body">
        <h3 class="title">${escapeHtml(p.name)}</h3>
        <div class="meta">
          <span class="price">${fmtNaira(p.price)}</span>
          <span class="small">${escapeHtml(p.category)}</span>
        </div>
        <div class="actions">
          <button class="btn ghost" type="button" data-view="${escapeAttr(p.id)}">View</button>
          <button class="btn primary" type="button" data-add="${escapeAttr(p.id)}">Add</button>
        </div>
      </div>
    </article>
  `;
}

/* script.js - populate menu, handle sizes, cart and dev hotkey */

async function fetchMenu(){
  try{
    const res = await fetch('/api/menu');
    if(!res.ok) return;
    const data = await res.json();
    populateMenu(data);
  }catch(e){ console.error(e); }
}

function mkCard(item, type){
  const div = document.createElement('div');
  div.className = 'card';
  div.innerHTML = `
    <img src="${item.img.replace('/static/images','/static/images')}" alt="${item.name}">
    <h3>${item.name}</h3>
    <p>${item.desc||''}</p>
    <div class="size-options" data-id="${item.id}">
      <button class="size-btn active" data-size="6">6</button>
      <button class="size-btn" data-size="8">8</button>
      <button class="size-btn" data-size="12">12</button>
    </div>
    <div class="price">R$ <span class="price-val">${(item.base_price||item.price||0).toFixed(2)}</span></div>
    <button class="add-to-cart">Adicionar</button>
  `;
  // size toggle
  div.querySelectorAll('.size-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const parent = btn.parentElement;
      parent.querySelectorAll('.size-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      const size = btn.dataset.size;
      const priceEl = div.querySelector('.price-val');
      let val=0;
      if(size==='6') val = 18.99;
      else if(size==='8') val = 29.99;
      else val = 38.79;
      priceEl.textContent = val.toFixed(2);
    });
  });
  // add to cart
  div.querySelector('.add-to-cart').addEventListener('click', async ()=>{
    const size = div.querySelector('.size-btn.active').dataset.size;
    const price = parseFloat(div.querySelector('.price-val').textContent);
    const payload = { id: item.id, size: size, qty: 1 };
    const res = await fetch('/api/add', { method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    const j = await res.json();
    if(j.status==='ok'){
      updateCart(j.cart);
      showToast('Adicionado ao carrinho');
    } else alert(j.message||'Erro');
  });
  return div;
}

function populateMenu(data){
  const pg = document.getElementById('pizzas-grid');
  const bg = document.getElementById('bebidas-grid');
  const dg = document.getElementById('doces-grid');
  pg.innerHTML=''; bg.innerHTML=''; dg.innerHTML='';
  (data.pizzas||[]).forEach(p=> pg.appendChild(mkCard(p,'pizza')));
  (data.bebidas||[]).forEach(b=> bg.appendChild(mkCard(b,'bebida')));
  (data.doces||[] || []).forEach(d=> dg.appendChild(mkCard(d,'doce')));
  refreshCartUI();
}

function refreshCartUI(){
  fetch('/api/cart').then(r=>r.json()).then(cart=>{
    const count = Object.values(cart).reduce((a,i)=>a+i.qty,0);
    document.getElementById('cart-count').textContent = count;
    const itemsDiv = document.getElementById('cart-items');
    itemsDiv.innerHTML='';
    let subtotal=0;
    for(const k in cart){
      const it = cart[k];
      subtotal += it.price*it.qty;
      const el = document.createElement('div');
      el.innerHTML = `<div><strong>${it.name} (${it.size||''})</strong> x ${it.qty} — R$ ${ (it.price*it.qty).toFixed(2) }</div>`;
      itemsDiv.appendChild(el);
    }
    const summary = document.getElementById('cart-summary');
    if(summary) summary.innerText = `Subtotal: R$ ${subtotal.toFixed(2)} — Frete: R$ 2.50`;
  });
}

function goToCheckout(){ location.href='/checkout'; }

function showToast(msg){
  const f = document.createElement('div');
  f.className='feedback'; f.textContent = msg;
  document.body.appendChild(f);
  setTimeout(()=>f.remove(),1600);
}

/* promo click hides promos and shows menu */
document.addEventListener('DOMContentLoaded', ()=>{
  const promos = document.getElementById('promos');
  if(promos){
    promos.style.cursor='pointer';
    promos.addEventListener('click', ()=>{
      promos.style.display='none';
      fetchMenu();
    });
  } else {
    // directly fetch
    fetchMenu();
  }
  // dev hotkey: alt+m open dev page
  document.addEventListener('keydown',(e)=>{
    if(e.altKey && (e.key==='m' || e.key==='M')){
      window.location.href='/dev.html';
    }
  });
});

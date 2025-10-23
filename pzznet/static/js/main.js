async function api(path, method='GET', body=null){
  const opts = { method, headers: {} };
  if(body){ opts.headers['Content-Type']='application/json'; opts.body = JSON.stringify(body); }
  const res = await fetch(path, opts);
  return res.json();
}
function setCart(cart){ localStorage.setItem('pizzanet_cart', JSON.stringify(cart||[])); updateCartCount(); }
function getCart(){ return JSON.parse(localStorage.getItem('pizzanet_cart')||'[]'); }
function updateCartCount(){ const el = document.getElementById('cart-count'); if(el) el.innerText = getCart().length; }
function addToCart(item){ const c = getCart(); c.push(item); setCart(c); animateAddToCart(); }
function animateAddToCart(){ const el = document.createElement('div'); el.className='add-fly'; el.innerText='Adicionado!'; document.body.appendChild(el); setTimeout(()=> el.classList.add('show'),10); setTimeout(()=> el.classList.remove('show'),1000); setTimeout(()=> el.remove(),1400); }
document.addEventListener('DOMContentLoaded', ()=> updateCartCount());
async function doRegister(formEl){ const name = formEl.querySelector('[name=name]').value; const email = formEl.querySelector('[name=email]').value; const cpf = formEl.querySelector('[name=cpf]').value; const password = formEl.querySelector('[name=password]').value; const res = await api('/api/register','POST',{name,email,cpf,password}); if(res.ok){ window.location.href='/compra'; } else { alert('Erro ao registrar: '+(res.error||'')) } }
async function doLogin(formEl){ const email = formEl.querySelector('[name=email]').value; const password = formEl.querySelector('[name=password]').value; const res = await api('/api/login','POST',{email,password}); if(res.ok){ window.location.href='/compra'; } else { alert('Login inválido'); } }
async function lookupCEP(cep){ if(!cep) return null; cep = cep.replace(/\D/g,''); if(cep.length!==8) return null; try{ const res = await api('/api/cep/'+cep); if(res.ok) return res.data; return null; }catch(e){ return null; } }

// Nexara Store - static site logic (localStorage). Admin limited to ardiasaffiliate@gmail.com
const ADMIN_EMAIL = "ardiasaffiliate@gmail.com";

function uid(){ return Math.random().toString(36).slice(2,9); }
function orderCode(){ return 'NEX10-' + Date.now().toString(36).toUpperCase().slice(-6) + '-' + Math.random().toString(36).slice(2,6).toUpperCase(); }

async function seedIfEmpty(){
  const p = localStorage.getItem('nex_products');
  if(!p){
    try{
      const res = await fetch('products.json');
      const arr = await res.json();
      localStorage.setItem('nex_products', JSON.stringify(arr));
    }catch(e){
      console.warn('seed failed', e);
    }
  }
}

function getProducts(){ return JSON.parse(localStorage.getItem('nex_products')||'[]'); }
function saveProducts(arr){ localStorage.setItem('nex_products', JSON.stringify(arr)); }
function getOrders(){ return JSON.parse(localStorage.getItem('nex_orders')||'[]'); }
function saveOrders(arr){ localStorage.setItem('nex_orders', JSON.stringify(arr)); }
function currentUser(){ return JSON.parse(sessionStorage.getItem('nex_user')||'null'); }
function setCurrentUser(u){ sessionStorage.setItem('nex_user', JSON.stringify(u)); updateNav(); }

function updateNav(){
  const u = currentUser();
  document.querySelectorAll('#adminLink, #adminLink2, #adminLink3').forEach(el=>{ if(el) el.style.display = (u && u.email===ADMIN_EMAIL)?'inline-block':'none'; });
  document.querySelectorAll('#loginLink, #loginLink2, #loginLink3').forEach(el=>{ if(el) el.style.display = u ? 'none' : 'inline-block'; });
}

async function renderProductGrid(){
  await seedIfEmpty();
  const grid = document.getElementById('productGrid');
  if(!grid) return;
  const products = getProducts();
  grid.innerHTML = '';
  products.forEach(p=>{
    const div = document.createElement('div'); div.className='product';
    div.innerHTML = `<img src="${p.image}" alt="${p.title}"><h3>${p.title}</h3>
      <div class="price">Rp ${Number(p.price).toLocaleString()}</div>
      <div class="stock">${p.stock>1000?'999+':'Stok: '+p.stock}</div>
      <div style="margin-top:8px"><a class="btn" href="product.html?id=${p.id}">Detail & Beli</a></div>`;
    grid.appendChild(div);
  });
  updateNav();
}

function readQuery(key){
  const q = location.search.substring(1).split('&').map(s=>s.split('=').map(decodeURIComponent));
  const map = {}; q.forEach(kv=>{ if(kv[0]) map[kv[0]] = kv[1]||''; });
  return map[key];
}

function renderProductDetail(){
  const id = readQuery('id');
  if(!id) return;
  const products = getProducts();
  const p = products.find(x=>x.id===id);
  const box = document.getElementById('detail');
  if(!p || !box) return;
  box.innerHTML = `
    <div class="product-detail card">
      <img src="${p.image}" alt="${p.title}">
      <div style="flex:1">
        <h2>${p.title}</h2>
        <div class="price">Rp ${Number(p.price).toLocaleString()}</div>
        <div class="stock">${p.stock>1000?'999+':'Stok: '+p.stock}</div>
        <p style="margin-top:12px">${p.description||''}</p>
        <div class="form-row" id="conditional"></div>
        <div class="form-row"><label>Jumlah</label><input id="qty" type="number" min="1" value="1"></div>
        <div style="margin-top:12px"><button class="btn" id="buyNow">Beli / Checkout</button></div>
      </div>
    </div>`;

  const cond = document.getElementById('conditional');
  if(p.type==='gamepass') cond.innerHTML = '<label>Username Roblox (wajib)</label><input id="r_username">';
  else if(p.type==='joki') cond.innerHTML = '<label>Username Roblox (wajib)</label><input id="r_username"><label>Password Roblox (wajib)</label><input id="r_password" type="password"><div class="card small" style="margin-top:8px">Mohon tidak login ke game saat joki sedang diproses.</div>';

  document.getElementById('buyNow').onclick = ()=>{
    const user = currentUser();
    if(!user) return alert('Silakan login terlebih dahulu (Login > Login pada navbar).');
    const qty = Number(document.getElementById('qty').value)||1;
    const username = document.getElementById('r_username')?document.getElementById('r_username').value:'';
    const password = document.getElementById('r_password')?document.getElementById('r_password').value:'';
    if(p.type==='gamepass' && !username) return alert('Isi username Roblox untuk gamepass.');
    if(p.type==='joki' && (!username || !password)) return alert('Isi username & password Roblox untuk joki.');
    // create order
    const orders = getOrders();
    const code = orderCode();
    const order = { id: uid(), code, productId: p.id, title: p.title, buyer: user.email, qty, price: p.price, total: p.price*qty, status: p.type==='joki'?'sedang di proses':'menunggu pembayaran', createdAt: new Date().toISOString(), meta:{username:username||null, password:password||null}, rating:null, comment:null };
    orders.push(order); saveOrders(orders);
    // update stock
    const prods = getProducts(); const idx = prods.findIndex(x=>x.id===p.id); if(idx>=0){ prods[idx].stock = Math.max(0, prods[idx].stock - qty); saveProducts(prods); }
    // go to checkout with order id in hash
    location.href = 'checkout.html?id='+order.id;
  };
}

function renderCheckout(){
  const id = readQuery('id'); if(!id) return;
  const orders = getOrders(); const o = orders.find(x=>x.id===id); if(!o) return;
  const box = document.getElementById('checkoutBox'); if(!box) return;
  box.innerHTML = `<div><strong>Order:</strong> ${o.code}</div><div><strong>Produk:</strong> ${o.title}</div><div><strong>Total:</strong> Rp ${Number(o.total).toLocaleString()}</div><div style="margin-top:12px"><a class="btn" href="payment.html?id=${o.id}">Pilih Pembayaran</a></div>`;
}

function renderPayment(){
  const id = readQuery('id'); if(!id) return;
  const orders = getOrders(); const o = orders.find(x=>x.id===id); if(!o) return;
  const box = document.getElementById('paymentBox'); if(!box) return;
  box.innerHTML = `<div><strong>Order:</strong> ${o.code}</div><div><strong>Total:</strong> Rp ${Number(o.total).toLocaleString()}</div><div style="margin-top:8px"><p>Scan QRIS atau transfer via Dana (demo)</p></div>`;
  const paidBtn = document.getElementById('paidBtn'); if(paidBtn) paidBtn.onclick = ()=>{
    const all = getOrders(); const idx = all.findIndex(x=>x.id===id); if(idx>=0){ all[idx].status='dibayar'; saveOrders(all); alert('Ditandai dibayar (demo). Lihat Pesanan.'); location.href='orders.html'; }
  };
}

function renderOrdersPage(){
  const list = document.getElementById('ordersList'); if(!list) return;
  const user = currentUser(); if(!user){ list.innerHTML = '<div class="card">Silakan login untuk melihat pesanan.</div>'; return; }
  const orders = getOrders().filter(o=>o.buyer===user.email);
  if(orders.length===0) list.innerHTML='<div class="card">Belum ada pesanan.</div>';
  else{
    list.innerHTML=''; orders.forEach(o=>{
      const el = document.createElement('div'); el.className='card'; el.innerHTML = `<div><strong>${o.title}</strong> <span style="float:right">${o.code}</span></div><div>Status: ${o.status}</div><div>Total: Rp ${Number(o.total).toLocaleString()}</div>`;
      if(!o.rating) el.innerHTML += `<div style="margin-top:8px"><button class="btn" onclick="rateOrder('${o.id}')">Beri Rating</button></div>`;
      list.appendChild(el);
    });
  }
}

function rateOrder(id){
  const r = prompt('Masukkan rating 1-5:','5'); if(!r) return; const c = prompt('Komentar (opsional):','');
  const all = getOrders(); const idx = all.findIndex(x=>x.id===id); if(idx>=0){ all[idx].rating = Number(r); all[idx].comment = c; saveOrders(all); alert('Terima kasih!'); renderOrdersPage(); }
}

// Login handling
document.addEventListener('DOMContentLoaded', ()=>{
  // seed and update nav
  seedIfEmpty().then(()=>{
    updateNav();
    if(document.getElementById('productGrid')) renderProductGrid();
    if(document.getElementById('detail')) renderProductDetail();
    if(document.getElementById('checkoutBox')) renderCheckout();
    if(document.getElementById('paymentBox')) renderPayment();
    if(document.getElementById('ordersList')) renderOrdersPage();
    if(document.getElementById('adminProducts')) renderAdmin();
    // attach login form if exists
    const lf = document.getElementById('loginForm');
    if(lf){
      lf.onsubmit = e=>{ e.preventDefault(); const em = document.getElementById('email').value; const pw = document.getElementById('password').value; // demo: accept any password but mark admin only for exact email
        setCurrentUser({email:em}); if(em===ADMIN_EMAIL) alert('Login sebagai admin (demo)'); else alert('Login berhasil (demo)'); location.href='index.html'; };
      document.getElementById('logoutBtn').onclick = ()=>{ sessionStorage.removeItem('nex_user'); updateNav(); alert('Logout demo'); location.href='index.html';};
    }
  });
});

// Admin functions
function renderAdmin(){
  const user = currentUser();
  const notice = document.getElementById('adminNotice');
  if(!user || user.email!==ADMIN_EMAIL){ if(notice) notice.innerHTML = '<div class="card">Akses admin hanya untuk email khusus. Silakan login.</div>'; return; }
  if(notice) notice.innerHTML = '<div class="card">Anda login sebagai admin.</div>';
  const grid = document.getElementById('adminProducts'); if(!grid) return;
  const products = getProducts(); grid.innerHTML = '';
  products.forEach(p=>{
    const el = document.createElement('div'); el.className='product'; el.innerHTML = `<img src="${p.image}"><h3>${p.title}</h3><div>Rp ${Number(p.price).toLocaleString()}</div><div>Stok: ${p.stock>1000?'999+':p.stock}</div><div style="margin-top:8px"><button class="btn" onclick="deleteProduct('${p.id}')">Hapus</button></div>`;
    grid.appendChild(el);
  });
  // attach form
  const form = document.getElementById('productForm');
  if(form) form.onsubmit = e=>{ e.preventDefault();
    const name = document.getElementById('p_name').value; const type = document.getElementById('p_type').value; const price = Number(document.getElementById('p_price').value)||0;
    const stock = Number(document.getElementById('p_stock').value)||0; const desc = document.getElementById('p_desc').value||''; const file = document.getElementById('p_image').files[0];
    if(!name || !type){ return alert('Isi nama & type'); }
    if(file){
      const reader = new FileReader(); reader.onload = ()=>{ const arr = getProducts(); const obj = { id: uid(), title:name, type, price, stock, description:desc, image: reader.result }; arr.push(obj); saveProducts(arr); renderAdmin(); alert('Produk ditambahkan'); form.reset(); };
      reader.readAsDataURL(file);
    } else {
      const arr = getProducts(); const obj = { id: uid(), title:name, type, price, stock, description:desc, image: 'logo.jpg' }; arr.push(obj); saveProducts(arr); renderAdmin(); alert('Produk ditambahkan'); form.reset();
    }
  };
  document.getElementById('clearProducts').onclick = ()=>{ if(confirm('Hapus semua produk demo?')){ localStorage.removeItem('nex_products'); renderAdmin(); renderProductGrid(); } };
}

function deleteProduct(id){
  if(!confirm('Hapus produk?')) return;
  const arr = getProducts().filter(p=>p.id!==id); saveProducts(arr); renderAdmin(); renderProductGrid();
}

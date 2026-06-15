const SESSION_KEY = 'fe_session';
const ORDERS_KEY  = 'fe_orders';
const ITEMS_KEY   = 'fe_custom_items';

const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
if (!session) {
  window.location.href = 'login.html';
}

// Full original menu restored
const baseMenu = {
  meals: [
    { id:1, name:"Jollof Rice", price:25, emoji:"🍛", img:"foods\\jollof.jpg", desc:"Smoky party jollof with chicken", tag:"Popular" },
    { id:2, name:"Waakye", price:20, emoji:"🫘", img:"foods\\waakye.jpg", desc:"Rice and beans with spaghetti & stew", tag:"" },
    { id:3, name:"Fufu & Soup", price:30, emoji:"🥣", img:"foods\\fufu.jpg", desc:"Pounded fufu with light soup", tag:"Chef's pick" },
    { id:4, name:"Banku & Tilapia", price:35, emoji:"🐟", img:"foods\\banku.jpg", desc:"Grilled tilapia with hot pepper", tag:"" },
    { id:5, name:"Kelewele", price:15, emoji:"🍌", img:"download.jpg", desc:"Spiced fried plantain cubes", tag:"Spicy" },
    { id:6, name:"Fried Rice", price:25, emoji:"🍚", img:"https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&q=80", desc:"Ghanaian-style fried rice with veg", tag:"" }
  ],
  foodstuff: [
    { id:101, name:"Rice 10kg", price:120, emoji:"🌾", img:"https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80", desc:"Premium long grain white rice", tag:"" },
    { id:102, name:"Palm Oil 2L", price:50, emoji:"🛢️", img:"https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80", desc:"Pure red palm oil", tag:"" },
    { id:103, name:"Tomatoes 1kg", price:18, emoji:"🍅", img:"https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=400&q=80", desc:"Fresh plum tomatoes", tag:"Fresh" },
    { id:104, name:"Kontomire", price:12, emoji:"🥬", img:"foods\\konto.jpg", desc:"Fresh cocoyam leaves", tag:"Local" }
  ],
  drinks: [
    { id:201, name:"Sobolo", price:8, emoji:"🍹", img:"https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80", desc:"Hibiscus flower drink", tag:"Local" },
    { id:202, name:"Malt Drink", price:6, emoji:"🥤", img:"foods\\malt.jpg", desc:"Cold Malta Guinness", tag:"" },
    { id:203, name:"Coconut Water", price:10, emoji:"🥥", img:"foods\\coco.jpg", desc:"Fresh chilled coconut", tag:"Fresh" }
  ],
  snacks: [
    { id:301, name:"Bofrot", price:5, emoji:"🍩", img:"https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80", desc:"Ghanaian-style donuts, 4 pieces", tag:"Sweet" },
    { id:302, name:"Chin Chin", price:8, emoji:"🍿", img:"https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=400&q=80", desc:"Crunchy fried dough snack", tag:"" }
  ]
};

function assembleActiveMenu() {
  const customItems = JSON.parse(localStorage.getItem(ITEMS_KEY) || '[]');
  const dynamicMenu = JSON.parse(JSON.stringify(baseMenu));
  customItems.forEach(item => {
    if(dynamicMenu[item.category]) {
      dynamicMenu[item.category].push(item);
    }
  });
  return dynamicMenu;
}

let cart = [];
let network = 'mtn';
let currentActiveCategory = 'meals';
let clientSearchQuery = '';

if (session) {
  document.getElementById('user-name').textContent = session.name.split(' ')[0];
  document.getElementById('user-avatar').textContent = session.name.charAt(0).toUpperCase();
  document.getElementById('hero-greeting').textContent = `Hey ${session.name.split(' ')[0]}! What are you craving today?`;
  document.getElementById('del-name').value  = session.name;
  document.getElementById('del-phone').value = session.phone || '';
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = 'login.html';
}

function imgTag(src, alt, emoji) {
  const sanitizedSource = src ? src : 'transparent.png';
  return `<img src="${sanitizedSource}" alt="${alt}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/><div class="img-fallback" style="display:none">${emoji}</div>`;
}

function render(category) {
  if (category) currentActiveCategory = category;
  const computedStore = assembleActiveMenu();
  let productCollection = computedStore[currentActiveCategory] || [];

  if (clientSearchQuery) {
    productCollection = productCollection.filter(item => 
      item.name.toLowerCase().includes(clientSearchQuery) || 
      item.desc.toLowerCase().includes(clientSearchQuery)
    );
  }

  const outputGrid = document.getElementById('products');
  if(productCollection.length === 0) {
    outputGrid.innerHTML = `<div class="empty-cart" style="grid-column: 1/-1;"><p>No items match your search.</p></div>`;
    return;
  }

  outputGrid.innerHTML = productCollection.map(p => `
    <div class="card">
      <div class="card-img">
        ${imgTag(p.img, p.name, p.emoji)}
        ${p.tag ? `<span class="card-badge">${p.tag}</span>` : ''}
      </div>
      <div class="card-body">
        <div class="card-name">${p.name}</div>
        <div class="card-desc">${p.desc}</div>
        <div class="card-footer">
          <div class="card-price">GHS ${p.price}</div>
          <button class="add-btn" onclick="addToCart(${p.id})">+</button>
        </div>
      </div>
    </div>
  `).join('');
}

function switchCategory(cat, btn) {
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  render(cat);
}

function executeSearch(text) {
  clientSearchQuery = text.toLowerCase().trim();
  render();
}

function addToCart(id) {
  const store = assembleActiveMenu();
  const flattened = [...store.meals, ...store.foodstuff, ...store.drinks, ...store.snacks];
  const item = flattened.find(p => p.id === id);
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty++;
  else cart.push({ ...item, qty: 1 });
  updateCart();
  showToast(`${item.name} added to cart`);
}

function changeQty(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  updateCart();
}

function updateCart() {
  const count    = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const total    = subtotal + 5;

  document.getElementById('cart-count').textContent = count;
  document.getElementById('subtotal').textContent   = `GHS ${subtotal}`;
  document.getElementById('total').textContent      = `GHS ${total}`;
  document.getElementById('pay-amount').value       = total;

  const el = document.getElementById('cart-items');
  if (cart.length === 0) {
    el.innerHTML = `<div class="empty-cart"><div style="font-size:48px;opacity:0.3;margin-bottom:12px">🛒</div><p>Your cart is empty</p></div>`;
    return;
  }

  el.innerHTML = cart.map(i => `
    <div class="cart-item">
      <div class="cart-item-img">${imgTag(i.img, i.name, i.emoji)}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${i.name}</div>
        <div class="cart-item-price">GHS ${i.price * i.qty}</div>
      </div>
      <div class="qty-ctrl">
        <button class="qty-btn" onclick="changeQty(${i.id}, -1)">−</button>
        <span class="qty-num">${i.qty}</span>
        <button class="qty-btn" onclick="changeQty(${i.id}, 1)">+</button>
      </div>
    </div>
  `).join('');
}

function toggleCart() {
  document.getElementById('drawer').classList.toggle('open');
  document.getElementById('backdrop').classList.toggle('open');
}

function openCheckout() {
  if (cart.length === 0) { showToast('Your cart is empty!'); return; }
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('backdrop').classList.remove('open');
  showStep('delivery');
  document.getElementById('modal').classList.add('open');
}

function closeCheckout() {
  document.getElementById('modal').classList.remove('open');
  showStep('delivery');
}

function showStep(step) {
  ['delivery','payment','success'].forEach(s => {
    document.getElementById(`step-${s}`).style.display = s === step ? 'block' : 'none';
  });
}

function goToPayment() {
  const name  = document.getElementById('del-name').value.trim();
  const addr  = document.getElementById('del-addr').value.trim();
  const phone = document.getElementById('del-phone').value.trim();
  if (!name || !addr || !phone) { showToast('Please fill in all delivery details'); return; }
  document.getElementById('pay-phone').value = phone;
  showStep('payment');
}

function selectNetwork(n, btn) {
  network = n;
  document.querySelectorAll('.momo-btn').forEach(b => b.classList.remove('selected'));
  if (btn) btn.classList.add('selected');
}

let activeTrackerInterval = null;
let lastKnownStatus = 'pending';

function processPayment() {
  const phone = document.getElementById('pay-phone').value.trim();
  if (!phone) { showToast('Enter your mobile number'); return; }

  const btn = document.getElementById('pay-now-btn');
  btn.textContent = 'Processing…';
  btn.disabled = true;

  setTimeout(() => {
    const orderId = 'FE-' + Date.now().toString().slice(-6);
    document.getElementById('order-id').textContent = `Order #${orderId}`;

    const existingOrders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const newOrderPayload = {
      id: orderId,
      userId: session.id,
      customerName: document.getElementById('del-name').value.trim(),
      items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price, emoji: i.emoji })),
      total: cart.reduce((s,i) => s + i.price*i.qty, 0) + 5,
      network,
      phone,
      address: document.getElementById('del-addr').value,
      status: 'pending', // Starts as pending for admin approval
      date: new Date().toISOString()
    };
    
    existingOrders.push(newOrderPayload);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(existingOrders));

    lastKnownStatus = 'pending';
    listenToOrderStatus(orderId);

    cart = [];
    updateCart();
    btn.textContent = 'Pay now';
    btn.disabled = false;
    showStep('success');
  }, 1800);
}

function listenToOrderStatus(id) {
  if (activeTrackerInterval) clearInterval(activeTrackerInterval);

  activeTrackerInterval = setInterval(() => {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const activeTarget = orders.find(o => o.id === id);
    if (!activeTarget) return;

    // Trigger Notification if status changes
    if (activeTarget.status !== lastKnownStatus) {
      showToast(`🔔 Update: Your order is now ${activeTarget.status}!`);
      lastKnownStatus = activeTarget.status;
    }

    const trackerUI = document.getElementById('order-tracker-ui');

    if (activeTarget.status === 'declined') {
      trackerUI.innerHTML = `<div class="track-step" style="color:red; background:#fee2e2; border-left-color:red;">❌ Order Declined</div><p style="font-size:13px; color:var(--muted); margin-top:10px;">Please contact support or try ordering again.</p>`;
      clearInterval(activeTrackerInterval);
      return;
    }

    const stPending   = document.getElementById('t-step-pending');
    const stPreparing = document.getElementById('t-step-preparing');
    const stShipping  = document.getElementById('t-step-shipping');
    const stDelivered = document.getElementById('t-step-delivered');

    if(!stPending) return; 

    stPending.className   = 'track-step';
    stPreparing.className = 'track-step';
    stShipping.className  = 'track-step';
    stDelivered.className = 'track-step';

    if (activeTarget.status === 'pending') {
      stPending.className = 'track-step active';
    } else if (activeTarget.status === 'preparing') {
      stPending.className = 'track-step done';
      stPreparing.className = 'track-step active';
    } else if (activeTarget.status === 'shipping') {
      stPending.className = 'track-step done';
      stPreparing.className = 'track-step done';
      stShipping.className  = 'track-step active';
    } else if (activeTarget.status === 'delivered') {
      stPending.className = 'track-step done';
      stPreparing.className = 'track-step done';
      stShipping.className  = 'track-step done';
      stDelivered.className = 'track-step done';
      clearInterval(activeTrackerInterval);
    }
  }, 1000);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

render('meals');
updateCart();
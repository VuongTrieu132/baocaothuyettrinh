// 1. TRẠNG THÁI & BIẾN TOÀN CỤC
let isLoggedIn = false;
let currentUser = null;
let cart = [];
let favorites = [];
let orders = [];
let products = [];

// 2. KHỞI TẠO HỆ THỐNG CHUẨN ĐỒNG BỘ JSON
window.addEventListener('DOMContentLoaded', async () => {
    await loadProductsData();

    const savedLogin = localStorage.getItem('isLoggedIn');
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedLogin === 'true' && savedUser) {
        isLoggedIn = true;
        currentUser = JSON.parse(savedUser);
        updateUserIcon();
        
        const savedCart = localStorage.getItem(`cart_${currentUser.email}`);
        cart = savedCart ? JSON.parse(savedCart) : [];
        
        const savedFavs = localStorage.getItem(`fav_${currentUser.email}`);
        favorites = savedFavs ? JSON.parse(savedFavs) : [];
        
        const savedOrders = localStorage.getItem(`orders_${currentUser.email}`);
        orders = savedOrders ? JSON.parse(savedOrders) : [];
    }
    renderProducts();
    updateCartBadge();
});

// Hàm lấy dữ liệu từ file JSON độc lập qua Fetch API
async function loadProductsData() {
    try {
        const response = await fetch('products.json');
        if (!response.ok) {
            throw new Error('Không thể tải dữ liệu cấu trúc file products.json');
        }
        products = await response.json();
        console.log('Nạp dữ liệu JSON thành công:', products);
    } catch (error) {
        console.error('Lỗi khi nạp hệ thống dữ liệu JSON:', error);
    }
}

function requireLogin() {
    if (!isLoggedIn) {
        showToast('⚠️ Vui lòng đăng nhập để tiếp tục!', '#ffb142');
        setTimeout(() => showPage('login'), 1000);
        return false;
    }
    return true;
}

function updateUserIcon() {
    const userIcon = document.getElementById('user-icon');
    if (currentUser && userIcon) {
        const initial = currentUser.name.charAt(0).toUpperCase();
        userIcon.outerHTML = `
            <div id="user-icon" onclick="showUserMenu()" style="
                width: 32px; height: 32px;
                background: var(--primary-color);
                color: white;
                border-radius: 50%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                font-size: 0.9rem;
                cursor: pointer;
                margin-left: 20px;
            ">${initial}</div>
        `;
    }
}

function showUserMenu() {
    const existing = document.getElementById('user-menu');
    if (existing) { existing.remove(); return; }

    const menu = document.createElement('div');
    menu.id = 'user-menu';
    menu.className = 'user-menu';
    menu.innerHTML = `
        <div class="user-menu-info">
            <div class="user-menu-avatar">${currentUser.name.charAt(0).toUpperCase()}</div>
            <div>
                <div class="user-menu-name">${currentUser.name}</div>
                <div class="user-menu-email">${currentUser.email}</div>
            </div>
        </div>
        <hr class="user-menu-divider">
        <button class="user-menu-logout" onclick="logout()">Đăng xuất</button>
    `;
    document.body.appendChild(menu);

    setTimeout(() => {
        document.addEventListener('click', function handler(e) {
            if (!menu.contains(e.target) && e.target.id !== 'user-icon') {
                menu.remove();
                document.removeEventListener('click', handler);
            }
        });
    }, 100);
}

// 3. ĐIỀU HƯỚNG TRANG
function showPage(pageId) {
    if ((pageId === 'cart' || pageId === 'favorite' || pageId === 'checkout') && !isLoggedIn) {
        showToast('⚠️ Vui lòng đăng nhập để tiếp tục!', '#ffb142');
        setTimeout(() => {
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            document.getElementById('login').classList.add('active');
        }, 1000);
        return;
    }
    
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (pageId === 'cart') {
        renderCart();
        renderOrders();
    }
    if (pageId === 'favorite') renderFavorites();
    if (pageId === 'menu')     renderProducts();
    if (pageId === 'search') {
        renderSearch();
        setTimeout(() => document.getElementById('search-input').focus(), 100);
    }
}

// 4. QUẢN LÝ SẢN PHẨM & TÌM KIẾM
function renderProducts() {
    const list = document.getElementById('product-list');
    if (!list) return;
    list.innerHTML = products.map(p => `
        <div class="card">
            <img src="${p.img}" alt="${p.name}">
            <div class="card-content"> 
                <h3>${p.name}</h3>
                <p class="price">${p.price.toLocaleString('vi-VN')}đ</p>
                <div class="card-buttons">
                    <button class="btn-add" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
                    <button class="btn-fav" onclick="toggleFavorite(${p.id})">
                        <img src="${favorites.some(f => f.id === p.id) ? 'icons/heart-filled.svg' : 'icons/heart.svg'}" class="icon-custom-btn">
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderSearch() {
    const keyword = document.getElementById('search-input').value.trim().toLowerCase();
    const resultsDiv = document.getElementById('search-results');
    const emptyMsg   = document.getElementById('search-empty');

    if (!keyword) {
        resultsDiv.innerHTML = '';
        emptyMsg.style.display = 'none';
        return;
    }

    const found = products.filter(p => p.name.toLowerCase().includes(keyword));

    if (found.length === 0) {
        resultsDiv.innerHTML = '';
        emptyMsg.style.display = 'block';
        return;
    }

    emptyMsg.style.display = 'none';
    resultsDiv.innerHTML = found.map(p => `
        <div class="card">
            <img src="${p.img}" alt="${p.name}">
            <div class="card-content">
                <h3>${p.name}</h3>
                <p class="price">${p.price.toLocaleString('vi-VN')}đ</p>
                <div class="card-buttons">
                    <button class="btn-add" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
                    <button class="btn-fav" onclick="toggleFavorite(${p.id})">
                        <img src="${favorites.some(f => f.id === p.id) ? 'icons/heart-filled.svg' : 'icons/heart.svg'}" class="icon-custom-btn">
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// 5. QUẢN LÝ GIỎ HÀNG
function addToCart(productId) {
    if (!requireLogin()) return;   
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    cart.push(product);
    localStorage.setItem(`cart_${currentUser.email}`, JSON.stringify(cart));
    updateCartBadge();
    showToast(`✅ Đã thêm "${product.name}" vào giỏ!`);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    if (currentUser) {
        localStorage.setItem(`cart_${currentUser.email}`, JSON.stringify(cart));
    }
    updateCartBadge();
    renderCart();
}

function updateCartBadge() {
    const badge = document.getElementById('cart-count');
    if (badge) badge.innerText = cart.length;
}

function renderCart() {
    const cartDiv   = document.getElementById('cart-items');
    const totalSpan = document.getElementById('total-price');
    if (!cartDiv || !totalSpan) return;

    if (cart.length === 0) {
        cartDiv.innerHTML = '<p class="empty-msg"><i class="fas fa-shopping-cart" style="font-size:2rem;color:#ccc;"></i><br><br>Giỏ hàng đang trống.</p>';
        totalSpan.innerText = '0đ';
        return;
    }

    let total = 0;
    cartDiv.innerHTML = cart.map((item, i) => {
        total += item.price;
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <img src="${item.img}" alt="${item.name}">
                    <span>${item.name}</span>
                </div>
                <div>
                    <span style="margin-right:15px;">${item.price.toLocaleString('vi-VN')}đ</span>
                    <button class="btn-remove" onclick="removeFromCart(${i})">
                        <img src="icons/trash.svg" alt="Xóa" class="icon-trash">
                    </button>
                </div>
            </div>
        `;
    }).join('');
    totalSpan.innerText = total.toLocaleString('vi-VN') + 'đ';
}

// 6. QUẢN LÝ MÓN ĂN YÊU THÍCH
function toggleFavorite(productId) {
    if (!requireLogin()) return;
    const idx = favorites.findIndex(f => f.id === productId);
    if (idx === -1) {
        const product = products.find(p => p.id === productId);
        if (product) favorites.push(product);
    } else {
        favorites.splice(idx, 1);
    }
    localStorage.setItem(`fav_${currentUser.email}`, JSON.stringify(favorites));
    
    renderProducts();
    renderSearch();
    if (document.getElementById('favorite').classList.contains('active')) {
        renderFavorites();
    }
}

function renderFavorites() {
    const favList = document.getElementById('favorite-list');
    if (!favList) return;
    
    if (favorites.length === 0) {
        favList.innerHTML = '<p class="empty-msg"><i class="fas fa-heart-broken" style="font-size:2rem;color:#ccc;"></i><br><br>Chưa có món ăn yêu thích nào.</p>';
        return;
    }
    favList.innerHTML = `<div class="product-grid">` +
        favorites.map(p => `
            <div class="card">
                <img src="${p.img}" alt="${p.name}">
                <div class="card-content">
                    <h3>${p.name}</h3>
                    <p class="price">${p.price.toLocaleString('vi-VN')}đ</p>
                    <div class="card-buttons">
                        <button class="btn-add" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
                        <button class="btn-fav" onclick="toggleFavorite(${p.id})">
                            <img src="icons/heart-filled.svg" class="icon-custom-btn">
                        </button>
                    </div>
                </div>
            </div>
        `).join('') + `</div>`;
}

// 7. XỬ LÝ ĐƠN HÀNG & THANH TOÁN 
function submitOrder() {
    const name    = document.getElementById('input-name').value.trim();
    const phone   = document.getElementById('input-phone').value.trim();
    const address = document.getElementById('input-address').value.trim();
    const payment = document.getElementById('input-payment').value;

    if (!name || !phone || !address) {
        showToast('⚠️ Vui lòng điền đầy đủ thông tin!', '#ffb142');
        return;
    }

    if (cart.length === 0) {
        showToast('⚠️ Giỏ hàng trống, không thể đặt hàng!', '#ffb142');
        return;
    }

    const totalAmount = cart.reduce((sum, item) => sum + item.price, 0);
    const newOrder = {
        id: Date.now(),
        name: name,
        phone: phone,
        address: address,
        payment: payment,
        total: totalAmount,
        items: [...cart], 
        status: 'Đang xử lý',
        date: new Date().toLocaleString('vi-VN')
    };

    orders.push(newOrder);
    if (currentUser) {
        localStorage.setItem(`orders_${currentUser.email}`, JSON.stringify(orders));
    }

    document.getElementById('checkout-form-wrapper').style.display = 'none';
    const banner = document.getElementById('order-success');
    banner.style.display = 'block';

    cart = [];
    if (currentUser) {
        localStorage.setItem(`cart_${currentUser.email}`, JSON.stringify(cart));
    }
    updateCartBadge();

    setTimeout(() => {
        banner.style.display = 'none';
        document.getElementById('checkout-form-wrapper').style.display = 'flex';
        document.getElementById('input-name').value    = '';
        document.getElementById('input-phone').value   = '';
        document.getElementById('input-address').value = '';
        showPage('home');
    }, 3000);
}

function renderOrders() {
    const ordersSection = document.getElementById('processing-orders-section');
    const ordersList = document.getElementById('processing-orders-list');
    if (!ordersSection || !ordersList) return;

    if (orders.length === 0) {
        ordersSection.style.display = 'none';
        return;
    }

    ordersSection.style.display = 'block';
    ordersList.innerHTML = [...orders].reverse().map(order => {
        const isCanceled = order.status === 'Đã hủy';
        const statusBg = isCanceled ? '#747d8c' : '#ffb142';
        const statusIcon = isCanceled ? '' : `<i class="fas fa-spinner fa-spin"></i> `;
        
        return `
            <div class="order-card" style="opacity: ${isCanceled ? 0.6 : 1}">
                <span class="order-status" style="background: ${statusBg}">${statusIcon}${order.status}</span>
                <h4>Mã đơn: #${order.id.toString().slice(-6)}</h4>
                <p><strong>Người nhận:</strong> ${order.name} - ${order.phone}</p>
                <p><strong>Địa chỉ:</strong> ${order.address}</p>
                <p><strong>Thanh toán:</strong> ${order.payment}</p>
                <p><strong>Thời gian:</strong> ${order.date}</p>
                <p><strong>Tổng tiền:</strong> <span style="color:var(--primary-color); font-weight:bold;">${order.total.toLocaleString('vi-VN')}đ</span> (${order.items.length} món)</p>
                ${!isCanceled ? `<button onclick="changeOrderStatus(${order.id})" style="background:#ff4757; color:white; border:none; margin-top:10px; padding:6px 12px; font-size:0.85rem; width:auto; border-radius:5px; cursor:pointer;">Hủy đơn hàng</button>` : ''}
            </div>
        `;
    }).join('');
}

function changeOrderStatus(orderId) {
    const modal = document.getElementById('confirm-modal');
    const btnCancel = document.getElementById('btn-modal-cancel');
    const btnConfirm = document.getElementById('btn-modal-confirm');
    
    if (!modal) return;

    modal.classList.add('show');

    const closeModal = () => {
        modal.classList.remove('show');
    };

    btnCancel.onclick = function() {
        closeModal();
    };

    btnConfirm.onclick = function() {
        closeModal();
        const order = orders.find(o => o.id === orderId);
        if (order) {
            order.status = 'Đã hủy';
            if (currentUser) {
                localStorage.setItem(`orders_${currentUser.email}`, JSON.stringify(orders));
            }
            showToast("🛑 Đơn hàng đã được hủy!");
            renderOrders();
        }
    };

    modal.onclick = function(e) {
        if (e.target === modal) {
            closeModal();
        }
    };
}

// 8. HỆ THỐNG XÁC THỰC (AUTH) & TOAST
function submitLogin() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();

    if (!email || !password) {
        showToast('⚠️ Vui lòng nhập email và mật khẩu!', '#ffb142');
        return;
    }

    const users = JSON.parse(localStorage.getItem('fh_users') || '[]');
    const user  = users.find(u => u.email === email && u.password === password);

    if (!user) {
        showToast('❌ Email hoặc mật khẩu không đúng!', '#ff4757');
        return;
    }

    isLoggedIn = true; 
    currentUser = user; 
    updateUserIcon(); 
    
    const savedCart = localStorage.getItem(`cart_${user.email}`);
    cart = savedCart ? JSON.parse(savedCart) : [];
    
    const savedFavs = localStorage.getItem(`fav_${user.email}`);
    favorites = savedFavs ? JSON.parse(savedFavs) : [];
    
    const savedOrders = localStorage.getItem(`orders_${user.email}`);
    orders = savedOrders ? JSON.parse(savedOrders) : [];
    
    updateCartBadge();
    showToast(`✅ Chào mừng ${user.name}!`);
    
    document.getElementById('login-email').value    = '';
    document.getElementById('login-password').value = '';
    
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    setTimeout(() => showPage('home'), 800);
}

function submitRegister() {
    const name      = document.getElementById('reg-name').value.trim();
    const email     = document.getElementById('reg-email').value.trim();
    const phone     = document.getElementById('reg-phone').value.trim();
    const password  = document.getElementById('reg-password').value.trim();
    const password2 = document.getElementById('reg-password2').value.trim();

    if (!name || !email || !phone || !password || !password2) {
        showToast('⚠️ Vui lòng điền đầy đủ thông tin!', '#ffb142');
        return;
    }

    if (password !== password2) {
        showToast('❌ Mật khẩu xác nhận không khớp!', '#ff4757');
        return;
    }

    if (password.length < 6) {
        showToast('⚠️ Mật khẩu phải có ít nhất 6 ký tự!', '#ffb142');
        return;
    }

    const users = JSON.parse(localStorage.getItem('fh_users') || '[]');

    if (users.find(u => u.email === email)) {
        showToast('❌ Email này đã được đăng ký!', '#ff4757');
        return;
    }

    users.push({ name, email, phone, password });
    localStorage.setItem('fh_users', JSON.stringify(users));

    showToast('✅ Đăng ký thành công! Vui lòng đăng nhập.');
    document.getElementById('reg-name').value      = '';
    document.getElementById('reg-email').value     = '';
    document.getElementById('reg-phone').value     = '';
    document.getElementById('reg-password').value  = '';
    document.getElementById('reg-password2').value = '';
    setTimeout(() => showPage('login'), 1500);
}

function logout() {
    isLoggedIn = false;
    currentUser = null;
    cart = [];
    favorites = [];
    orders = [];
    
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    
    const userIcon = document.getElementById('user-icon');
    if (userIcon) {
        userIcon.outerHTML = `<img src="icons/user.svg" alt="User" id="user-icon" class="icon-custom" onclick="showPage('login')">`;
    }
    
    updateCartBadge();
    showToast('👋 Đã đăng xuất!');
    showPage('home');
}

function showToast(msg, color = 'rgba(0, 0, 0, 0.85)') {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        document.body.appendChild(toast);
    }
    toast.style.cssText = `
        position: fixed; 
        top: 50%; 
        left: 50%; 
        transform: translate(-50%, -50%);
        background: ${color}; 
        color: white;
        padding: 15px 30px; 
        border-radius: 10px;
        font-size: 1rem; 
        z-index: 9999;
        text-align: center;
        box-shadow: 0 4px 15px rgba(0,0,0,0.4);
        transition: opacity 0.3s, visibility 0.3s;
        display: block;
        font-weight: 500;
        pointer-events: none;
    `;
    toast.innerText = msg;
    toast.style.opacity = '1';
    toast.style.visibility = 'visible';
    
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { 
        toast.style.opacity = '0'; 
        toast.style.visibility = 'hidden';
    }, 2000);
}
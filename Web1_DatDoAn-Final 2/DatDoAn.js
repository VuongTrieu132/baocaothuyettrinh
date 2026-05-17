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
    updateCartBadge();
});

// Hàm lấy dữ liệu từ file JSON độc lập qua Fetch API
async function loadProductsData() {
    try {
        const response = await fetch('/products.json');
        if (!response.ok) {
            throw new Error('Không thể tải dữ liệu cấu trúc file products.json');
        }
        products = await response.json();
        console.log('Nạp dữ liệu JSON thành công:', products);
        renderProducts();
    } catch (error) {
        console.error('Lỗi khi nạp hệ thống dữ liệu JSON:', error);
    }
}

// 3. HIỂN THỊ DANH SÁCH SẢN PHẨM TRANG MENU
function renderProducts() {
    const list = document.getElementById('product-list');
    if (!list) return;
    list.innerHTML = '';
    
    products.forEach(p => {
        const isFav = favorites.some(f => f.id === p.id);
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-img-container">
                <img src="${p.img}" alt="${p.name}">
                <button class="fav-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite(${p.id}, event)">
                    <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
                </button>
            </div>
            <div class="product-info">
                <h3>${p.name}</h3>
                <div class="price">${p.price.toLocaleString('vi-VN')}đ</div>
                <button class="btn-add-cart" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
            </div>
        `;
        list.appendChild(card);
    });
}

// 4. CHUYỂN ĐỔI TRANG (SPA ROUTING)
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    const targetPage = document.getElementById(`${pageId}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Cuộn lên đầu trang
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    if (pageId === 'menu') renderProducts();
    if (pageId === 'favorite') renderFavorites();
    if (pageId === 'cart') renderCart();
    if (pageId === 'profile') refreshProfile();
}

// 5. CHỨC NĂNG TÌM KIẾM SẢN PHẨM
function handleSearch() {
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    const resultsContainer = document.getElementById('search-results');
    if (!resultsContainer) return;
    
    if (!query) {
        resultsContainer.innerHTML = '<p class="empty-msg">Vui lòng nhập từ khóa để tìm kiếm món ăn...</p>';
        return;
    }
    
    const filtered = products.filter(p => p.name.toLowerCase().includes(query));
    resultsContainer.innerHTML = '';
    
    if (filtered.length === 0) {
        resultsContainer.innerHTML = '<p class="empty-msg">❌ Không tìm thấy món ăn phù hợp!</p>';
        return;
    }
    
    filtered.forEach(p => {
        const isFav = favorites.some(f => f.id === p.id);
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-img-container">
                <img src="${p.img}" alt="${p.name}">
                <button class="fav-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite(${p.id}, event)">
                    <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
                </button>
            </div>
            <div class="product-info">
                <h3>${p.name}</h3>
                <div class="price">${p.price.toLocaleString('vi-VN')}đ</div>
                <button class="btn-add-cart" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
            </div>
        `;
        resultsContainer.appendChild(card);
    });
}

// 6. CHỨC NĂNG MÓN ĂN YÊU THÍCH
function toggleFavorite(id, event) {
    if (event) event.stopPropagation();
    if (!isLoggedIn) {
        showToast('🔒 Vui lòng đăng nhập để lưu món ăn yêu thích!');
        showPage('login');
        return;
    }
    
    const index = favorites.findIndex(f => f.id === id);
    if (index > -1) {
        favorites.splice(index, 1);
        showToast('💔 Đã xóa khỏi danh sách yêu thích!');
    } else {
        const prod = products.find(p => p.id === id);
        if (prod) {
            favorites.push(prod);
            showToast('❤️ Đã thêm vào danh sách yêu thích!');
        }
    }
    
    localStorage.setItem(`fav_${currentUser.email}`, JSON.stringify(favorites));
    
    // Re-render tùy trang hiện tại
    renderProducts();
    if (document.getElementById('favorite-page').classList.contains('active')) {
        renderFavorites();
    }
    handleSearch();
}

function renderFavorites() {
    const list = document.getElementById('favorite-list');
    if (!list) return;
    list.innerHTML = '';
    
    if (favorites.length === 0) {
        list.innerHTML = '<p class="empty-msg">Danh sách yêu thích trống trống. Hãy thêm món ăn bạn thích nhé!</p>';
        return;
    }
    
    favorites.forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-img-container">
                <img src="${p.img}" alt="${p.name}">
                <button class="fav-btn active" onclick="toggleFavorite(${p.id}, event)">
                    <i class="fas fa-heart"></i>
                </button>
            </div>
            <div class="product-info">
                <h3>${p.name}</h3>
                <div class="price">${p.price.toLocaleString('vi-VN')}đ</div>
                <button class="btn-add-cart" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
            </div>
        `;
        list.appendChild(card);
    });
}

// 7. QUẢN LÝ GIỎ HÀNG & SỐ LƯỢNG
function updateCartBadge() {
    const countSpan = document.getElementById('cart-count');
    if (countSpan) {
        const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
        countSpan.textContent = totalQty;
    }
}

function addToCart(id) {
    if (!isLoggedIn) {
        showToast('🔒 Vui lòng đăng nhập để mua hàng!');
        showPage('login');
        return;
    }
    
    const cartItem = cart.find(item => item.id === id);
    if (cartItem) {
        cartItem.quantity += 1;
    } else {
        const prod = products.find(p => p.id === id);
        if (prod) {
            cart.push({ ...prod, quantity: 1 });
        }
    }
    
    localStorage.setItem(`cart_${currentUser.email}`, JSON.stringify(cart));
    updateCartBadge();
    showToast('🛒 Đã thêm món ăn vào giỏ hàng!');
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    
    item.quantity += delta;
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== id);
        showToast('🗑️ Đã xóa món ăn khỏi giỏ hàng');
    }
    
    localStorage.setItem(`cart_${currentUser.email}`, JSON.stringify(cart));
    updateCartBadge();
    renderCart();
}

function renderCart() {
    const itemsContainer = document.getElementById('cart-items');
    if (!itemsContainer) return;
    itemsContainer.innerHTML = '';
    
    if (cart.length === 0) {
        itemsContainer.innerHTML = '<p class="empty-msg">🛒 Giỏ hàng của bạn đang trống!</p>';
        document.getElementById('cart-subtotal').textContent = '0đ';
        document.getElementById('cart-total').textContent = '0đ';
        return;
    }
    
    let subtotal = 0;
    cart.forEach(item => {
        subtotal += item.price * item.quantity;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <img src="${item.img}" alt="${item.name}">
            <div class="item-details">
                <h4>${item.name}</h4>
                <p class="item-price">${item.price.toLocaleString('vi-VN')}đ</p>
            </div>
            <div class="quantity-controls">
                <button onclick="changeQty(${item.id}, -1)">-</button>
                <span>${item.quantity}</span>
                <button onclick="changeQty(${item.id}, 1)">+</button>
            </div>
        `;
        itemsContainer.appendChild(div);
    });
    
    const shipping = 15000;
    const total = subtotal + shipping;
    
    document.getElementById('cart-subtotal').textContent = subtotal.toLocaleString('vi-VN') + 'đ';
    document.getElementById('cart-total').textContent = total.toLocaleString('vi-VN') + 'đ';
}

// 8. ĐẶT HÀNG & QUẢN LÝ LỊCH SỬ ĐƠN HÀNG
function processCheckout() {
    if (cart.length === 0) {
        showToast('⚠️ Giỏ hàng rỗng, không thể thanh toán!', '#e74c3c');
        return;
    }
    
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const order = {
        id: 'DH' + Math.floor(100000 + Math.random() * 900000),
        date: new Date().toLocaleString('vi-VN'),
        items: [...cart],
        total: subtotal + 15000,
        status: 'Đang xử lý'
    };
    
    orders.unshift(order);
    localStorage.setItem(`orders_${currentUser.email}`, JSON.stringify(orders));
    
    // Reset giỏ hàng
    cart = [];
    localStorage.setItem(`cart_${currentUser.email}`, JSON.stringify(cart));
    updateCartBadge();
    
    showToast('🎉 Đặt hàng thành công! Đơn hàng đang được xử lý.');
    showPage('profile');
}

function refreshProfile() {
    if (!isLoggedIn) {
        showPage('login');
        return;
    }
    document.getElementById('prof-name').textContent = currentUser.name;
    document.getElementById('prof-email').textContent = currentUser.email;
    renderOrders();
}

function renderOrders() {
    const list = document.getElementById('orders-list');
    if (!list) return;
    list.innerHTML = '';
    
    if (orders.length === 0) {
        list.innerHTML = '<p class="empty-msg">Bạn chưa có đơn hàng nào.</p>';
        return;
    }
    
    orders.forEach(order => {
        const div = document.createElement('div');
        div.className = 'order-card';
        
        let itemsHtml = order.items.map(i => `${i.name} (x${i.quantity})`).join(', ');
        if (itemsHtml.length > 50) itemsHtml = itemsHtml.substring(0, 47) + '...';
        
        div.innerHTML = `
            <div class="order-header">
                <span class="order-id">Mã: ${order.id}</span>
                <span class="order-date">${order.date}</span>
            </div>
            <div class="order-body">
                <p><strong>Món ăn:</strong> ${itemsHtml}</p>
                <p><strong>Tổng tiền:</strong> <span class="order-total">${order.total.toLocaleString('vi-VN')}đ</span></p>
                <p><strong>Trạng thái:</strong> <span class="status-badge state-process">${order.status}</span></p>
            </div>
            ${order.status === 'Đang xử lý' ? `<div class="order-footer"><button class="btn-cancel-order" onclick="triggerCancelOrder('${order.id}')">Hủy đơn</button></div>` : ''}
        `;
        list.appendChild(div);
    });
}

let activeCancelOrderId = null;
function triggerCancelOrder(orderId) {
    activeCancelOrderId = orderId;
    const modal = document.getElementById('confirm-modal');
    if (modal) {
        modal.classList.add('open');
    }
}

// Đóng modal xác nhận
document.getElementById('btn-modal-cancel')?.addEventListener('click', () => {
    const modal = document.getElementById('confirm-modal');
    if (modal) modal.classList.remove('open');
    activeCancelOrderId = null;
});

document.getElementById('btn-modal-confirm')?.addEventListener('click', () => {
    if (activeCancelOrderId) {
        const order = orders.find(o => o.id === activeCancelOrderId);
        if (order) {
            order.status = 'Đã hủy';
            localStorage.setItem(`orders_${currentUser.email}`, JSON.stringify(orders));
            showToast('🚫 Đã hủy đơn hàng thành công!', '#e74c3c');
            renderOrders();
        }
    }
    const modal = document.getElementById('confirm-modal');
    if (modal) modal.classList.remove('open');
    activeCancelOrderId = null;
});

// 9. CHỨC NĂNG THÀNH VIÊN ĐĂNG NHẬP / ĐĂNG KÝ
function switchAuthTab(type) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    
    if (type === 'login') {
        document.getElementById('tab-login').classList.add('active');
        document.getElementById('form-login').classList.add('active');
    } else {
        document.getElementById('tab-register').classList.add('active');
        document.getElementById('form-register').classList.add('active');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;
    
    let users = JSON.parse(localStorage.getItem('registered_users') || '[]');
    if (users.some(u => u.email === email)) {
        showToast('❌ Email này đã được đăng ký hệ thống!', '#e74c3c');
        return;
    }
    
    users.push({ name, email, password });
    localStorage.setItem('registered_users', JSON.stringify(users));
    showToast('✨ Đăng ký thành công! Hãy đăng nhập.');
    switchAuthTab('login');
    document.getElementById('form-register').reset();
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    
    let users = JSON.parse(localStorage.getItem('registered_users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        showToast('❌ Sai thông tin tài khoản hoặc mật khẩu!', '#e74c3c');
        return;
    }
    
    isLoggedIn = true;
    currentUser = user;
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    // Đồng bộ lại tài nguyên cá nhân
    const savedCart = localStorage.getItem(`cart_${currentUser.email}`);
    cart = savedCart ? JSON.parse(savedCart) : [];
    
    const savedFavs = localStorage.getItem(`fav_${currentUser.email}`);
    favorites = savedFavs ? JSON.parse(savedFavs) : [];
    
    const savedOrders = localStorage.getItem(`orders_${currentUser.email}`);
    orders = savedOrders ? JSON.parse(savedOrders) : [];
    
    updateUserIcon();
    updateCartBadge();
    showToast(`🍔 Chào mừng ${currentUser.name} quay trở lại!`);
    showPage('home');
    document.getElementById('form-login').reset();
}

function updateUserIcon() {
    const userIcon = document.getElementById('user-icon');
    if (userIcon && currentUser) {
        // Trả về ký tự viết hoa đầu tiên của tên làm avatar
        const initial = currentUser.name.charAt(0).toUpperCase();
        userIcon.outerHTML = `<div id="user-icon" class="user-avatar-text" onclick="showPage('profile')">${initial}</div>`;
    }
}

function handleLogout() {
    isLoggedIn = false;
    currentUser = null;
    cart = [];
    favorites = [];
    orders = [];
    
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    
    const userIcon = document.getElementById('user-icon');
    if (userIcon) {
        userIcon.outerHTML = `<img src="/icons/user.svg" alt="User" id="user-icon" class="icon-custom" onclick="showPage('login')">`;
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
    `;
    toast.textContent = msg;
    setTimeout(() => {
        toast.style.display = 'none';
    }, 2000);
}

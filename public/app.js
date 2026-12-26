const API_BASE = '';
let allProducts = [];
let activeCategory = 'all';
let editingProductId = null;
let currentPage = 1;
const itemsPerPage = 4;

function getToken () {
    return localStorage.getItem('adminToken');
}

function setToken(token) {
    if(token) {
        localStorage.setItem('adminToken', token);
    } else {
        localStorage.removeItem('adminToken');
    }
}

async function adminFetch(url, options = {}) {
    const token = getToken();
    const headers = {
        ...(options.headers || {}),
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
    };

    const res = await fetch(url, {...options, headers});
    if(res.status === 401) {
        setToken(null);
        updateAdminUI();
        alert('Sesi admin habis atau belum login. Silakan login ulang.');
    }
    return res;
}

function renderProductCards(productsToRender) {
    const productListContainer = document.getElementById('product-list');
    if(!productListContainer) return;
    productListContainer.innerHTML = '';

    const token = localStorage.getItem('adminToken');

    if(productsToRender.length === 0) {
        productListContainer.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Produk tidak ditemukan.</p>';
        const paginationContainer = document.getElementById('pagination-container');
        if(paginationContainer) paginationContainer.innerHTML = '';
        return;
    }

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedProducts = productsToRender.slice(startIndex, endIndex);

    paginatedProducts.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';

        let productHtml = `
            <img src="${product.imageUrl}" alt="${product.name}" style="width: 100%; max-width: 200px; cursor: pointer;" onclick="openImageModal('${product.imageUrl}')"/>
            <h3>${product.name}</h3>
            <p>Rp ${product.price}</p>
            <p>${product.description}</p>
        `;

        if(token && token !== "undefined" && token.trim() !== "") {
            productHtml += `
                <div class="admin-actions" style="margin-top: 10px;">
                    <button onclick="openEditProduct('${product._id}', '${product.name}', ${product.price}, '${product.description}', '${product.imageUrl}')" style="margin-right: 5px;">Edit</button>
                    <button onclick="deleteProduct('${product._id}')" class="btn-delete" style="background-color: red; color: white;">Hapus</button>
                </div>
            `;
        }

        card.innerHTML = productHtml;
        productListContainer.appendChild(card);
    });

    renderPaginationButtons(productsToRender.length);
}

function renderPaginationButtons(totalItems) {
    const paginationContainer = document.getElementById('pagination-container');
    if(!paginationContainer) {
        console.log("Elemen pagination-container tidak ditemukan di HTML!");
        return;
    }

    paginationContainer.innerHTML = '';
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    console.log("Total item:", totalItems, "| Total halaman:", totalPages);

    if(totalPages <= 1) return;

    for(let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.innerText = i;
        btn.style.padding = '6px 12px';
        btn.style.cursor = 'pointer';
        btn.style.borderRadius = '4px';
        btn.style.border = '1px solid #ddd';

        if(i === currentPage) {
            btn.style.backgroundColor = '#118c00';
            btn.style.color = '#white';
            btn.style.borderColor = '#118c00';
        } else {
            btn.style.backgroundColor = '#555';
            btn.style.color = '#777';
        }

        btn.addEventListener('click', () => {
            currentPage = i;

            const searchInputElem = document.getElementById('searchInput');
            const keyword = searchInputElem ? searchInputElem.value.toLowerCase().trim() : '';

            const filtered = allProducts.filter(p => 
                p.name.toLowerCase().includes(keyword) ||
                p.description.toLowerCase().includes(keyword)
            );

            renderProductCards(filtered);
            window.scrollTo({top: 0, behavior: 'smooth'});
        });

        paginationContainer.appendChild(btn);
    }
}

async function loadProducts() {
    const productListContainer = document.getElementById('product-list');
    if(!productListContainer) return;

    productListContainer.innerHTML = '<p style="text-align: center; color: #777;">Sedang memuat produk...</p>';

    try {
        const response = await fetch('/api/products');
        const products = await response.json();

        allProducts = products;

        renderProductCards(allProducts);

    } catch(error) {
        console.error('Error loading products:', error);
        productListContainer.innerHTML = '<p style="text-align: center; color: red;">Gagal memuat produk. Silakan coba lagi.</p>';
    }
}

async function fetchProducts() {
    const searchInput = document.getElementById('searchInput');
    const search = searchInput ? searchInput.value.trim() : '';

    const params = new URLSearchParams();
    if(activeCategory && activeCategory !== 'all') {
        params.set('category', activeCategory);
    }
    if(search) {
        params.set('search', search);
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/api/products${query}`);
    if(!res.ok) {
        throw new Error('Gagal memuat katalog produk');
    }

    allProducts = await res.json();
    renderProducts(allProducts);
}

function renderProducts(products) {
    const grid = document.getElementById('product-list');
    if(!grid) return;

    const isAdmin = Boolean(getToken());

    if(!products.length) {
        grid.innerHTML = '<p class="col-span-full text-center py-8">Belum ada produk.</p>';
        return;
    }

    grid.innerHTML = products
    .map((p) => {
        const formattedPrice = Number(p.price || 0).toLocaleString('id-ID');
        const adminActions = isAdmin
            ? `
                <div class="mt-3 flex gap-2">
                    <button type="button" onclick="openEditProduct('${p._id}')" class="px-3 py-1 border rounded text-sm">Edit</button>
                    <button type="button" onclick="deleteProduct('${p._id}')" class="px-3 py-1 border rounded text-sm">Hapus</button>
                </div>
            `
            : '';

        return `
            <article class="border rounded-lg overflow-hidden bg-white">
                <img src="${p.imageUrl}" alt="${p.name}" class="w-full h-48 object-cover" loading="lazy" />
                <div class="p-3">
                    <p class="text-xs uppercase opacity-70">${p.category || 'umum'}</p>
                    <h3 class="font-semibold">${p.name}</h3>
                    <p class="text-sm mt-1">Rp ${formattedPrice}</p>
                    <p class="text-xs mt-1 opacity-80">${p.description || ''}</p>
                    ${adminActions}
                </div>
            </article>
        `;
    })
    .join('');
}

document.addEventListener('DOMContentLoaded', () => {
    loadProducts();

    const searchInput = document.getElementById('searchInput');
    if(searchInput) {
        searchInput.addEventListener('input', (e) => {
            const keyword = e.target.value.toLowerCase().trim();

            currentPage = 1;

            const filteredProducts = allProducts.filter(product =>
                product.name.toLowerCase().includes(keyword) ||
                product.description.toLowerCase().includes(keyword)
            );

            renderProductCards(filteredProducts);
        });
    }
});

const addProductForm = document.getElementById('addProductForm');
if(addProductForm) {
    addProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = addProductForm.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.innerText : 'Tambah Produk';

        if(submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerText = 'Sedang mengunggah...';
        }

        const name = document.getElementById('name').value;
        const price = document.getElementById('price').value;
        const description = document.getElementById('description').value;
        const imageFile = document.getElementById('image');

        if(!imageFile.files[0]) {
            alert('Silakan pilih foto terlebih dahulu!');
            if(submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerText = originalBtnText;
            }
            return;
        }

        const formData = new FormData();
        formData.append('name', name);
        formData.append('price', price);
        formData.append('description', description);
        formData.append('image', imageFile.files[0]);

        try {
            const token = localStorage.getItem('adminToken');

            const response = await fetch('/api/products', {
                method:'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if(response.ok) {
                alert('Produk berhasil ditambahkan!');
                addProductForm.reset();

                const imagePreview = document.getElementById('imagePreview');
                if(imagePreview) {
                    imagePreview.src = '';
                    imagePreview.style.display = 'none';
                }

                loadProducts();
            } else {
                const errData = await response.json();
                alert(`Gagal: ${errData.message || errData.error}`);
            }
        } catch(error) {
            console.error('Error uploading product: ', error);
            alert('Terjadi kesalahan saat upload.');
        } finally {
            if(submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerText = originalBtnText; 
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
});

function checkAuthStatus() {
    const token = localStorage.getItem('adminToken');
    const loginFormContainer = document.getElementById('loginFormContainer');
    const userInfoContainer = document.getElementById('userInfoContainer');
    const adminProductForm = document.getElementById('adminProductForm');

    if(token) {
        loginFormContainer.style.display = 'none';
        userInfoContainer.style.display = 'flex';
        adminProductForm.style.display = 'block';
    } else {
        loginFormContainer.style.display = 'block';
        userInfoContainer.style.display = 'none';
        adminProductForm.style.display = 'none';
    }
}

document.getElementById('loginForm').addEventListener('submit', async(e) => {
    e.preventDefault();
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value.trim();

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({username, password})
        });

        const data = await res.json();

        if(res.ok && data.token) {
            localStorage.setItem('adminToken', data.token);
            alert('Login berhasil!');

            checkAuthStatus();
            loadProducts();
        } else {
            alert(data.message || 'Login gagal');
        }
    } catch(err) {
        console.error('Login error:', err);
    }
});

document.getElementById('registerBtn').addEventListener('click', async(e) => {
    e.preventDefault();

    const username = document.getElementById('authUsername').value;
    const password = document.getElementById('authPassword').value;

    if(!username || !password) {
        alert('Isi username dan password terlebih dahulu!');
        return;
    }

    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({username, password})
        });

        const data = await res.json();
        alert(data.message);
    } catch(err) {
        console.error('Register error:', err);
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('adminToken');
    checkAuthStatus();
    alert('Berhasil logout!');
    loadProducts();
});

async function deleteProduct(id) {
    if(!confirm('Hapus produk ini dari katalog?')) return;

    const res = await adminFetch(`${API_BASE}/api/products/${id}`, {
        method: 'DELETE',
    });
    const data = await res.json();

    if(!res.ok) {
        alert(data.message || 'Gagal menghapus produk');
        return;
    }

    await fetchProducts();
}

document.addEventListener('DOMContentLoaded', async() => {
    updateAdminUI();
    document.getElementById('productForm')?.addEventListener('submit', handleProductSubmit);
    document.getElementById('searchInput')?.addEventListener('input', () => {
        fetchProducts().catch(console.error);
    });

    try {
        await fetchProducts();
    } catch(err) {
        console.error(err);
    }
});

async function editProduct(id, currentName, currentPrice, currentDescription) {
    const newName = prompt('Nama baru:', currentName) || currentName;
    const newPrice = prompt('Harga baru:', currentPrice) || currentPrice;
    const newDescription = prompt('Deskripsi baru:', currentDescription) || currentDescription;

    const formData = new FormData();
    formData.append('name', newName);
    formData.append('price', newPrice);
    formData.append('description', newDescription);

    const token = localStorage.getItem('adminToken');

    try {
        const res = await fetch(`/api/products/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if(res.ok) {
            alert('Produk berhasil diperbarui!');
            loadProducts();
        } else {
            const err = await res.json();
            alert(`Gagal memperbarui: ${err.message}`);
        }
    } catch(error) {
        console.error('Error updating product:', error);
    }
}

function openEditProduct(id) {
    const product = allProducts.find((item) => item._id === id);
    if (!product) return;

    editingProductId = id;
    const form = document.getElementById('productForm');
    if (!form) return;

    document.getElementById('productName').value = product.name || '';
    document.getElementById('productPrice').value = product.price ?? '';
    document.getElementById('productCategory').value = product.category || 'umum';
    document.getElementById('productDescription').value = product.description || '';
    document.getElementById('productImage').value = '';
    document.getElementById('productModal')?.classList.remove('hidden');
}

function resetProductForm() {
    editingProductId = null;
    document.getElementById('productForm')?.reset();
    document.getElementById('productModal')?.classList.add('hidden');
}

async function handleProductSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('productName')?.value.trim();
    const price = document.getElementById('productPrice')?.value;
    const category = document.getElementById('productCategory')?.value.trim() || 'umum';
    const description = document.getElementById('productDescription')?.value.trim();
    const fileInput = document.getElementById('productImage');
    const file = fileInput && fileInput.files ? fileInput.files[0] : null;

    if (!editingProductId && !file) {
        alert('Pilih gambar produk terlebih dahulu.');
        return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('price', price);
    formData.append('category', category);
    formData.append('description', description);
    if (file) {
        formData.append('image', file);
    }

    const url = editingProductId
        ? `${API_BASE}/api/products/${editingProductId}`
        : `${API_BASE}/api/products`;
    const method = editingProductId ? 'PUT' : 'POST';

    const res = await adminFetch(url, {
        method,
        body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
        alert(data.message || 'Gagal menyimpan produk');
        return;
    }

    resetProductForm();
    await fetchProducts();
}

function closeEditProduct() {
    document.getElementById('editProduct').style.display = 'none';
    document.getElementById('editProductForm').reset();
}

document.getElementById('editProductForm').addEventListener('submit', async(e) => {
    e.preventDefault();

    const id = document.getElementById('editProductId').value;
    const name = document.getElementById('editName').value;
    const price = document.getElementById('editPrice').value;
    const description = document.getElementById('editDescription').value;
    const imageFile = document.getElementById('editImage').files[0];

    const formData = new FormData();
    formData.append('name', name);
    formData.append('price', price);
    formData.append('description', description);

    if(imageFile) {
        formData.append('image', imageFile);
    }

    const token = localStorage.getItem('adminToken');

    try {
        const res = await fetch(`/api/products/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if(res.ok) {
            alert('Produk berhasil diperbarui!');
            closeEditProduct();

            const editImagePreview = document.getElementById('imagePreview');
            if(editImagePreview) {
                editImagePreview.src = '';
                editImagePreview.style.display = 'none';
            }

            loadProducts();
        } else {
            const err = await res.json();
            alert(`Gagal update: ${err.message || err.error}`);
        }
    } catch(error) {
        console.error('Error updating product:', error);
    }
});

const imageInput = document.getElementById('image');
const imagePreview = document.getElementById('imagePreview');

if(imageInput && imagePreview) {
    imageInput.addEventListener('change', function(event) {
        const file = event.target.files[0];

        if(file) {
            const reader = new FileReader();

            reader.onload = function(e) {
                imagePreview.src = e.target.result;
                imagePreview.style.display = 'block';
            }

            reader.readAsDataURL(file);
        } else {
            imagePreview.src = '';
            imagePreview.style.display = 'none';
        }
    });
}

const editImageInput = document.getElementById('editImage');
const editImagePreview = document.getElementById('editImagePreview');

if(editImageInput && editImagePreview) {
    editImageInput.addEventListener('change', function(event) {
        const file = event.target.files[0];

        if(file) {
            const reader = new FileReader();

            reader.onload = function(e) {
                editImagePreview.src = e.target.result;
                editImagePreview.style.display = 'block';
            }

            reader.readAsDataURL(file);
        } else {
            editImagePreview.src = '';
            editImagePreview.style.display = 'none';
        }
    });
}

if(imageInput) {
    imageInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if(!file) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
        if(!allowedTypes.includes(file.type)) {
            alert('Format file tidak didukung! Harap unggah gambar berformat JPG, PNG, atau WEBP.');
            imageInput.value = '';
            return;
        }

        if(!file.type.startsWith('image/')) {
            alert('Harap unggah file gambar!');
            return;
        }

        try {
            const compressedFile = await compressImage(file, 800, 800, 0.7);

            console.log(`Ukuran asli: ${(file.size / 1024).toFixed(2)} KB`);
            console.log(`Ukuran setelah kompres: ${(compressedFile.size / 1024).toFixed(2)} KB`);

        } catch(error) {
            console.error('Gagal mengompres gambar:', error);
        }
    });
}

function compressImage(file, maxWidth, maxHeight, quality) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                let width = img.width;
                let height = img.height;

                if(width > height) {
                    if(width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }
                } else {
                    if(height > maxHeight) {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.heigth = heigth;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        if(!blob) {
                            reject(new Error('Canvas to Blob failed'));
                            return;
                        }

                        const compressedFile = new File([blob], file.name, {
                            type: 'image/jpeg',
                            lastModified: Date.now(),
                        });
                        resolve(compressedFile);
                    },
                    'image/jpeg',
                    quality
                );
            };
            img.onerror = (error) => reject(error);
        };
        reader.onerror = (error) => reject(error);
    });
}

const lockIcon = document.getElementById('lock-icon');
const loginFormContainer = document.getElementById('loginFormContainer');
const loginForm = document.getElementById('loginForm');
const registerBtn = document.getElementById('registerBtn');

function getAdminToken() {
    return localStorage.getItem('adminToken');
}

function updateAdminUI() {
    const isLoggedIn = Boolean(getAdminToken());
    if(lockIcon) {
        lockIcon.textContent = isLoggedIn ? '🔒' : '🔓';
        lockIcon.title = isLoggedIn ? 'Admin aktif (klik untuk menu/logout)' : 'Admin Login';
    }
    document.querySelectorAll('.admin-only').forEach((el) => {
        el.classList.toggle('hidden', !isLoggedIn);
    });
}

if(lockIcon && loginFormContainer) {
    lockIcon.addEventListener('click', () => {
        if(getAdminToken()) {
            const mauLogout = confirm('Anda sedang login sebagai admin. Logout sekarang?');
            if(mauLogout) {
                localStorage.removeItem('adminToken');
                updateAdminUI();
            }
            return;
        }
        loginFormContainer.classList.toggle('hidden');
    });
}

if(loginForm) {
    loginForm.addEventListener('submit', async(e) => {
        e.preventDefault();
        const username = document.getElementById('authUsername')?.value.trim();
        const password = document.getElementById('authPassword')?.value;

        try {
            const res = await fetch(`${API_BASE}/api/auth/login`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({username, password}),
            });
            const data = await res.json();

            if(!res.ok) {
                alert(data.message || 'Login gagal');
                return;
            }

            localStorage.setItem('adminToken', data.token);
            loginForm.reset();
            loginFormContainer?.classList.add('hidden');
            updateAdminUI();
        } catch(err) {
            console.error(err);
            alert('Gagal terhubung ke server');
        }
    });
}

if(registerBtn) {
    registerBtn.addEventListener('click', async () => {
        const username = document.getElementById('authUsername')?.value.trim();
        const password = document.getElementById('authPassword')?.value;
        const adminSecret = prompt('Masukkan kode pendaftaran admin (jika diaktifkan):') || '';

        if(!username || !password) {
            alert('Isi username dan password terlebih dahulu.');
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/api/auth/register`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({username, password, adminSecret}),
            });
            const data = await res.json();
            alert(data.message || (res.ok ? 'Registrasi berhasil' : 'Registrasi gagal'));
        } catch(err) {
            console.error(err);
            alert('Gagal mendaftar');
        }
    });
}

document.addEventListener('DOMContentLoaded', updateAdminUI);

function openImageModal(imageUrl) {
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImage');

    if(modal && modalImg) {
        modal.style.display = 'block';
        modalImg.src = imageUrl;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('imageModal');
    const closeModal = document.getElementById('closeModal');

    if(closeModal && modal) {
        closeModal.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        modal.addEventListener('click', (e) => {
            if(e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
});
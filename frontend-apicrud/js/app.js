class TiendaApp {
    constructor() {
        this.apiBaseUrl = 'http://localhost:3000/api';
        this.usuarioActual = null;
        this.init();
    }

    init() {
        this.verificarSesion();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Login
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Registro
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        // Producto
        const productForm = document.getElementById('productForm');
        if (productForm) {
            productForm.addEventListener('submit', (e) => this.handleProductSubmit(e));
        }

        // Busqueda
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.handleSearch(e));
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('exampleInputEmail').value;
        const password = document.getElementById('exampleInputPassword').value;

        try {
            const response = await fetch(`${this.apiBaseUrl}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    usuario: email,
                    contrasena: password
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.usuarioActual = data;
                localStorage.setItem('usuario', JSON.stringify(data));
                window.location.href = 'index.html';
            } else {
                this.showAlert('Credenciales incorrectas', 'danger');
            }
        } catch (error) {
            console.error('Error en login:', error);
            this.showAlert('Error de conexión', 'danger');
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        const password = document.getElementById('contrasena').value;
        const confirmPassword = document.getElementById('confirmarContrasena').value;
        
        if (password !== confirmPassword) {
            this.showAlert('Las contraseñas no coinciden', 'danger');
            return;
        }
        
        const formData = new FormData(e.target);
        const userData = {
            rol: formData.get('rol'),
            usuario: formData.get('usuario'),
            contrasena: formData.get('contrasena')
        };

        try {
            const response = await fetch(`${this.apiBaseUrl}/usuarios`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (response.ok) {
                this.showAlert('Usuario registrado exitosamente', 'success');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            } else {
                this.showAlert(data.message || 'Error al registrar usuario', 'danger');
            }
        } catch (error) {
            console.error('Error en registro:', error);
            this.showAlert('Error de conexión', 'danger');
        }
    }

    verificarSesion() {
        const usuarioGuardado = localStorage.getItem('usuario');
        if (usuarioGuardado) {
            this.usuarioActual = JSON.parse(usuarioGuardado);
            this.actualizarUIUsuario();
        }

        // Redirigir si no hay sesión y no está en páginas públicas
        const paginasPublicas = ['login.html', 'register.html'];
        const paginaActual = window.location.pathname.split('/').pop();
        
        if (!this.usuarioActual && !paginasPublicas.includes(paginaActual)) {
            window.location.href = 'login.html';
        }

        // Configurar UI según rol
        if (this.usuarioActual) {
            this.configurarUIPorRol();
            // Cargar productos si está en el index
            if (paginaActual === 'index.html') {
                this.cargarProductos();
            }
        }
    }

    actualizarUIUsuario() {
        const userNameElement = document.getElementById('userName');
        if (userNameElement && this.usuarioActual) {
            userNameElement.textContent = `${this.usuarioActual.usuario} (${this.usuarioActual.rol})`;
        }
    }

    configurarUIPorRol() {
        if (this.usuarioActual.rol === 'vendedor') {
            // Ocultar botones de eliminar productos para vendedores
            const deleteButtons = document.querySelectorAll('.delete-product-btn');
            deleteButtons.forEach(btn => btn.style.display = 'none');

            // Ocultar opción de eliminar en menú para vendedores
            const deleteMenuItems = document.querySelectorAll('.delete-menu-item');
            deleteMenuItems.forEach(item => item.style.display = 'none');
        }
    }

    async cargarProductos() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/productos`);
            const productos = await response.json();
            this.renderProductos(productos);
        } catch (error) {
            console.error('Error al cargar productos:', error);
        }
    }

    async handleProductSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const productData = {
            nombre: formData.get('nombre'),
            descripcion: formData.get('descripcion'),
            precio: parseFloat(formData.get('precio')),
            stock: parseInt(formData.get('stock')),
            imagen: formData.get('imagen')
        };

        const productId = formData.get('productId');
        const url = productId ? `${this.apiBaseUrl}/productos/${productId}` : `${this.apiBaseUrl}/productos`;
        const method = productId ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(productData)
            });

            if (response.ok) {
                this.showAlert(productId ? 'Producto actualizado' : 'Producto creado', 'success');
                this.cargarProductos();
                e.target.reset();
            } else {
                this.showAlert('Error al guardar producto', 'danger');
            }
        } catch (error) {
            console.error('Error al guardar producto:', error);
            this.showAlert('Error de conexión', 'danger');
        }
    }

    async eliminarProducto(id) {
        if (!confirm('¿Está seguro de eliminar este producto?')) return;

        try {
            const response = await fetch(`${this.apiBaseUrl}/productos/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showAlert('Producto eliminado', 'success');
                this.cargarProductos();
            } else {
                this.showAlert('Error al eliminar producto', 'danger');
            }
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            this.showAlert('Error de conexión', 'danger');
        }
    }

    async handleSearch(e) {
        const searchTerm = e.target.value.toLowerCase();
        
        try {
            const response = await fetch(`${this.apiBaseUrl}/productos`);
            const productos = await response.json();
            
            const filteredProducts = productos.filter(producto => 
                producto.nombre.toLowerCase().includes(searchTerm) ||
                producto.descripcion.toLowerCase().includes(searchTerm)
            );
            
            this.renderProductos(filteredProducts);
        } catch (error) {
            console.error('Error en búsqueda:', error);
        }
    }

    renderProductos(productos) {
        const container = document.getElementById('productosContainer');
        if (!container) return;

        container.innerHTML = '';
        
        productos.forEach(producto => {
            const productCard = document.createElement('div');
            productCard.className = 'col-lg-4 col-md-6 mb-4';
            productCard.innerHTML = `
                <div class="card h-100">
                    <img class="card-img-top" src="${producto.imagen || 'https://via.placeholder.com/400x200'}" alt="${producto.nombre}">
                    <div class="card-body">
                        <h5 class="card-title">${producto.nombre}</h5>
                        <p class="card-text">${producto.descripcion}</p>
                        <p class="card-text"><strong>Precio: $${producto.precio}</strong></p>
                        <p class="card-text">Stock: ${producto.stock}</p>
                    </div>
                    <div class="card-footer">
                        <button class="btn btn-primary btn-sm edit-product-btn" onclick="app.editarProducto(${producto.id})">Editar</button>
                        <button class="btn btn-danger btn-sm delete-product-btn" onclick="app.eliminarProducto(${producto.id})" 
                                ${this.usuarioActual?.rol === 'vendedor' ? 'style="display:none"' : ''}>Eliminar</button>
                    </div>
                </div>
            `;
            container.appendChild(productCard);
        });
    }

    editarProducto(id) {
        fetch(`${this.apiBaseUrl}/productos/${id}`)
            .then(response => response.json())
            .then(producto => {
                document.getElementById('productId').value = producto.id;
                document.getElementById('nombre').value = producto.nombre;
                document.getElementById('descripcion').value = producto.descripcion;
                document.getElementById('precio').value = producto.precio;
                document.getElementById('stock').value = producto.stock;
                document.getElementById('imagen').value = producto.imagen || '';
                
                document.getElementById('productForm').scrollIntoView({ behavior: 'smooth' });
            })
            .catch(error => console.error('Error al cargar producto:', error));
    }

    logout() {
        localStorage.removeItem('usuario');
        this.usuarioActual = null;
        window.location.href = 'login.html';
    }

    showAlert(message, type) {
        const alertContainer = document.getElementById('alertContainer');
        if (!alertContainer) return;

        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.innerHTML = `
            ${message}
            <button type="button" class="close" data-dismiss="alert">
                <span>&times;</span>
            </button>
        `;
        
        alertContainer.appendChild(alert);
        
        setTimeout(() => {
            alert.remove();
        }, 5000);
    }

    limpiarFormulario() {
        const form = document.getElementById('productForm');
        if (form) {
            form.reset();
            document.getElementById('productId').value = '';
            document.getElementById('formTitle').textContent = 'Crear/Editar Producto';
        }
    }
}

// Inicializar la aplicación
const app = new TiendaApp();

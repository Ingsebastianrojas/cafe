
import {
    saveRecord,
    getAllRecords,
    deleteRecord
} from "../database/db.js";


// CONFIGURACIÓN


const container = document.getElementById("product-list");

let products = [];
let editingProductId = null;

const currency = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

// Evita insertar directamente texto del usuario como HTML.
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// INICIAR MÓDULO


export async function initializeProducts() {
    if (!container) {
        console.error("No se encontró el elemento #product-list.");
        return;
    }

    createProductInterface();
    await loadProducts();
}


// CREAR INTERFAZ


function createProductInterface() {
    container.innerHTML = `
        <div class="products-module">

            <div class="products-toolbar">
                <div>
                    <h2>Catálogo de productos</h2>
                    <p>Administra los productos de tu cafetería.</p>
                </div>

                <button type="button" id="new-product-button"
                        class="product-primary-button">
                    <i class="fa-solid fa-plus"></i>
                    Nuevo producto
                </button>
            </div>

            <div class="products-search">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input
                    type="search"
                    id="product-search"
                    placeholder="Buscar producto..."
                    aria-label="Buscar producto"
                >
            </div>

            <form id="product-form" class="product-form" hidden>

                <h3 id="product-form-title">Registrar producto</h3>

                <div class="product-form-grid">

                    <label>
                        Nombre del producto
                        <input
                            type="text"
                            id="product-name"
                            maxlength="80"
                            placeholder="Ej. Café americano"
                            required
                        >
                    </label>

                    <label>
                        Categoría
                        <select id="product-category" required>
                            <option value="">Seleccionar categoría</option>
                            <option value="Cafés">Cafés</option>
                            <option value="Bebidas frías">Bebidas frías</option>
                            <option value="granisado">granisado</option>
                            <option value="Comidas">Comidas</option>
                            <option value="Postres">Postres</option>
                            <option value="Otros">Otros</option>
                        </select>
                    </label>

                    <label>
                        Precio de venta (COP)
                        <input
                            type="number"
                            id="product-price"
                            min="1"
                            step="1"
                            placeholder="Ej. 5000"
                            required
                        >
                    </label>

                    <label class="product-description-field">
                        Descripción (opcional)
                        <input
                            type="text"
                            id="product-description"
                            maxlength="180"
                            placeholder="Descripción del producto"
                        >
                    </label>

                </div>

                <div class="product-form-actions">
                    <button type="button" id="cancel-product-button"
                            class="product-secondary-button">
                        Cancelar
                    </button>

                    <button type="submit" class="product-primary-button">
                        <i class="fa-solid fa-floppy-disk"></i>
                        Guardar producto
                    </button>
                </div>

            </form>

            <div class="products-summary">
                <div>
                    <span id="products-total">0</span>
                    <small>Productos registrados</small>
                </div>

                <div>
                    <span id="products-active">0</span>
                    <small>Productos activos</small>
                </div>
            </div>

            <div id="products-list" class="products-list"></div>

        </div>
    `;

    document
        .getElementById("new-product-button")
        .addEventListener("click", showNewProductForm);

    document
        .getElementById("cancel-product-button")
        .addEventListener("click", closeProductForm);

    document
        .getElementById("product-form")
        .addEventListener("submit", handleProductSubmit);

    document
        .getElementById("product-search")
        .addEventListener("input", handleProductSearch);

    document
        .getElementById("products-list")
        .addEventListener("click", handleProductActions);
}


// CARGAR PRODUCTOS


async function loadProducts() {
    try {
        products = await getAllRecords("products");

        renderProducts(products);
        updateProductSummary();

    } catch (error) {
        console.error("Error cargando productos:", error);

        document.getElementById("products-list").innerHTML = `
            <p class="product-message product-error">
                No se pudieron cargar los productos.
            </p>
        `;
    }
}


// MOSTRAR PRODUCTOS


function renderProducts(list) {
    const listContainer = document.getElementById("products-list");

    if (!list.length) {
        listContainer.innerHTML = `
            <div class="products-empty">
                <i class="fa-solid fa-mug-hot"></i>
                <h3>No hay productos registrados</h3>
                <p>Agrega tu primer producto para comenzar.</p>
            </div>
        `;

        return;
    }

    listContainer.innerHTML = list.map(product => `
        <article class="product-card">

            <div class="product-card-information">
                <div class="product-card-icon">
                    <i class="fa-solid fa-mug-hot"></i>
                </div>

                <div>
                    <h3>${escapeHTML(product.name)}</h3>
                    <span>${escapeHTML(product.category)}</span>

                    ${
                        product.description
                            ? `<p>${escapeHTML(product.description)}</p>`
                            : ""
                    }
                </div>
            </div>

            <div class="product-card-actions">

                <strong>${currency.format(product.price)}</strong>

                <span class="product-status ${product.active ? "active" : "inactive"}">
                    ${product.active ? "Activo" : "Inactivo"}
                </span>

                <div class="product-buttons">

                    <button
                        type="button"
                        data-action="edit"
                        data-id="${product.id}"
                        title="Editar producto"
                        aria-label="Editar ${escapeHTML(product.name)}"
                    >
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button
                        type="button"
                        data-action="toggle"
                        data-id="${product.id}"
                        title="${product.active ? "Desactivar" : "Activar"} producto"
                        aria-label="${product.active ? "Desactivar" : "Activar"} ${escapeHTML(product.name)}"
                    >
                        <i class="fa-solid ${product.active ? "fa-eye-slash" : "fa-eye"}"></i>
                    </button>

                    <button
                        type="button"
                        data-action="delete"
                        data-id="${product.id}"
                        title="Eliminar producto"
                        aria-label="Eliminar ${escapeHTML(product.name)}"
                    >
                        <i class="fa-solid fa-trash"></i>
                    </button>

                </div>
            </div>

        </article>
    `).join("");
}


// RESUMEN DE PRODUCTOS


function updateProductSummary() {
    const total = products.length;
    const active = products.filter(product => product.active).length;

    document.getElementById("products-total").textContent = total;
    document.getElementById("products-active").textContent = active;
}


// FORMULARIO NUEVO PRODUCTO


function showNewProductForm() {
    editingProductId = null;

    const form = document.getElementById("product-form");

    form.reset();

    document.getElementById("product-form-title").textContent =
        "Registrar producto";

    form.hidden = false;

    document.getElementById("product-name").focus();
}

function closeProductForm() {
    const form = document.getElementById("product-form");

    form.reset();
    form.hidden = true;

    editingProductId = null;
}


// GUARDAR PRODUCTO


async function handleProductSubmit(event) {
    event.preventDefault();

    const name = document.getElementById("product-name").value.trim();
    const category = document.getElementById("product-category").value;
    const price = Number(document.getElementById("product-price").value);
    const description = document
        .getElementById("product-description")
        .value.trim();

    if (!name || !category || !Number.isSafeInteger(price) || price <= 0) {
        alert("Verifica el nombre, la categoría y el precio.");
        return;
    }

    const existingProduct = editingProductId !== null
        ? products.find(product => product.id === editingProductId)
        : null;

    const product = {
        name,
        category,
        price,
        description,
        active: existingProduct ? existingProduct.active : true,
        createdAt: existingProduct
            ? existingProduct.createdAt
            : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (editingProductId !== null) {
        product.id = editingProductId;
    }

    try {
        await saveRecord("products", product);

        closeProductForm();
        await loadProducts();

        alert(
            editingProductId === null
                ? "Producto registrado correctamente."
                : "Producto actualizado correctamente."
        );

    } catch (error) {
        console.error("Error guardando producto:", error);
        alert("No se pudo guardar el producto.");
    }
}


// EDITAR PRODUCTO


function editProduct(id) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    editingProductId = id;

    document.getElementById("product-name").value = product.name;
    document.getElementById("product-category").value = product.category;
    document.getElementById("product-price").value = product.price;
    document.getElementById("product-description").value =
        product.description || "";

    document.getElementById("product-form-title").textContent =
        "Editar producto";

    document.getElementById("product-form").hidden = false;

    document.getElementById("product-name").focus();
}


// ACTIVAR / DESACTIVAR


async function toggleProduct(id) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    try {
        await saveRecord("products", {
            ...product,
            active: !product.active,
            updatedAt: new Date().toISOString()
        });

        await loadProducts();

    } catch (error) {
        console.error("Error cambiando estado:", error);
        alert("No se pudo cambiar el estado del producto.");
    }
}


// ELIMINAR PRODUCTO


async function removeProduct(id) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    const confirmed = confirm(
        `¿Seguro que deseas eliminar "${product.name}"?`
    );

    if (!confirmed) return;

    try {
        await deleteRecord("products", id);
        await loadProducts();

    } catch (error) {
        console.error("Error eliminando producto:", error);
        alert("No se pudo eliminar el producto.");
    }
}


// ACCIONES DE LOS PRODUCTOS


function handleProductActions(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    if (!Number.isSafeInteger(id)) return;

    if (action === "edit") {
        editProduct(id);
    }

    if (action === "toggle") {
        toggleProduct(id);
    }

    if (action === "delete") {
        removeProduct(id);
    }
}


// BUSCADOR


function handleProductSearch(event) {
    const search = event.target.value.trim().toLowerCase();

    const filteredProducts = products.filter(product => {
        return (
            product.name.toLowerCase().includes(search) ||
            product.category.toLowerCase().includes(search)
        );
    });

    renderProducts(filteredProducts);
}

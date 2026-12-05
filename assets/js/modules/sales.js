
import {
    saveRecord,
    getAllRecords
} from "../database/db.js";


// 1. CONFIGURACIÓN


const CURRENCY = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

let products = [];
let cart = [];


// 2. INICIALIZAR MÓDULO


export async function initializeSales() {
    const container = document.getElementById("sales-content");

    if (!container) {
        console.warn("No existe el contenedor sales-content.");
        return;
    }

    products = await getAllRecords("products");
    products = products.filter(product => product.active !== false);

    renderSalesInterface(container);
    renderProductOptions();
    renderCart();
    renderSalesHistory();
}


// 3. INTERFAZ


function renderSalesInterface(container) {
    container.innerHTML = `
        <div class="sales-module">

            <div class="sales-toolbar">
                <h3>Nuevo pedido</h3>
                <button type="button" id="clear-cart">
                    <i class="fa-solid fa-trash"></i>
                    Vaciar pedido
                </button>
            </div>

            <div class="sales-form">

                <label for="order-type">Tipo de pedido</label>

                <select id="order-type">
                    <option value="takeaway">Para llevar</option>
                    <option value="table">En mesa</option>
                </select>

                <div id="table-field" hidden>
                    <label for="order-table">Número de mesa</label>
                    <input
                        type="text"
                        id="order-table"
                        placeholder="Ej. Mesa 1"
                    >
                </div>

                <label for="sale-product">Producto</label>

                <select id="sale-product">
                    <option value="">Selecciona un producto</option>
                </select>

                <label for="sale-quantity">Cantidad</label>

                <input
                    type="number"
                    id="sale-quantity"
                    min="1"
                    step="1"
                    value="1"
                >

                <button type="button" id="add-to-cart">
                    <i class="fa-solid fa-plus"></i>
                    Agregar producto
                </button>

            </div>

            <div class="cart-section">
                <h3>Productos del pedido</h3>
                <div id="cart-items"></div>

                <div class="cart-total">
                    <span>Total</span>
                    <strong id="cart-total">$0</strong>
                </div>
            </div>

            <div class="payment-section">

                <label for="payment-method">Método de pago</label>

                <select id="payment-method">
                    <option value="cash">Efectivo</option>
                    <option value="transfer">Transferencia</option>
                    <option value="card">Tarjeta</option>
                </select>

                <button type="button" id="complete-sale">
                    <i class="fa-solid fa-check"></i>
                    Registrar venta
                </button>

            </div>

            <div class="sales-history">
                <h3>Historial de ventas</h3>
                <div id="sales-history-list"></div>
            </div>

        </div>
    `;

    document.getElementById("order-type")
        .addEventListener("change", toggleTableField);

    document.getElementById("add-to-cart")
        .addEventListener("click", addToCart);

    document.getElementById("clear-cart")
        .addEventListener("click", clearCart);

    document.getElementById("complete-sale")
        .addEventListener("click", completeSale);
}


// 4. CARGAR PRODUCTOS


function renderProductOptions() {
    const select = document.getElementById("sale-product");

    products.forEach(product => {
        const option = document.createElement("option");

        option.value = product.id;
        option.textContent =
            `${product.name} - ${CURRENCY.format(product.price)}`;

        select.appendChild(option);
    });
}


// 5. TIPO DE PEDIDO


function toggleTableField() {
    const type = document.getElementById("order-type").value;
    const field = document.getElementById("table-field");

    field.hidden = type !== "table";
}


// 6. AGREGAR PRODUCTOS


function addToCart() {
    const productId = Number(
        document.getElementById("sale-product").value
    );

    const quantity = Number(
        document.getElementById("sale-quantity").value
    );

    if (!productId) {
        alert("Selecciona un producto.");
        return;
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        alert("Ingresa una cantidad válida.");
        return;
    }

    const product = products.find(
        item => Number(item.id) === productId
    );

    if (!product) {
        alert("No se encontró el producto.");
        return;
    }

    const existing = cart.find(
        item => item.productId === productId
    );

    if (existing) {
        existing.quantity += quantity;
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: Number(product.price),
            quantity
        });
    }

    renderCart();
}


// 7. MOSTRAR PEDIDO


function renderCart() {
    const container = document.getElementById("cart-items");
    const totalElement = document.getElementById("cart-total");

    if (!container || !totalElement) return;

    if (cart.length === 0) {
        container.innerHTML = "<p>No hay productos agregados.</p>";
    } else {
        container.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <div>
                    <strong>${escapeHTML(item.name)}</strong>
                    <p>${item.quantity} × ${CURRENCY.format(item.price)}</p>
                </div>

                <strong>
                    ${CURRENCY.format(item.price * item.quantity)}
                </strong>

                <button type="button" data-remove="${index}"
                    aria-label="Quitar producto">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `).join("");

        container.querySelectorAll("[data-remove]").forEach(button => {
            button.addEventListener("click", () => {
                cart.splice(Number(button.dataset.remove), 1);
                renderCart();
            });
        });
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    totalElement.textContent = CURRENCY.format(total);
}


// 8. VACIAR PEDIDO


function clearCart() {
    cart = [];
    renderCart();
}


// 9. REGISTRAR VENTA


async function completeSale() {
    if (cart.length === 0) {
        alert("Agrega al menos un producto.");
        return;
    }

    const orderType = document.getElementById("order-type").value;
    const table = document.getElementById("order-table").value.trim();

    if (orderType === "table" && !table) {
        alert("Escribe el número o nombre de la mesa.");
        return;
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const sale = {
        type: orderType,
        table: orderType === "table" ? table : null,
        items: cart.map(item => ({ ...item })),
        total,
        paymentMethod: document.getElementById("payment-method").value,
        status: "completed",
        createdAt: new Date().toISOString()
    };

    try {
        await saveRecord("sales", sale);

        alert("Venta registrada correctamente.");

        cart = [];
        renderCart();
        await renderSalesHistory();

    } catch (error) {
        console.error("Error al registrar venta:", error);
        alert("No se pudo registrar la venta.");
    }
}


// 10. HISTORIAL


async function renderSalesHistory() {
    const container = document.getElementById("sales-history-list");

    if (!container) return;

    const sales = await getAllRecords("sales");

    if (sales.length === 0) {
        container.innerHTML = "<p>Aún no hay ventas registradas.</p>";
        return;
    }

    const orderedSales = [...sales].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    container.innerHTML = orderedSales.map(sale => `
        <div class="sale-history-item">
            <strong>${CURRENCY.format(sale.total)}</strong>
            <span>${sale.type === "table"
                ? `Mesa: ${escapeHTML(sale.table)}`
                : "Para llevar"}</span>
            <small>${new Date(sale.createdAt).toLocaleString("es-CO")}</small>
        </div>
    `).join("");
}


// 11. SEGURIDAD DE TEXTO HTML


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

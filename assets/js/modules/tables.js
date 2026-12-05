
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

let selectedTableId = null;
let products = [];


// 2. INICIALIZAR


export async function initializeTables() {
    const container = document.getElementById("tables-content");

    if (!container) {
        console.warn("No existe el contenedor tables-content.");
        return;
    }

    products = await getAllRecords("products");
    products = products.filter(product => product.active !== false);

    container.innerHTML = `
        <div class="tables-module">

            <div class="tables-toolbar">
                <h3>Administración de mesas</h3>
                <button type="button" data-action="add-table">
                    <i class="fa-solid fa-plus"></i>
                    Nueva mesa
                </button>
            </div>

            <div id="tables-list"></div>

            <div id="table-detail">
                <p>Selecciona una mesa para consultar su cuenta.</p>
            </div>

        </div>
    `;

    container.addEventListener("click", handleTableActions);

    await renderTables();
}


// 3. MOSTRAR MESAS


async function renderTables() {
    const tables = await getAllRecords("tables");
    const list = document.getElementById("tables-list");

    if (!list) return;

    if (tables.length === 0) {
        list.innerHTML = `
            <p>No hay mesas registradas.
            Utiliza el botón Nueva mesa para comenzar.</p>
        `;
        document.getElementById("table-detail").innerHTML = "";
        return;
    }

    if (!tables.some(table => table.id === selectedTableId)) {
        selectedTableId = tables[0].id;
    }

    list.innerHTML = tables.map(table => {
        const total = calculateTotal(table.items || []);
        const occupied = (table.items || []).length > 0;

        return `
            <button
                type="button"
                class="table-card ${occupied ? "occupied" : "available"}"
                data-action="select-table"
                data-id="${table.id}"
            >
                <strong>${escapeHTML(table.name)}</strong>
                <span>${occupied ? "Ocupada" : "Disponible"}</span>
                <strong>${CURRENCY.format(total)}</strong>
            </button>
        `;
    }).join("");

    await renderTableDetail();
}


// 4. DETALLE DE LA MESA


async function renderTableDetail() {
    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => item.id === selectedTableId
    );

    const detail = document.getElementById("table-detail");

    if (!table || !detail) return;

    const items = table.items || [];
    const total = calculateTotal(items);

    const productOptions = products.map(product => `
        <option value="${product.id}">
            ${escapeHTML(product.name)} -
            ${CURRENCY.format(Number(product.price))}
        </option>
    `).join("");

    detail.innerHTML = `
        <div class="table-account">

            <h3>Cuenta: ${escapeHTML(table.name)}</h3>

            <div class="table-add-product">

                <label for="table-product">Producto</label>

                <select id="table-product">
                    <option value="">Seleccionar producto</option>
                    ${productOptions}
                </select>

                <label for="table-quantity">Cantidad</label>

                <input
                    type="number"
                    id="table-quantity"
                    min="1"
                    step="1"
                    value="1"
                >

                <button type="button" data-action="add-product">
                    Agregar a la cuenta
                </button>

            </div>

            <h4>Consumo</h4>

            <div class="table-account-items">

                ${items.length === 0
                    ? "<p>Esta mesa todavía no tiene consumo.</p>"
                    : items.map((item, index) => `
                        <div class="table-account-item">
                            <div>
                                <strong>${escapeHTML(item.name)}</strong>
                                <p>
                                    ${item.quantity} ×
                                    ${CURRENCY.format(item.price)}
                                </p>
                            </div>

                            <strong>
                                ${CURRENCY.format(
                                    item.quantity * item.price
                                )}
                            </strong>

                            <button
                                type="button"
                                data-action="remove-product"
                                data-index="${index}"
                            >
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    `).join("")
                }

            </div>

            <div class="table-total">
                <span>Total a cobrar</span>
                <strong>${CURRENCY.format(total)}</strong>
            </div>

            <label for="table-payment">Método de pago</label>

            <select id="table-payment">
                <option value="cash">Efectivo</option>
                <option value="transfer">Transferencia</option>
                <option value="card">Tarjeta</option>
            </select>

            <button
                type="button"
                data-action="checkout"
                ${items.length === 0 ? "disabled" : ""}
            >
                <i class="fa-solid fa-cash-register"></i>
                Cobrar y liberar mesa
            </button>

        </div>
    `;
}


// 5. EVENTOS


async function handleTableActions(event) {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;

    try {
        if (action === "add-table") {
            await addTable();
        }

        if (action === "select-table") {
            selectedTableId = Number(button.dataset.id);
            await renderTables();
        }

        if (action === "add-product") {
            await addProductToTable();
        }

        if (action === "remove-product") {
            await removeProductFromTable(
                Number(button.dataset.index)
            );
        }

        if (action === "checkout") {
            await checkoutTable();
        }

    } catch (error) {
        console.error("Error en mesas:", error);
        alert("Ocurrió un error al procesar la operación.");
    }
}


// 6. CREAR MESA


async function addTable() {
    const name = prompt("Nombre o número de la nueva mesa:");

    if (!name || !name.trim()) return;

    const tables = await getAllRecords("tables");

    const exists = tables.some(
        table => table.name.toLowerCase() === name.trim().toLowerCase()
    );

    if (exists) {
        alert("Ya existe una mesa con ese nombre.");
        return;
    }

    const id = await saveRecord("tables", {
        name: name.trim(),
        items: [],
        createdAt: new Date().toISOString()
    });

    selectedTableId = id;

    await renderTables();
}


// 7. AGREGAR PRODUCTO A LA CUENTA


async function addProductToTable() {
    const productId = Number(
        document.getElementById("table-product").value
    );

    const quantity = Number(
        document.getElementById("table-quantity").value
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

    if (!product || !Number.isFinite(Number(product.price)) ||
        Number(product.price) < 0) {
        alert("El producto seleccionado no tiene un precio válido.");
        return;
    }

    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => item.id === selectedTableId
    );

    if (!table) {
        alert("No se encontró la mesa.");
        return;
    }

    if (!Array.isArray(table.items)) {
        table.items = [];
    }

    const existing = table.items.find(
        item => item.productId === product.id
    );

    if (existing) {
        existing.quantity += quantity;
    } else {
        table.items.push({
            productId: product.id,
            name: product.name,
            price: Number(product.price),
            quantity
        });
    }

    table.updatedAt = new Date().toISOString();

    await saveRecord("tables", table);

    await renderTables();
}


// 8. RETIRAR PRODUCTO


async function removeProductFromTable(index) {
    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => item.id === selectedTableId
    );

    if (!table || !table.items[index]) return;

    table.items.splice(index, 1);
    table.updatedAt = new Date().toISOString();

    await saveRecord("tables", table);

    await renderTables();
}


// 9. CALCULAR TOTAL


function calculateTotal(items) {
    return items.reduce((total, item) => {
        return total + (item.price * item.quantity);
    }, 0);
}


// 10. COBRAR Y LIBERAR MESA


async function checkoutTable() {
    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => item.id === selectedTableId
    );

    if (!table || !table.items || table.items.length === 0) {
        alert("La mesa no tiene productos para cobrar.");
        return;
    }

    const total = calculateTotal(table.items);

    const confirmed = confirm(
        `¿Confirmas el cobro de ${CURRENCY.format(total)} ` +
        `de ${table.name}?`
    );

    if (!confirmed) return;

    const paymentMethod =
        document.getElementById("table-payment").value;

    const sale = {
        type: "table",
        table: table.name,
        items: table.items.map(item => ({ ...item })),
        total,
        paymentMethod,
        status: "completed",
        createdAt: new Date().toISOString()
    };

    await saveRecord("sales", sale);

    table.items = [];
    table.updatedAt = new Date().toISOString();

    await saveRecord("tables", table);

    alert(
        `Cobro registrado: ${CURRENCY.format(total)}.\n` +
        "La mesa está disponible nuevamente."
    );

    await renderTables();
}


// 11. PROTEGER TEXTO


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

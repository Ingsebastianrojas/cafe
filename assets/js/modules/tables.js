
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
let isCheckingOut = false;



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

    // Evitar registrar varias veces el mismo evento.
    container.removeEventListener("click", handleTableActions);
    container.addEventListener("click", handleTableActions);

    await renderTables();
}



// 3. OBTENER JORNADA ACTIVA


async function getActiveCashSession() {
    const sessions = await getAllRecords("cashSessions");

    return sessions.find(
        session => session.status === "open"
    ) || null;
}



// 4. MOSTRAR MESAS


async function renderTables() {
    const tables = await getAllRecords("tables");
    const list = document.getElementById("tables-list");

    if (!list) return;

    if (tables.length === 0) {
        list.innerHTML = `
            <p>
                No hay mesas registradas.
                Utiliza el botón Nueva mesa para comenzar.
            </p>
        `;

        document.getElementById("table-detail").innerHTML = "";
        selectedTableId = null;

        return;
    }

    if (!tables.some(
        table => Number(table.id) === Number(selectedTableId)
    )) {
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
                data-id="${Number(table.id)}"
            >
                <strong>${escapeHTML(table.name)}</strong>
                <span>${occupied ? "Ocupada" : "Disponible"}</span>
                <strong>${CURRENCY.format(total)}</strong>
            </button>
        `;
    }).join("");

    await renderTableDetail();
}



// 5. DETALLE DE LA MESA


async function renderTableDetail() {
    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => Number(item.id) === Number(selectedTableId)
    );

    const detail = document.getElementById("table-detail");

    if (!table || !detail) return;

    const items = table.items || [];
    const total = calculateTotal(items);

    const productOptions = products.map(product => `
        <option value="${Number(product.id)}">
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
                                    ${Number(item.quantity)} ×
                                    ${CURRENCY.format(item.price)}
                                </p>
                            </div>

                            <strong>
                                ${CURRENCY.format(
                                    Number(item.quantity) *
                                    Number(item.price)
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



// 6. EVENTOS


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



// 7. CREAR MESA


async function addTable() {
    const name = prompt("Nombre o número de la nueva mesa:");

    if (!name || !name.trim()) return;

    const tables = await getAllRecords("tables");

    const exists = tables.some(
        table =>
            String(table.name).toLowerCase() ===
            name.trim().toLowerCase()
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



// 8. AGREGAR PRODUCTO A LA CUENTA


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

    if (
        !product ||
        !Number.isFinite(Number(product.price)) ||
        Number(product.price) < 0
    ) {
        alert("El producto seleccionado no tiene un precio válido.");
        return;
    }

    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => Number(item.id) === Number(selectedTableId)
    );

    if (!table) {
        alert("No se encontró la mesa.");
        return;
    }

    if (!Array.isArray(table.items)) {
        table.items = [];
    }

    const existing = table.items.find(
        item => Number(item.productId) === Number(product.id)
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



// 9. RETIRAR PRODUCTO


async function removeProductFromTable(index) {
    const tables = await getAllRecords("tables");

    const table = tables.find(
        item => Number(item.id) === Number(selectedTableId)
    );

    if (!table || !Array.isArray(table.items)) return;

    if (!table.items[index]) return;

    table.items.splice(index, 1);

    table.updatedAt = new Date().toISOString();

    await saveRecord("tables", table);

    // Solo actualiza la mesa.
    // Aquí NO se registra ninguna venta.

    await renderTables();
}



// 10. CALCULAR TOTAL


function calculateTotal(items) {
    return items.reduce((total, item) => {
        return total +
            (Number(item.price) * Number(item.quantity));
    }, 0);
}



// 11. COBRAR Y LIBERAR MESA


async function checkoutTable() {
    if (isCheckingOut) return;

    isCheckingOut = true;

    try {
        // A. Verificar jornada activa.

        const activeSession = await getActiveCashSession();

        if (!activeSession) {
            alert(
                "No puedes cobrar esta mesa porque la caja está cerrada.\n\n" +
                "Abre una jornada desde el módulo Control de caja."
            );
            return;
        }

        if (activeSession.id === undefined || activeSession.id === null) {
            alert("La jornada activa no tiene un identificador válido.");
            return;
        }

        // B. Buscar mesa.

        const tables = await getAllRecords("tables");

        const table = tables.find(
            item => Number(item.id) === Number(selectedTableId)
        );

        if (
            !table ||
            !Array.isArray(table.items) ||
            table.items.length === 0
        ) {
            alert("La mesa no tiene productos para cobrar.");
            return;
        }

        // C. Calcular total.

        const total = calculateTotal(table.items);

        if (!Number.isFinite(total) || total <= 0) {
            alert("El total de la cuenta no es válido.");
            return;
        }

        // D. Validar medio de pago.

        const paymentElement = document.getElementById("table-payment");

        if (!paymentElement) {
            alert("No se encontró el selector de medio de pago.");
            return;
        }

        const paymentMethod = paymentElement.value;

        const validPaymentMethods = [
            "cash",
            "transfer",
            "card"
        ];

        if (!validPaymentMethods.includes(paymentMethod)) {
            alert("Selecciona un método de pago válido.");
            return;
        }

        // E. Confirmar cobro.

        const confirmed = confirm(
            `¿Confirmas el cobro de ${CURRENCY.format(total)} ` +
            `de ${table.name}?\n\n` +
            `Medio de pago: ${
                paymentMethod === "cash"
                    ? "Efectivo"
                    : paymentMethod === "card"
                        ? "Tarjeta"
                        : "Transferencia"
            }\n\n` +
            "La venta quedará asociada a la jornada de caja activa."
        );

        if (!confirmed) return;

        // F. Crear venta vinculada a caja.

        const sale = {
            type: "table",
            table: table.name,

            items: table.items.map(item => ({
                ...item
            })),

            total,
            paymentMethod,

            // Identificador de la jornada de caja.
            cashSessionId: activeSession.id,

            status: "completed",
            createdAt: new Date().toISOString()
        };

        // G. Guardar venta.

        const saleId = await saveRecord("sales", sale);

        if (saleId === undefined || saleId === null) {
            throw new Error(
                "No se recibió el identificador de la venta guardada."
            );
        }

        // H. Liberar mesa después de guardar la venta.

        table.items = [];
        table.updatedAt = new Date().toISOString();

        await saveRecord("tables", table);

        // I. Avisar al módulo de caja que hay una nueva venta.

        window.dispatchEvent(
            new CustomEvent("cafe-pos:data-updated")
        );

        // J. Actualizar la interfaz de mesas.

        await renderTables();

        alert(
            `Cobro registrado: ${CURRENCY.format(total)}.\n\n` +
            "La venta quedó asociada a la jornada activa.\n" +
            "La mesa está disponible nuevamente."
        );

    } catch (error) {
        console.error("Error procesando el cobro:", error);

        alert(
            "No fue posible completar el cobro.\n\n" +
            "Revisa la consola para conocer el error."
        );

    } finally {
        isCheckingOut = false;
    }
}



// 12. PROTEGER TEXTO


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

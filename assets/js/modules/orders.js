
import {
    saveRecord,
    getAllRecords,
    deleteRecord
} from "../database/db.js";

const currency = value => new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
}).format(Number(value) || 0);

export async function initializeOrders() {
    const screen = document.getElementById("orders");

    if (!screen) {
        console.warn("No existe la pantalla orders.");
        return;
    }

    let container = screen.querySelector(".orders-module");

    if (!container) {
        container = document.createElement("section");
        container.className = "orders-module";
        screen.appendChild(container);
    }

    container.innerHTML = `
        <h2>Gestión de pedidos</h2>

        <form id="order-form">
            <label>Descripción del pedido</label>
            <input name="description" required maxlength="150"
                placeholder="Ej. Café latte y croissant">

            <label>Mesa</label>
            <input name="table" placeholder="Número de mesa">

            <label>Total del pedido (COP)</label>
            <input name="total" type="number" min="0"
                step="1" required>

            <label>Estado</label>
            <select name="status">
                <option value="pendiente">Pendiente</option>
                <option value="preparacion">En preparación</option>
                <option value="listo">Listo</option>
                <option value="entregado">Entregado</option>
            </select>

            <button type="submit">Guardar pedido</button>
        </form>

        <h3>Pedidos registrados</h3>
        <div id="orders-list"></div>
        <p id="orders-message" aria-live="polite"></p>
    `;

    container.querySelector("#order-form")
        .addEventListener("submit", saveOrder);

    await renderOrders();
}

async function saveOrder(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
        await saveRecord("orders", {
            description: data.get("description").trim(),
            table: data.get("table").trim(),
            total: Number(data.get("total")),
            status: data.get("status"),
            createdAt: new Date().toISOString()
        });

        form.reset();

        document.getElementById("orders-message").textContent =
            "Pedido guardado correctamente.";

        await renderOrders();

    } catch (error) {
        console.error("Error guardando pedido:", error);
        alert("No fue posible guardar el pedido.");
    }
}

async function renderOrders() {
    const list = document.getElementById("orders-list");
    if (!list) return;

    const orders = await getAllRecords("orders");

    if (!orders.length) {
        list.textContent = "No hay pedidos registrados.";
        return;
    }

    list.innerHTML = orders.map(order => `
        <article class="order-item">
            <h4>${escapeHTML(order.description)}</h4>
            <p>Mesa: ${escapeHTML(order.table || "Sin asignar")}</p>
            <p>Total: ${currency(order.total)}</p>
            <p>Estado: ${escapeHTML(order.status)}</p>
            <button type="button" data-delete="${order.id}">
                Eliminar
            </button>
        </article>
    `).join("");

    list.querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", async () => {
            if (!confirm("¿Eliminar este pedido?")) return;

            await deleteRecord("orders", Number(button.dataset.delete));
            await renderOrders();
        });
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

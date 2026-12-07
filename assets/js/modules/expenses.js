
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

export async function initializeExpenses() {
    const screen = document.getElementById("expenses");

    if (!screen) {
        console.warn("No existe la pantalla expenses.");
        return;
    }

    let container = screen.querySelector(".expenses-module");

    if (!container) {
        container = document.createElement("section");
        container.className = "expenses-module";
        screen.appendChild(container);
    }

    container.innerHTML = `
        <h2>Control de gastos</h2>

        <form id="expense-form">
            <label>Descripción</label>
            <input name="description" required maxlength="150">

            <label>Categoría</label>
            <select name="category" required>
                <option value="insumos">Insumos</option>
                <option value="servicios">Servicios</option>
                <option value="arriendo">Arriendo</option>
                <option value="nomina">Nómina</option>
                <option value="mantenimiento">Mantenimiento</option>
                <option value="otros">Otros</option>
            </select>

            <label>Valor (COP)</label>
            <input name="amount" type="number" min="1"
                step="1" required>

            <label>Fecha</label>
            <input name="date" type="date" required>

            <button type="submit">Guardar gasto</button>
        </form>

        <h3>Resumen de gastos</h3>
        <p>Total registrado: <strong id="expenses-total">$0</strong></p>

        <h3>Historial</h3>
        <div id="expenses-list"></div>
    `;

    container.querySelector("#expense-form")
        .addEventListener("submit", saveExpense);

    container.querySelector('[name="date"]').value =
        new Date().toISOString().slice(0, 10);

    await renderExpenses();
}

async function saveExpense(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
        await saveRecord("expenses", {
            description: data.get("description").trim(),
            category: data.get("category"),
            amount: Number(data.get("amount")),
            date: data.get("date"),
            createdAt: new Date().toISOString()
        });

        form.reset();

        form.querySelector('[name="date"]').value =
            new Date().toISOString().slice(0, 10);

        await renderExpenses();

    } catch (error) {
        console.error("Error guardando gasto:", error);
        alert("No fue posible guardar el gasto.");
    }
}

async function renderExpenses() {
    const expenses = await getAllRecords("expenses");

    const total = expenses.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
    );

    document.getElementById("expenses-total").textContent =
        currency(total);

    const list = document.getElementById("expenses-list");

    if (!expenses.length) {
        list.textContent = "No hay gastos registrados.";
        return;
    }

    list.innerHTML = expenses.map(item => `
        <article>
            <strong>${escapeHTML(item.description)}</strong>
            <span>${escapeHTML(item.category)}</span>
            <span>${escapeHTML(item.date)}</span>
            <strong>${currency(item.amount)}</strong>
            <button type="button" data-delete="${item.id}">
                Eliminar
            </button>
        </article>
    `).join("");

    list.querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", async () => {
            if (!confirm("¿Eliminar este gasto?")) return;

            await deleteRecord(
                "expenses",
                Number(button.dataset.delete)
            );

            await renderExpenses();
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


import {
    saveRecord,
    getAllRecords,
    deleteRecord
} from "../database/db.js";

export async function initializeInventory() {
    const screen = document.getElementById("inventory");

    if (!screen) {
        console.warn("No existe la pantalla inventory.");
        return;
    }

    let container = screen.querySelector(".inventory-module");

    if (!container) {
        container = document.createElement("section");
        container.className = "inventory-module";
        screen.appendChild(container);
    }

    container.innerHTML = `
        <h2>Control de inventario</h2>

        <form id="inventory-form">
            <label>Nombre del insumo</label>
            <input name="name" required maxlength="120"
                placeholder="Ej. Café en grano">

            <label>Cantidad disponible</label>
            <input name="quantity" type="number" min="0"
                step="0.01" required>

            <label>Unidad de medida</label>
            <select name="unit">
                <option value="unidad">Unidad</option>
                <option value="kg">Kilogramos</option>
                <option value="g">Gramos</option>
                <option value="litro">Litros</option>
                <option value="ml">Mililitros</option>
                <option value="paquete">Paquetes</option>
            </select>

            <label>Stock mínimo</label>
            <input name="minimum" type="number" min="0"
                step="0.01" value="1" required>

            <button type="submit">Guardar insumo</button>
        </form>

        <h3>Existencias</h3>
        <div id="inventory-list"></div>
    `;

    container.querySelector("#inventory-form")
        .addEventListener("submit", saveInventoryItem);

    await renderInventory();
}

async function saveInventoryItem(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
        await saveRecord("inventory", {
            name: data.get("name").trim(),
            quantity: Number(data.get("quantity")),
            unit: data.get("unit"),
            minimum: Number(data.get("minimum")),
            updatedAt: new Date().toISOString()
        });

        form.reset();

        form.querySelector('[name="minimum"]').value = 1;

        await renderInventory();

    } catch (error) {
        console.error("Error guardando inventario:", error);
        alert("No fue posible guardar el insumo.");
    }
}

async function renderInventory() {
    const items = await getAllRecords("inventory");
    const list = document.getElementById("inventory-list");

    if (!items.length) {
        list.textContent = "No hay insumos registrados.";
        return;
    }

    list.innerHTML = items.map(item => {
        const lowStock =
            Number(item.quantity) <= Number(item.minimum);

        return `
            <article class="${lowStock ? "low-stock" : ""}">
                <strong>${escapeHTML(item.name)}</strong>

                <p>
                    Cantidad: ${Number(item.quantity)}
                    ${escapeHTML(item.unit)}
                </p>

                <p>
                    Stock mínimo: ${Number(item.minimum)}
                    ${escapeHTML(item.unit)}
                </p>

                <p>${lowStock ? "Stock bajo" : "Existencias disponibles"}</p>

                <button type="button" data-delete="${item.id}">
                    Eliminar
                </button>
            </article>
        `;
    }).join("");

    list.querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", async () => {
            if (!confirm("¿Eliminar este insumo del inventario?")) return;

            await deleteRecord(
                "inventory",
                Number(button.dataset.delete)
            );

            await renderInventory();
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

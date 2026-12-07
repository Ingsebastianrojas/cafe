
import { getAllRecords } from "../database/db.js";

const currency = value => new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
}).format(Number(value) || 0);

export async function initializeDashboard() {
    const screen = document.getElementById("dashboard");

    if (!screen) {
        console.warn("No existe la pantalla dashboard.");
        return;
    }

    let container = screen.querySelector(".dashboard-module");

    if (!container) {
        container = document.createElement("section");
        container.className = "dashboard-module";
        screen.appendChild(container);
    }

    container.innerHTML = `
        <div class="dashboard-header">
            <div>
                <span class="dashboard-eyebrow">CAFÉ POS / INICIO</span>
                <h2>Resumen general</h2>
                <p>Consulta el estado actual de tu cafetería.</p>
            </div>

            <button type="button" class="dashboard-refresh" id="dash-refresh">
                <i class="fa-solid fa-rotate-right"></i>
                Actualizar
            </button>
        </div>

        <div class="dashboard-welcome">
            <div>
                <span class="dashboard-welcome-label">PANEL DE CONTROL</span>
                <h3>¡Bienvenido a Café POS!</h3>
                <p>Ten el control de tus ventas, productos y operaciones desde un solo lugar.</p>
            </div>

            <div class="dashboard-welcome-icon">
                <i class="fa-solid fa-mug-hot"></i>
            </div>
        </div>

        <div class="dashboard-section-heading">
            <div>
                <h3>Indicadores del negocio</h3>
                <p>Información general registrada en el sistema</p>
            </div>
        </div>

        <div class="dashboard-module-grid">
            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <span>Ventas registradas</span>
                    <div class="dashboard-stat-icon icon-sales">
                        <i class="fa-solid fa-receipt"></i>
                    </div>
                </div>
                <h3 id="dash-sales">0</h3>
                <small>Operaciones registradas</small>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <span>Ingresos por ventas</span>
                    <div class="dashboard-stat-icon icon-income">
                        <i class="fa-solid fa-sack-dollar"></i>
                    </div>
                </div>
                <h3 id="dash-income">$0</h3>
                <small>Total acumulado de ventas</small>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <span>Productos</span>
                    <div class="dashboard-stat-icon icon-products">
                        <i class="fa-solid fa-box-open"></i>
                    </div>
                </div>
                <h3 id="dash-products">0</h3>
                <small>Productos registrados</small>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <span>Mesas</span>
                    <div class="dashboard-stat-icon icon-tables">
                        <i class="fa-solid fa-chair"></i>
                    </div>
                </div>
                <h3 id="dash-tables">0</h3>
                <small>Mesas registradas</small>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <span>Pedidos</span>
                    <div class="dashboard-stat-icon icon-orders">
                        <i class="fa-solid fa-clipboard-list"></i>
                    </div>
                </div>
                <h3 id="dash-orders">0</h3>
                <small>Pedidos registrados</small>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <span>Inventario</span>
                    <div class="dashboard-stat-icon icon-inventory">
                        <i class="fa-solid fa-boxes-stacked"></i>
                    </div>
                </div>
                <h3 id="dash-inventory">0</h3>
                <small>Elementos registrados</small>
            </article>
        </div>

        <div class="dashboard-footer">
            <span>
                <i class="fa-solid fa-circle-check"></i>
                Datos almacenados en el sistema
            </span>
            <p id="dash-message" aria-live="polite">
                Cargando información...
            </p>
        </div>
    `;

    document.getElementById("dash-refresh")
        .addEventListener("click", loadDashboardData);

    await loadDashboardData();
}

async function loadDashboardData() {
    const message = document.getElementById("dash-message");
    const refreshButton = document.getElementById("dash-refresh");

    if (!message) return;

    try {
        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                Actualizando...
            `;
        }

        const [
            sales,
            products,
            tables,
            orders,
            inventory
        ] = await Promise.all([
            getAllRecords("sales"),
            getAllRecords("products"),
            getAllRecords("tables"),
            getAllRecords("orders"),
            getAllRecords("inventory")
        ]);

        const total = sales.reduce((sum, sale) => {
            return sum + Number(
                sale.total ??
                sale.total_amount ??
                sale.amount ??
                0
            );
        }, 0);

        document.getElementById("dash-sales").textContent =
            sales.length;

        document.getElementById("dash-income").textContent =
            currency(total);

        document.getElementById("dash-products").textContent =
            products.length;

        document.getElementById("dash-tables").textContent =
            tables.length;

        document.getElementById("dash-orders").textContent =
            orders.length;

        document.getElementById("dash-inventory").textContent =
            inventory.length;

        message.textContent = "Información actualizada correctamente.";

    } catch (error) {
        console.error("Error cargando dashboard:", error);
        message.textContent = "No fue posible cargar toda la información.";
    } finally {
        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.innerHTML = `
                <i class="fa-solid fa-rotate-right"></i>
                Actualizar
            `;
        }
    }
}

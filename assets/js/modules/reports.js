
import { openDatabase } from "../database/db.js";


// 1. INICIALIZACIÓN DEL MÓDULO


export async function initializeReports() {
    console.log("Inicializando módulo de reportes...");

    try {
        const database = await openDatabase();

        if (!database) {
            throw new Error("No se pudo acceder a IndexedDB.");
        }

        initializeReportInterface();

        console.log("Módulo de reportes inicializado correctamente.");

    } catch (error) {
        console.error("Error al inicializar reportes:", error);
    }
}



// 2. INTERFAZ DE REPORTES


function initializeReportInterface() {
    const reportScreen = document.getElementById("reports");

    if (!reportScreen) {
        console.warn(
            "No se encontró la pantalla HTML con id='reports'."
        );
        return;
    }

    const reportContainer =
        reportScreen.querySelector(".reports-container");

    if (!reportContainer) {
        console.warn(
            "No se encontró .reports-container en la pantalla de reportes."
        );
        return;
    }

    reportContainer.innerHTML = `
        <div class="report-header">
            <h2>Reportes</h2>
            <p>Resumen de la actividad de Café POS</p>
        </div>

        <div class="report-cards">
            <article class="report-card">
                <span>Ventas registradas</span>
                <h3 id="report-sales-count">0</h3>
            </article>

            <article class="report-card">
                <span>Total de ventas</span>
                <h3 id="report-sales-total">$0</h3>
            </article>

            <article class="report-card">
                <span>Promedio por venta</span>
                <h3 id="report-sales-average">$0</h3>
            </article>
        </div>

        <div class="report-actions">
            <button type="button" id="refresh-reports">
                Actualizar reportes
            </button>
        </div>

        <p id="reports-message" aria-live="polite"></p>
    `;

    const refreshButton =
        document.getElementById("refresh-reports");

    refreshButton.addEventListener("click", loadSalesReport);

    loadSalesReport();
}



// 3. CONSULTAR VENTAS EN INDEXEDDB


async function loadSalesReport() {
    const message = document.getElementById("reports-message");

    try {
        const database = await openDatabase();

        const sales = await getRecords(database, "sales");

        calculateSalesSummary(sales);

        if (message) {
            message.textContent = "Reportes actualizados correctamente.";
        }

    } catch (error) {
        console.error("Error consultando las ventas:", error);

        if (message) {
            message.textContent =
                "No fue posible cargar los reportes. Revisa la consola.";
        }
    }
}



// 4. OBTENER REGISTROS DE INDEXEDDB


function getRecords(database, storeName) {
    return new Promise((resolve, reject) => {
        if (!database.objectStoreNames.contains(storeName)) {
            reject(
                new Error(
                    `No existe el almacén '${storeName}' en IndexedDB.`
                )
            );
            return;
        }

        const transaction = database.transaction(
            storeName,
            "readonly"
        );

        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}



// 5. CALCULAR RESUMEN DE VENTAS


function calculateSalesSummary(sales) {
    const totalSales = sales.length;

    const totalAmount = sales.reduce((sum, sale) => {
        const amount = Number(
            sale.total ??
            sale.total_amount ??
            sale.amount ??
            0
        );

        return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0);

    const average = totalSales > 0
        ? totalAmount / totalSales
        : 0;

    document.getElementById("report-sales-count").textContent =
        totalSales.toLocaleString("es-CO");

    document.getElementById("report-sales-total").textContent =
        formatCurrency(totalAmount);

    document.getElementById("report-sales-average").textContent =
        formatCurrency(average);
}



// 6. FORMATO DE MONEDA


function formatCurrency(value) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(value);
}

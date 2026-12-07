
import {
    saveRecord,
    getAllRecords,
    deleteRecord
} from "../database/db.js";




// 1. CONFIGURACIÓN


const currency = value => new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
}).format(Number(value) || 0);

const PAYMENT_METHODS = {
    cash: "Efectivo",
    card: "Tarjeta",
    transfer: "Transferencia"
};




// 2. INICIALIZACIÓN


export async function initializeCash() {
    const screen = document.getElementById("cash");

    if (!screen) {
        console.warn("No existe la pantalla cash.");
        return;
    }

    let container = screen.querySelector(".cash-module");

    if (!container) {
        container = document.createElement("section");
        container.className = "cash-module";
        screen.appendChild(container);
    }

    container.innerHTML = `
        <div class="cash-header">
            <div>
                <span class="cash-eyebrow">CAFÉ POS / FINANZAS</span>
                <h2>Control de caja</h2>
                <p>Administra las jornadas, ingresos y egresos de tu cafetería.</p>
            </div>
            <div class="cash-header-icon">
                <i class="fa-solid fa-cash-register"></i>
            </div>
        </div>

        <section id="cash-session-status" class="cash-session-status"></section>

        <div id="cash-session-actions" class="cash-session-actions"></div>

        <div class="cash-summary">

            <article class="cash-summary-card">
                <div class="cash-summary-top">
                    <span>Ventas de la jornada</span>
                    <div class="cash-icon cash-icon-income">
                        <i class="fa-solid fa-receipt"></i>
                    </div>
                </div>
                <h3 id="cash-sales">$0</h3>
                <small>Ventas registradas en esta jornada</small>
            </article>

            <article class="cash-summary-card">
                <div class="cash-summary-top">
                    <span>Ingresos adicionales</span>
                    <div class="cash-icon cash-icon-income">
                        <i class="fa-solid fa-arrow-trend-up"></i>
                    </div>
                </div>
                <h3 id="cash-income">$0</h3>
                <small>Entradas manuales de dinero</small>
            </article>

            <article class="cash-summary-card">
                <div class="cash-summary-top">
                    <span>Egresos</span>
                    <div class="cash-icon cash-icon-expense">
                        <i class="fa-solid fa-arrow-trend-down"></i>
                    </div>
                </div>
                <h3 id="cash-expenses">$0</h3>
                <small>Salidas manuales de dinero</small>
            </article>

            <article class="cash-summary-card cash-balance-card">
                <div class="cash-summary-top">
                    <span>Balance de jornada</span>
                    <div class="cash-icon cash-icon-balance">
                        <i class="fa-solid fa-wallet"></i>
                    </div>
                </div>
                <h3 id="cash-module-balance">$0</h3>
                <small>Saldo inicial + ventas + ingresos - egresos</small>
            </article>

        </div>

        <div id="cash-details" class="cash-details"></div>

        <div class="cash-content-grid">

            <section class="cash-panel cash-form-panel">
                <div class="cash-panel-heading">
                    <div>
                        <h3>Nuevo movimiento</h3>
                        <p>Registra ingresos o egresos adicionales.</p>
                    </div>
                    <i class="fa-solid fa-pen-to-square"></i>
                </div>

                <form id="cash-form" class="cash-form">

                    <div class="cash-field">
                        <label for="cash-type">Tipo de movimiento</label>
                        <select name="type" id="cash-type" required>
                            <option value="ingreso">Ingreso</option>
                            <option value="egreso">Egreso</option>
                        </select>
                    </div>

                    <div class="cash-field">
                        <label for="cash-description">Descripción</label>
                        <input
                            type="text"
                            name="description"
                            id="cash-description"
                            placeholder="Ej. Compra de insumos"
                            maxlength="150"
                            required
                        >
                    </div>

                    <div class="cash-field">
                        <label for="cash-amount">Valor (COP)</label>
                        <div class="cash-input-money">
                            <span>$</span>
                            <input
                                type="number"
                                name="amount"
                                id="cash-amount"
                                placeholder="0"
                                min="1"
                                step="1"
                                required
                            >
                        </div>
                    </div>

                    <div class="cash-field">
                        <label for="cash-payment-method">Medio de pago</label>
                        <select name="paymentMethod" id="cash-payment-method" required>
                            <option value="cash">Efectivo</option>
                            <option value="transfer">Transferencia</option>
                            <option value="card">Tarjeta</option>
                        </select>
                    </div>

                    <button type="submit" class="cash-submit" id="cash-submit">
                        <i class="fa-solid fa-plus"></i>
                        Registrar movimiento
                    </button>

                    <p id="cash-message" aria-live="polite"></p>

                </form>
            </section>


            <section class="cash-panel cash-history-panel">

                <div class="cash-panel-heading">
                    <div>
                        <h3>Movimientos de caja</h3>
                        <p>Registros de la jornada seleccionada.</p>
                    </div>
                    <i class="fa-solid fa-clock-rotate-left"></i>
                </div>

                <div id="cash-list" class="cash-list">
                    <p class="cash-empty">Cargando movimientos...</p>
                </div>

            </section>

        </div>


        <section class="cash-panel cash-history-sessions">

            <div class="cash-panel-heading">
                <div>
                    <h3>Historial de jornadas</h3>
                    <p>Consulta las aperturas y cierres anteriores.</p>
                </div>
                <i class="fa-solid fa-calendar-days"></i>
            </div>

            <div id="cash-sessions-list">
                <p class="cash-empty">Cargando jornadas...</p>
            </div>

        </section>
    `;

    container.querySelector("#cash-form")
        .addEventListener("submit", saveCashMovement);

    window.removeEventListener(
        "cafe-pos:data-updated",
        handleCashUpdate
    );

    window.addEventListener(
        "cafe-pos:data-updated",
        handleCashUpdate
    );

    await renderCash();
}




// 3. ACTUALIZACIÓN GLOBAL


function notifyDataUpdated() {
    window.dispatchEvent(
        new CustomEvent("cafe-pos:data-updated")
    );
}

async function handleCashUpdate() {
    await renderCash();
}




// 4. OBTENER JORNADA ACTIVA


async function getActiveSession() {
    const sessions = await getAllRecords("cashSessions");

    return sessions.find(
        session => session.status === "open"
    ) || null;
}




// 5. APERTURA DE CAJA


async function openCashSession(event) {
    event.preventDefault();

    const form = event.currentTarget;

    const openingAmount = Number(
        new FormData(form).get("openingAmount")
    );

    const message = document.getElementById(
        "cash-session-message"
    );

    if (!Number.isFinite(openingAmount) || openingAmount < 0) {
        message.textContent = "Ingresa un valor de apertura válido.";
        return;
    }

    try {
        const existingSession = await getActiveSession();

        if (existingSession) {
            message.textContent = "Ya existe una jornada abierta.";
            return;
        }

        const session = {
            openingAmount,
            openedAt: new Date().toISOString(),
            closedAt: null,
            status: "open"
        };

        const sessionId = await saveRecord(
            "cashSessions",
            session
        );

        if (sessionId === undefined || sessionId === null) {
            throw new Error("No se pudo guardar la jornada.");
        }

        alert("La caja se abrió correctamente.");

        await renderCash();

        // Actualiza el dashboard y los demás módulos.
        notifyDataUpdated();

    } catch (error) {
        console.error("Error abriendo caja:", error);

        if (message) {
            message.textContent = "No fue posible abrir la caja.";
        }
    }
}




// 6. REGISTRO DE MOVIMIENTOS


async function saveCashMovement(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const description = String(
        data.get("description") || ""
    ).trim();

    const amount = Number(data.get("amount"));

    const type = String(data.get("type"));

    const paymentMethod = String(
        data.get("paymentMethod")
    );

    const message = document.getElementById("cash-message");

    const submitButton = document.getElementById("cash-submit");

    if (!description || !Number.isFinite(amount) || amount <= 0) {
        message.textContent = "Verifica la descripción y el valor.";
        return;
    }

    if (!["ingreso", "egreso"].includes(type)) {
        message.textContent = "Selecciona un tipo de movimiento válido.";
        return;
    }

    if (!PAYMENT_METHODS[paymentMethod]) {
        message.textContent = "Selecciona un medio de pago válido.";
        return;
    }

    try {
        const session = await getActiveSession();

        if (!session) {
            message.textContent =
                "Debes abrir una jornada antes de registrar movimientos.";
            return;
        }

        submitButton.disabled = true;

        submitButton.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Registrando...
        `;

        await saveRecord("cashMovements", {
            cashSessionId: session.id,
            type,
            description,
            amount,
            paymentMethod,
            date: new Date().toISOString()
        });

        form.reset();

        message.textContent =
            "Movimiento registrado correctamente.";

        await renderCash();

        notifyDataUpdated();

    } catch (error) {
        console.error("Error registrando movimiento:", error);

        message.textContent =
            "No se pudo registrar el movimiento.";

    } finally {
        submitButton.disabled = false;

        submitButton.innerHTML = `
            <i class="fa-solid fa-plus"></i>
            Registrar movimiento
        `;
    }
}




// 7. CIERRE DE CAJA


async function closeCashSession(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const countedCash = Number(
        data.get("countedCash")
    );

    const message = document.getElementById(
        "cash-close-message"
    );

    if (!Number.isFinite(countedCash) || countedCash < 0) {
        message.textContent =
            "Ingresa el efectivo contado correctamente.";
        return;
    }

    try {
        const session = await getActiveSession();

        if (!session) {
            message.textContent = "No hay una jornada abierta.";
            return;
        }

        const [movements, sales] = await Promise.all([
            getAllRecords("cashMovements"),
            getAllRecords("sales")
        ]);

        const sessionMovements = movements.filter(
            item => Number(item.cashSessionId) === Number(session.id)
        );

        const sessionSales = sales.filter(
            sale => Number(sale.cashSessionId) === Number(session.id)
        );

        // Ventas realizadas en efectivo.
        const cashSales = sumSalesByPayment(
            sessionSales,
            "cash"
        );

        // Ingresos manuales en efectivo.
        const cashIncome = sessionMovements
            .filter(item =>
                item.type === "ingreso" &&
                item.paymentMethod === "cash"
            )
            .reduce(
                (sum, item) => sum + Number(item.amount || 0),
                0
            );

        // Egresos manuales en efectivo.
        const cashExpenses = sessionMovements
            .filter(item =>
                item.type === "egreso" &&
                item.paymentMethod === "cash"
            )
            .reduce(
                (sum, item) => sum + Number(item.amount || 0),
                0
            );

        // Efectivo físico esperado.
        const expectedCash =
            Number(session.openingAmount || 0) +
            cashSales +
            cashIncome -
            cashExpenses;

        const difference = countedCash - expectedCash;

        // Total de ventas por todos los medios de pago.
        const totalSales = sessionSales.reduce(
            (sum, sale) => sum + Number(sale.total || 0),
            0
        );

        // Total de ingresos adicionales.
        const totalIncome = sessionMovements
            .filter(item => item.type === "ingreso")
            .reduce(
                (sum, item) => sum + Number(item.amount || 0),
                0
            );

        // Total de egresos.
        const totalExpenses = sessionMovements
            .filter(item => item.type === "egreso")
            .reduce(
                (sum, item) => sum + Number(item.amount || 0),
                0
            );

        // Balance general de la jornada.
        const balance =
            Number(session.openingAmount || 0) +
            totalSales +
            totalIncome -
            totalExpenses;

        const confirmClose = confirm(
            "¿Confirmas el cierre de caja?\n\n" +
            "Efectivo esperado: " + currency(expectedCash) + "\n" +
            "Efectivo contado: " + currency(countedCash) + "\n" +
            "Diferencia: " + currency(difference) + "\n\n" +
            "Balance de jornada: " + currency(balance)
        );

        if (!confirmClose) return;

        const closedSession = {
            ...session,
            status: "closed",
            closedAt: new Date().toISOString(),

            summary: {
                totalSales,
                totalIncome,
                totalExpenses,
                expectedCash,
                countedCash,
                difference,
                balance
            }
        };

        await saveRecord(
            "cashSessions",
            closedSession
        );

        alert(
            "Jornada cerrada correctamente.\n\n" +
            "Efectivo esperado: " + currency(expectedCash) + "\n" +
            "Efectivo contado: " + currency(countedCash) + "\n" +
            "Diferencia: " + currency(difference) + "\n" +
            "Balance de jornada: " + currency(balance)
        );

        await renderCash();

        // Actualiza el panel principal después del cierre.
        notifyDataUpdated();

    } catch (error) {
        console.error("Error cerrando caja:", error);

        if (message) {
            message.textContent =
                "No fue posible cerrar la jornada.";
        }
    }
}




// 8. CÁLCULOS


function sumSalesByPayment(sales, paymentMethod) {
    return sales
        .filter(sale => sale.paymentMethod === paymentMethod)
        .reduce(
            (sum, sale) => sum + Number(sale.total || 0),
            0
        );
}

function calculateMovementTotal(movements, type) {
    return movements
        .filter(item => item.type === type)
        .reduce(
            (sum, item) => sum + Number(item.amount || 0),
            0
        );
}




// 9. ACTUALIZAR DASHBOARD


function updateDashboardCash(
    activeSession,
    sessions,
    movements,
    sales
) {
    const statusElement = document.getElementById("cash-status");

    const balanceElement = document.getElementById(
        "dash-cash-balance"
    );

    if (!statusElement && !balanceElement) {
        return;
    }

    let balance = 0;

    if (activeSession) {
        // Balance de la jornada que está abierta.
        const sessionMovements = movements.filter(
            item => Number(item.cashSessionId) === Number(activeSession.id)
        );

        const sessionSales = sales.filter(
            sale => Number(sale.cashSessionId) === Number(activeSession.id)
        );

        const totalSales = sessionSales.reduce(
            (sum, sale) => sum + Number(sale.total || 0),
            0
        );

        const income = calculateMovementTotal(
            sessionMovements,
            "ingreso"
        );

        const expenses = calculateMovementTotal(
            sessionMovements,
            "egreso"
        );

        balance =
            Number(activeSession.openingAmount || 0) +
            totalSales +
            income -
            expenses;

    } else {
        // Si la caja está cerrada, conservar el balance
        // de la última jornada cerrada.
        const lastClosedSession = sessions
            .filter(session => session.status === "closed")
            .sort(
                (a, b) =>
                    new Date(b.closedAt || 0).getTime() -
                    new Date(a.closedAt || 0).getTime()
            )[0];

        if (lastClosedSession) {
            const summary = lastClosedSession.summary || {};

            balance = Number(
                summary.balance ??
                (
                    Number(lastClosedSession.openingAmount || 0) +
                    Number(summary.totalSales || 0) +
                    Number(summary.totalIncome || 0) -
                    Number(summary.totalExpenses || 0)
                )
            );
        }
    }

    if (statusElement) {
        statusElement.textContent = activeSession
            ? "Abierta"
            : "Cerrada";
    }

    if (balanceElement) {
        balanceElement.textContent = currency(balance);
    }

    // También actualiza el resumen estático que existe
    // actualmente en index.html, si está presente.
    const staticCashBalance = document.querySelector(
        "#cash-balance"
    );

    if (staticCashBalance) {
        staticCashBalance.textContent = currency(
            activeSession ? balance : 0
        );
    }
}




// 10. RENDERIZAR CAJA


async function renderCash() {
    try {
        const [sessions, movements, sales] = await Promise.all([
            getAllRecords("cashSessions"),
            getAllRecords("cashMovements"),
            getAllRecords("sales")
        ]);

        const activeSession = sessions.find(
            session => session.status === "open"
        ) || null;

        renderSessionActions(activeSession);

        renderSessionStatus(activeSession);

        renderSessionDetails(
            activeSession,
            movements,
            sales
        );

        const sessionMovements = activeSession
            ? movements.filter(
                item => Number(item.cashSessionId) === Number(activeSession.id)
            )
            : [];

        const sessionSales = activeSession
            ? sales.filter(
                sale => Number(sale.cashSessionId) === Number(activeSession.id)
            )
            : [];

        const totalSales = sessionSales.reduce(
            (sum, sale) => sum + Number(sale.total || 0),
            0
        );

        const income = calculateMovementTotal(
            sessionMovements,
            "ingreso"
        );

        const expenses = calculateMovementTotal(
            sessionMovements,
            "egreso"
        );

        const balance =
            Number(activeSession?.openingAmount || 0) +
            totalSales +
            income -
            expenses;

        document.getElementById("cash-sales").textContent =
            currency(totalSales);

        document.getElementById("cash-income").textContent =
            currency(income);

        document.getElementById("cash-expenses").textContent =
            currency(expenses);

        document.getElementById("cash-module-balance").textContent =
            currency(balance);

        renderMovementList(
            sessionMovements,
            Boolean(activeSession)
        );

        renderSessionsHistory(sessions);

        // Actualizar el panel principal.
        updateDashboardCash(
            activeSession,
            sessions,
            movements,
            sales
        );

    } catch (error) {
        console.error("Error cargando caja:", error);

        const list = document.getElementById("cash-list");

        if (list) {
            list.textContent =
                "No fue posible cargar la información de caja.";
        }
    }
}




// 11. ESTADO DE LA JORNADA


function renderSessionStatus(session) {
    const status = document.getElementById(
        "cash-session-status"
    );

    if (!session) {
        status.innerHTML = `
            <div class="cash-status-indicator closed"></div>
            <div>
                <strong>Caja cerrada</strong>
                <span>Abre una jornada para comenzar a registrar operaciones.</span>
            </div>
        `;

        return;
    }

    const openedAt = new Date(
        session.openedAt
    ).toLocaleString("es-CO", {
        dateStyle: "medium",
        timeStyle: "short"
    });

    status.innerHTML = `
        <div class="cash-status-indicator open"></div>

        <div>
            <strong>Jornada activa</strong>
            <span>Abierta el ${escapeHTML(openedAt)}</span>
        </div>

        <div class="cash-status-opening">
            <small>Efectivo inicial</small>
            <strong>${currency(session.openingAmount)}</strong>
        </div>
    `;
}




// 12. BOTONES DE APERTURA Y CIERRE


function renderSessionActions(session) {
    const actions = document.getElementById(
        "cash-session-actions"
    );

    if (!session) {
        actions.innerHTML = `
            <section class="cash-panel cash-session-panel">

                <div class="cash-panel-heading">
                    <div>
                        <h3>Abrir nueva jornada</h3>
                        <p>Registra el dinero físico disponible al comenzar.</p>
                    </div>
                    <i class="fa-solid fa-unlock-keyhole"></i>
                </div>

                <form id="cash-open-form" class="cash-session-form">

                    <div class="cash-field">
                        <label for="cash-opening-amount">
                            Efectivo inicial (COP)
                        </label>

                        <div class="cash-input-money">
                            <span>$</span>

                            <input
                                type="number"
                                id="cash-opening-amount"
                                name="openingAmount"
                                min="0"
                                step="1"
                                placeholder="Ej. 50000"
                                required
                            >
                        </div>
                    </div>

                    <button type="submit" class="cash-submit">
                        <i class="fa-solid fa-play"></i>
                        Abrir caja
                    </button>

                    <p id="cash-session-message" aria-live="polite"></p>

                </form>
            </section>
        `;

        actions.querySelector("#cash-open-form")
            .addEventListener("submit", openCashSession);

        return;
    }

    actions.innerHTML = `
        <section class="cash-panel cash-session-panel">

            <div class="cash-panel-heading">
                <div>
                    <h3>Cerrar jornada</h3>
                    <p>Cuenta el efectivo físico disponible antes de cerrar.</p>
                </div>
                <i class="fa-solid fa-lock"></i>
            </div>

            <form id="cash-close-form" class="cash-session-form">

                <div class="cash-field">
                    <label for="cash-counted-amount">
                        Efectivo contado (COP)
                    </label>

                    <div class="cash-input-money">
                        <span>$</span>

                        <input
                            type="number"
                            id="cash-counted-amount"
                            name="countedCash"
                            min="0"
                            step="1"
                            placeholder="Ej. 150000"
                            required
                        >
                    </div>
                </div>

                <button type="submit" class="cash-close-button">
                    <i class="fa-solid fa-lock"></i>
                    Cerrar jornada
                </button>

                <p id="cash-close-message" aria-live="polite"></p>

            </form>
        </section>
    `;

    actions.querySelector("#cash-close-form")
        .addEventListener("submit", closeCashSession);
}




// 13. DESGLOSE DE CAJA


function renderSessionDetails(session, movements, sales) {
    const details = document.getElementById("cash-details");

    if (!session) {
        details.innerHTML = `
            <div class="cash-empty">
                Abre una jornada para consultar el desglose de caja.
            </div>
        `;

        return;
    }

    const sessionMovements = movements.filter(
        item => Number(item.cashSessionId) === Number(session.id)
    );

    const sessionSales = sales.filter(
        sale => Number(sale.cashSessionId) === Number(session.id)
    );

    const cashSales = sumSalesByPayment(
        sessionSales,
        "cash"
    );

    const cardSales = sumSalesByPayment(
        sessionSales,
        "card"
    );

    const transferSales = sumSalesByPayment(
        sessionSales,
        "transfer"
    );

    const cashIncome = sessionMovements
        .filter(item =>
            item.type === "ingreso" &&
            item.paymentMethod === "cash"
        )
        .reduce(
            (sum, item) => sum + Number(item.amount || 0),
            0
        );

    const cashExpenses = sessionMovements
        .filter(item =>
            item.type === "egreso" &&
            item.paymentMethod === "cash"
        )
        .reduce(
            (sum, item) => sum + Number(item.amount || 0),
            0
        );

    const expectedCash =
        Number(session.openingAmount || 0) +
        cashSales +
        cashIncome -
        cashExpenses;

    details.innerHTML = `
        <section class="cash-panel cash-breakdown">

            <div class="cash-panel-heading">
                <div>
                    <h3>Desglose de la jornada</h3>
                    <p>Distribución de las operaciones registradas.</p>
                </div>
                <i class="fa-solid fa-chart-pie"></i>
            </div>

            <div class="cash-breakdown-grid">

                <div>
                    <span>Efectivo inicial</span>
                    <strong>${currency(session.openingAmount)}</strong>
                </div>

                <div>
                    <span>Ventas en efectivo</span>
                    <strong>${currency(cashSales)}</strong>
                </div>

                <div>
                    <span>Ventas con tarjeta</span>
                    <strong>${currency(cardSales)}</strong>
                </div>

                <div>
                    <span>Ventas por transferencia</span>
                    <strong>${currency(transferSales)}</strong>
                </div>

                <div>
                    <span>Ingresos adicionales en efectivo</span>
                    <strong>${currency(cashIncome)}</strong>
                </div>

                <div>
                    <span>Egresos en efectivo</span>
                    <strong>${currency(cashExpenses)}</strong>
                </div>

            </div>

            <div class="cash-expected">
                <span>Efectivo esperado en caja</span>
                <strong>${currency(expectedCash)}</strong>
            </div>

        </section>
    `;
}




// 14. HISTORIAL DE MOVIMIENTOS


function renderMovementList(movements, hasActiveSession) {
    const list = document.getElementById("cash-list");

    if (!hasActiveSession) {
        list.innerHTML = `
            <div class="cash-empty">
                <i class="fa-solid fa-lock"></i>
                <strong>No hay una jornada activa</strong>
                <span>Abre una jornada para registrar movimientos.</span>
            </div>
        `;

        return;
    }

    if (!movements.length) {
        list.innerHTML = `
            <div class="cash-empty">
                <i class="fa-solid fa-receipt"></i>
                <strong>No hay movimientos registrados</strong>
                <span>Los ingresos y egresos aparecerán aquí.</span>
            </div>
        `;

        return;
    }

    const sorted = [...movements].sort(
        (a, b) =>
            new Date(b.date).getTime() -
            new Date(a.date).getTime()
    );

    list.innerHTML = sorted.map(item => {
        const isIncome = item.type === "ingreso";

        const date = item.date
            ? new Date(item.date).toLocaleString("es-CO", {
                dateStyle: "short",
                timeStyle: "short"
            })
            : "Sin fecha";

        const payment =
            PAYMENT_METHODS[item.paymentMethod] ||
            "No especificado";

        return `
            <article class="cash-movement">

                <div class="cash-movement-icon ${isIncome ? "movement-income" : "movement-expense"}">
                    <i class="fa-solid ${isIncome ? "fa-arrow-down" : "fa-arrow-up"}"></i>
                </div>

                <div class="cash-movement-info">
                    <strong>${escapeHTML(item.description)}</strong>
                    <span>${escapeHTML(date)} · ${payment}</span>
                </div>

                <div class="cash-movement-value">
                    <strong class="${isIncome ? "text-income" : "text-expense"}">
                        ${isIncome ? "+" : "-"}${currency(item.amount)}
                    </strong>
                    <small>${isIncome ? "Ingreso" : "Egreso"}</small>
                </div>

                <button
                    type="button"
                    class="cash-delete"
                    data-delete="${Number(item.id)}"
                    aria-label="Eliminar movimiento"
                    title="Eliminar movimiento"
                >
                    <i class="fa-solid fa-trash-can"></i>
                </button>

            </article>
        `;
    }).join("");

    list.querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", async () => {
            if (!confirm("¿Deseas eliminar este movimiento?")) {
                return;
            }

            try {
                const session = await getActiveSession();

                if (!session) {
                    alert(
                        "No puedes modificar movimientos sin una jornada activa."
                    );
                    return;
                }

                const movementId = Number(
                    button.dataset.delete
                );

                // Comprobar que el movimiento pertenece
                // a la jornada actualmente abierta.
                const allMovements = await getAllRecords(
                    "cashMovements"
                );

                const movement = allMovements.find(
                    item => Number(item.id) === movementId
                );

                if (
                    !movement ||
                    Number(movement.cashSessionId) !== Number(session.id)
                ) {
                    alert(
                        "El movimiento no pertenece a la jornada activa."
                    );
                    return;
                }

                await deleteRecord(
                    "cashMovements",
                    movementId
                );

                await renderCash();

                notifyDataUpdated();

            } catch (error) {
                console.error(
                    "Error eliminando movimiento:",
                    error
                );

                alert("No se pudo eliminar el movimiento.");
            }
        });
    });
}




// 15. HISTORIAL DE JORNADAS


function renderSessionsHistory(sessions) {
    const list = document.getElementById(
        "cash-sessions-list"
    );

    const closedSessions = sessions
        .filter(session => session.status === "closed")
        .sort(
            (a, b) =>
                new Date(b.closedAt || 0).getTime() -
                new Date(a.closedAt || 0).getTime()
        );

    if (!closedSessions.length) {
        list.innerHTML = `
            <div class="cash-empty">
                <i class="fa-solid fa-calendar-xmark"></i>
                <strong>Aún no hay jornadas cerradas</strong>
                <span>Cuando cierres una jornada, aparecerá aquí.</span>
            </div>
        `;

        return;
    }

    list.innerHTML = closedSessions.map(session => {
        const summary = session.summary || {};

        const opened = session.openedAt
            ? new Date(session.openedAt).toLocaleString("es-CO")
            : "Sin fecha";

        const closed = session.closedAt
            ? new Date(session.closedAt).toLocaleString("es-CO")
            : "Sin fecha";

        const difference = Number(
            summary.difference || 0
        );

        return `
            <article class="cash-session-history-item">

                <div class="cash-session-history-heading">
                    <strong>Jornada #${Number(session.id)}</strong>
                    <span class="cash-closed-label">Cerrada</span>
                </div>

                <div class="cash-session-history-dates">
                    <span>
                        <strong>Apertura:</strong>
                        ${escapeHTML(opened)}
                    </span>

                    <span>
                        <strong>Cierre:</strong>
                        ${escapeHTML(closed)}
                    </span>
                </div>

                <div class="cash-session-history-values">

                    <div>
                        <small>Efectivo inicial</small>
                        <strong>${currency(session.openingAmount)}</strong>
                    </div>

                    <div>
                        <small>Ventas</small>
                        <strong>${currency(summary.totalSales)}</strong>
                    </div>

                    <div>
                        <small>Efectivo esperado</small>
                        <strong>${currency(summary.expectedCash)}</strong>
                    </div>

                    <div>
                        <small>Efectivo contado</small>
                        <strong>${currency(summary.countedCash)}</strong>
                    </div>

                    <div>
                        <small>Diferencia</small>
                        <strong class="${difference < 0 ? "text-expense" : "text-income"}">
                            ${currency(difference)}
                        </strong>
                    </div>

                    <div>
                        <small>Balance de jornada</small>
                        <strong>${currency(
                            summary.balance ??
                            (
                                Number(session.openingAmount || 0) +
                                Number(summary.totalSales || 0) +
                                Number(summary.totalIncome || 0) -
                                Number(summary.totalExpenses || 0)
                            )
                        )}</strong>
                    </div>

                </div>

            </article>
        `;
    }).join("");
}




// 16. SEGURIDAD DE TEXTO


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

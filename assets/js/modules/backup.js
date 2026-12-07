
import { openDatabase } from "../database/db.js";

const STORE_NAMES = [
    "products",
    "sales",
    "tables",
    "orders",
    "cashMovements",
    "inventory",
    "expenses",
    "settings"
];

export async function initializeBackup() {
    const screen = document.getElementById("backup");

    if (!screen) {
        console.warn(
            "No existe la pantalla backup. Las funciones de respaldo están disponibles."
        );
        return;
    }

    let container = screen.querySelector(".backup-module");

    if (!container) {
        container = document.createElement("section");
        container.className = "backup-module";
        screen.appendChild(container);
    }

    container.innerHTML = `
        <h2>Copias de seguridad</h2>

        <p>
            Descarga una copia de los datos guardados localmente
            o restaura una copia anterior.
        </p>

        <button type="button" id="backup-export">
            Descargar copia de seguridad
        </button>

        <hr>

        <label for="backup-file">
            Seleccionar archivo de respaldo
        </label>

        <input type="file" id="backup-file" accept=".json">

        <button type="button" id="backup-import">
            Restaurar copia
        </button>

        <p id="backup-message" aria-live="polite"></p>
    `;

    container.querySelector("#backup-export")
        .addEventListener("click", exportBackup);

    container.querySelector("#backup-import")
        .addEventListener("click", importBackup);
}



// EXPORTAR COPIA DE SEGURIDAD


export async function exportBackup() {
    try {
        const db = await openDatabase();
        const data = {};

        for (const storeName of STORE_NAMES) {
            if (!db.objectStoreNames.contains(storeName)) {
                continue;
            }

            data[storeName] = await getAllRecords(db, storeName);
        }

        const backup = {
            application: "Cafe POS",
            version: 1,
            createdAt: new Date().toISOString(),
            data
        };

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download =
            `cafe-pos-backup-${new Date().toISOString().slice(0, 10)}.json`;

        link.click();

        URL.revokeObjectURL(url);

        showMessage("Copia de seguridad descargada correctamente.");

    } catch (error) {
        console.error("Error creando respaldo:", error);
        showMessage("No fue posible crear la copia de seguridad.");
    }
}



// RESTAURAR COPIA DE SEGURIDAD


export async function importBackup() {
    const fileInput = document.getElementById("backup-file");
    const file = fileInput?.files?.[0];

    if (!file) {
        showMessage("Selecciona primero un archivo de respaldo.");
        return;
    }

    if (!confirm(
        "La restauración reemplazará los datos locales de los almacenes incluidos. ¿Deseas continuar?"
    )) {
        return;
    }

    try {
        const backup = JSON.parse(await file.text());

        if (
            backup.application !== "Cafe POS" ||
            !backup.data ||
            typeof backup.data !== "object"
        ) {
            throw new Error("El archivo no es una copia válida de Café POS.");
        }

        const db = await openDatabase();

        const stores = STORE_NAMES.filter(name =>
            db.objectStoreNames.contains(name) &&
            Array.isArray(backup.data[name])
        );

        if (!stores.length) {
            throw new Error("La copia no contiene almacenes compatibles.");
        }

        await restoreStores(db, stores, backup.data);

        showMessage("Copia restaurada correctamente. Recarga la aplicación.");

    } catch (error) {
        console.error("Error restaurando respaldo:", error);
        showMessage("No se pudo restaurar: " + error.message);
    }
}



// LEER UN ALMACÉN


function getAllRecords(db, storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readonly");
        const request = transaction.objectStore(storeName).getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}



// RESTAURAR VARIOS ALMACENES EN UNA TRANSACCIÓN


function restoreStores(db, stores, data) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(stores, "readwrite");

        stores.forEach(storeName => {
            const store = transaction.objectStore(storeName);

            store.clear();

            data[storeName].forEach(record => {
                store.put(record);
            });
        });

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(
            transaction.error || new Error("Restauración cancelada.")
        );
    });
}



// MENSAJES


function showMessage(message) {
    const element = document.getElementById("backup-message");

    if (element) {
        element.textContent = message;
    } else {
        alert(message);
    }
}

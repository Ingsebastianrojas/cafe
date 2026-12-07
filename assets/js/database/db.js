
const DB_NAME = "CafePOS_DB";
const DB_VERSION = 3;

const STORES = [
    "products",
    "sales",
    "tables",
    "orders",
    "cashMovements",
    "cashSessions",
    "inventory",
    "expenses",
    "settings"
];

let databaseInstance = null;


// 1. ABRIR BASE DE DATOS


export function openDatabase() {
    return new Promise((resolve, reject) => {
        if (databaseInstance) {
            resolve(databaseInstance);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            STORES.forEach(storeName => {
                if (!db.objectStoreNames.contains(storeName)) {
                    db.createObjectStore(storeName, {
                        keyPath: "id",
                        autoIncrement: true
                    });
                }
            });
        };

        request.onsuccess = () => {
            databaseInstance = request.result;

            databaseInstance.onversionchange = () => {
                databaseInstance.close();
                databaseInstance = null;
            };

            resolve(databaseInstance);
        };

        request.onerror = () => {
            reject(request.error);
        };

        request.onblocked = () => {
            console.warn(
                "La actualización está bloqueada. Cierra otras pestañas de Café POS."
            );
        };
    });
}


// 2. GUARDAR REGISTROS


export async function saveRecord(storeName, data) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        let result;

        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        const request = transaction
            .objectStore(storeName)
            .put(data);

        request.onsuccess = () => {
            result = request.result;
        };

        transaction.oncomplete = () => {
            resolve(result);
        };

        transaction.onerror = () => {
            reject(transaction.error || request.error);
        };

        transaction.onabort = () => {
            reject(transaction.error || new Error(
                "La operación de almacenamiento fue cancelada."
            ));
        };
    });
}


// 3. CONSULTAR TODOS LOS REGISTROS


export async function getAllRecords(storeName) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        let result = [];

        const transaction = db.transaction(
            storeName,
            "readonly"
        );

        const request = transaction
            .objectStore(storeName)
            .getAll();

        request.onsuccess = () => {
            result = request.result;
        };

        transaction.oncomplete = () => {
            resolve(result);
        };

        transaction.onerror = () => {
            reject(transaction.error || request.error);
        };

        transaction.onabort = () => {
            reject(transaction.error || new Error(
                "No fue posible consultar los registros."
            ));
        };
    });
}


// 4. CONSULTAR UN REGISTRO


export async function getRecord(storeName, id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        let result;

        const transaction = db.transaction(
            storeName,
            "readonly"
        );

        const request = transaction
            .objectStore(storeName)
            .get(id);

        request.onsuccess = () => {
            result = request.result;
        };

        transaction.oncomplete = () => {
            resolve(result);
        };

        transaction.onerror = () => {
            reject(transaction.error || request.error);
        };

        transaction.onabort = () => {
            reject(transaction.error || new Error(
                "No fue posible consultar el registro."
            ));
        };
    });
}


// 5. ELIMINAR REGISTROS


export async function deleteRecord(storeName, id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        const request = transaction
            .objectStore(storeName)
            .delete(id);

        transaction.oncomplete = () => {
            resolve(true);
        };

        transaction.onerror = () => {
            reject(transaction.error || request.error);
        };

        transaction.onabort = () => {
            reject(transaction.error || new Error(
                "No fue posible eliminar el registro."
            ));
        };
    });
}


// 6. CONTAR REGISTROS


export async function countRecords(storeName) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        let result = 0;

        const transaction = db.transaction(
            storeName,
            "readonly"
        );

        const request = transaction
            .objectStore(storeName)
            .count();

        request.onsuccess = () => {
            result = request.result;
        };

        transaction.oncomplete = () => {
            resolve(result);
        };

        transaction.onerror = () => {
            reject(transaction.error || request.error);
        };

        transaction.onabort = () => {
            reject(transaction.error || new Error(
                "No fue posible contar los registros."
            ));
        };
    });
}

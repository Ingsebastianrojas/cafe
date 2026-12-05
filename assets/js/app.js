
import { openDatabase } from "./database/db.js";
import { initializeProducts } from "./modules/products.js";
import { initializeSales } from "./modules/sales.js";
import { initializeTables } from "./modules/tables.js";


// 1. ELEMENTOS


const navigationButtons = document.querySelectorAll(".nav-item");
const quickButtons = document.querySelectorAll(".quick-actions button");
const screens = document.querySelectorAll(".screen");


// 2. NAVEGACIÓN


function navigateToScreen(target) {
    const selectedScreen = document.getElementById(target);

    if (!selectedScreen) {
        console.error("Pantalla inexistente:", target);
        return;
    }

    screens.forEach(screen => {
        screen.classList.remove("active");
    });

    selectedScreen.classList.add("active");

    navigationButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.screen === target
        );
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// 3. EVENTOS DE NAVEGACIÓN


navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
        navigateToScreen(button.dataset.screen);
    });
});

quickButtons.forEach(button => {
    button.addEventListener("click", () => {
        navigateToScreen(button.dataset.screen);
    });
});


// 4. NAVEGACIÓN INICIAL


navigateToScreen("dashboard");

console.log("Navegación de Café POS conectada.");


// 5. INICIALIZAR SISTEMA


async function initializeApp() {
    try {
        await openDatabase();
        console.log("Base de datos conectada.");

        await initializeSales();
        console.log("Módulo de ventas conectado.");

        await initializeProducts();
        console.log("Módulo de productos conectado.");

        await initializeTables();
        console.log("Módulo de mesas conectado.");

        console.log("Café POS iniciado correctamente.");

    } catch (error) {
        console.error("Error al iniciar Café POS:", error);

        alert(
            "No se pudo iniciar correctamente Café POS. " +
            "Revisa la consola del navegador."
        );
    }
}

initializeApp();

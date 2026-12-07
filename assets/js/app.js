
import {
    supabase,
    verifySupabaseConfiguration
} from "./config/supabase.js";

import { openDatabase } from "./database/db.js";

// MÓDULOS EXISTENTES
import { initializeProducts } from "./modules/products.js";
import { initializeSales } from "./modules/sales.js";
import { initializeTables } from "./modules/tables.js";
import { initializeReports } from "./modules/reports.js";

// NUEVOS MÓDULOS
import { initializeDashboard } from "./modules/dashboard.js";
import { initializeOrders } from "./modules/orders.js";
import { initializeCash } from "./modules/cash.js";
import { initializeExpenses } from "./modules/expenses.js";
import { initializeInventory } from "./modules/inventory.js";
import { initializeBackup } from "./modules/backup.js";



// 1. ELEMENTOS DEL DOM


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



// 5. INICIALIZAR SUPABASE


function initializeSupabase() {

    try {

        const configured = verifySupabaseConfiguration();

        if (!configured) {

            console.warn(
                "Supabase no está configurado. Se utilizará IndexedDB."
            );

            return false;
        }

        if (!supabase) {

            console.error(
                "El cliente Supabase no está disponible."
            );

            return false;
        }

        console.log(
            "Cliente Supabase inicializado correctamente."
        );

        return true;

    } catch (error) {

        console.error(
            "Error al inicializar Supabase:",
            error
        );

        return false;
    }
}



// 6. INICIALIZAR APLICACIÓN


async function initializeApp() {

    try {

        console.log("======================================");
        console.log("          INICIANDO CAFÉ POS");
        console.log("======================================");


        
        // 6.1 BASE DE DATOS LOCAL
        

        await openDatabase();

        console.log(
            "IndexedDB conectada correctamente."
        );


        
        // 6.2 SUPABASE
        

        const supabaseReady = initializeSupabase();

        if (supabaseReady) {

            console.log(
                "Cliente Supabase disponible."
            );

        } else {

            console.warn(
                "La aplicación continuará con almacenamiento local."
            );
        }


        
        // 6.3 MÓDULO DE VENTAS
        

        await initializeSales();

        console.log("Módulo de ventas conectado.");


        
        // 6.4 MÓDULO DE PRODUCTOS
        

        await initializeProducts();

        console.log("Módulo de productos conectado.");


        
        // 6.5 MÓDULO DE MESAS
        

        await initializeTables();

        console.log("Módulo de mesas conectado.");


        
        // 6.6 MÓDULO DE REPORTES
        

        await initializeReports();

        console.log("Módulo de reportes conectado.");


        
        // 6.7 DASHBOARD
        

        await initializeDashboard();

        console.log("Módulo dashboard conectado.");


        
        // 6.8 PEDIDOS
        

        await initializeOrders();

        console.log("Módulo de pedidos conectado.");


        
        // 6.9 CAJA
        

        await initializeCash();

        console.log("Módulo de caja conectado.");


        
        // 6.10 GASTOS
        

        await initializeExpenses();

        console.log("Módulo de gastos conectado.");


        
        // 6.11 INVENTARIO
        

        await initializeInventory();

        console.log("Módulo de inventario conectado.");


        
        // 6.12 COPIAS DE SEGURIDAD
        

        await initializeBackup();

        console.log("Módulo de copias de seguridad conectado.");


        
        // 6.13 FINALIZACIÓN
        

        console.log("======================================");
        console.log("       CAFÉ POS INICIADO CORRECTAMENTE");
        console.log("======================================");

    } catch (error) {

        console.error(
            "Error al iniciar Café POS:",
            error
        );

        alert(
            "No se pudo iniciar correctamente Café POS. " +
            "Revisa la consola del navegador."
        );
    }
}






initializeApp();

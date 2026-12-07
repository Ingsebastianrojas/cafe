
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";


// 1. CONFIGURACIÓN DE SUPABASE


const SUPABASE_URL =
    "https://xywoatzzlstjzqvoaagf.supabase.co";

// Utiliza exclusivamente la Publishable Key.
const SUPABASE_PUBLISHABLE_KEY =
    "PEGA_AQUI_TU_SB_PUBLISHABLE_KEY";


// 2. VALIDAR CONFIGURACIÓN


export function verifySupabaseConfiguration() {
    const validURL =
        /^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/i.test(
            SUPABASE_URL
        );

    const validKey =
        SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_");

    if (!validURL) {
        console.error("La URL de Supabase no es válida.");
        return false;
    }

    if (!validKey) {
        console.error("La Publishable Key no es válida.");
        return false;
    }

    return true;
}


// 3. CREAR CLIENTE SUPABASE


export const supabase = verifySupabaseConfiguration()
    ? createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    )
    : null;

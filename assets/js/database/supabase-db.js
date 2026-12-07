
import { supabase } from "../config/supabase.js";


// CAFÉ POS - SUPABASE DATABASE


// Consultar registros
export async function getSupabaseRecords(tableName) {
    const { data, error } = await supabase
        .from(tableName)
        .select("*");

    if (error) {
        console.error(
            `Error consultando ${tableName}:`,
            error.message
        );

        throw error;
    }

    return data;
}

// Consultar un registro por ID
export async function getSupabaseRecord(tableName, id) {
    const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (error) {
        console.error(
            `Error consultando registro en ${tableName}:`,
            error.message
        );

        throw error;
    }

    return data;
}

// Insertar un registro
export async function insertSupabaseRecord(tableName, record) {
    const { data, error } = await supabase
        .from(tableName)
        .insert(record)
        .select()
        .single();

    if (error) {
        console.error(
            `Error insertando en ${tableName}:`,
            error.message
        );

        throw error;
    }

    return data;
}

// Actualizar un registro
export async function updateSupabaseRecord(tableName, id, changes) {
    const { data, error } = await supabase
        .from(tableName)
        .update(changes)
        .eq("id", id)
        .select()
        .single();

    if (error) {
        console.error(
            `Error actualizando ${tableName}:`,
            error.message
        );

        throw error;
    }

    return data;
}

// Eliminar un registro
export async function deleteSupabaseRecord(tableName, id) {
    const { error } = await supabase
        .from(tableName)
        .delete()
        .eq("id", id);

    if (error) {
        console.error(
            `Error eliminando de ${tableName}:`,
            error.message
        );

        throw error;
    }

    return true;
}

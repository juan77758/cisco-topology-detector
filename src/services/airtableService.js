const axios = require("axios");
const fs = require("fs");
const path = require("path");

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY;
const AIRTABLE_TABLE_NAME =
    process.env.AIRTABLE_TABLE_NAME || "Topologías_Analizadas";

// Extraer solo el Base ID (appXXXXX) de cualquier formato que venga
function parseBaseId(raw) {
    if (!raw) return null;
    // Si viene como URL completa o con slashes, extraer solo la parte app...
    const match = raw.match(/(app[A-Za-z0-9]+)/);
    return match ? match[1] : raw.split("/")[0];
}

const AIRTABLE_BASE_ID = parseBaseId(process.env.AIRTABLE_BASE_ID);
const AIRTABLE_URL = AIRTABLE_BASE_ID
    ? `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE_NAME)}`
    : null;

// Validar configuración
if (!AIRTABLE_API_KEY || !AIRTABLE_BASE_ID) {
    console.warn("⚠️  Airtable no está configurado correctamente.");
    console.warn("   AIRTABLE_BASE_ID debe empezar con 'app...' (ej: appABC123xyz)");
    console.warn("   No pegues la URL completa, solo el Base ID.");
}

/**
 * Mapea los campos del payload interno a los campos exactos de Airtable.
 * Los nombres de campo deben coincidir EXACTAMENTE con la estructura de Airtable.
 */
function mapFieldsToAirtable(data) {
    const fields = {
        Nombre: data.nombre || "Sin nombre",
        "Tipo Topología": data.tipoTopologia || "No detectada",
        "Nº Dispositivos": parseInt(data.numeroDispositivos) || 0,
        Conexiones: data.conexiones || "No detectadas",
        VLANs: data.vlans || "No detectadas",
        "IPs visibles": data.ipsVisibles || "No detectadas",
        Descripción: data.descripcion || "Sin descripción",
        "Número": parseInt(data.confianza) || 0,
        "Fecha análisis": new Date().toISOString().split("T")[0],
    };

    // Dispositivos como array de strings (Multiple select en Airtable)
    if (Array.isArray(data.dispositivos) && data.dispositivos.length > 0) {
        fields["Dispositivos"] = data.dispositivos;
    }

    return fields;
}

/**
 * Guarda un registro en Airtable.
 * Opcionalmente adjunta una imagen (requiere URL pública o se omite).
 */
async function saveRecord(data, fileUrl) {
    const fields = mapFieldsToAirtable(data);

    // Airtable no puede acceder a localhost, solo adjuntar si es URL pública
    if (fileUrl && !fileUrl.includes("localhost") && !fileUrl.includes("127.0.0.1")) {
        fields["Imagen"] = [
            {
                url: fileUrl,
            },
        ];
    }

    if (!AIRTABLE_URL) {
        throw new Error(
            "Airtable no está configurado. Verifica AIRTABLE_BASE_ID en .env (debe empezar con 'app...')"
        );
    }

    const response = await axios.post(
        AIRTABLE_URL,
        { fields },
        {
            headers: {
                Authorization: `Bearer ${AIRTABLE_API_KEY}`,
                "Content-Type": "application/json",
            },
        }
    );

    return {
        recordId: response.data.id,
        fields: response.data.fields,
    };
}

module.exports = {
    saveRecord,
};
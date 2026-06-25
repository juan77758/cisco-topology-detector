const OpenAI = require("openai");

let openai = null;

function getClient() {
    if (!openai) {
        if (!process.env.OPENAI_API_KEY) {
            throw new Error(
                "OPENAI_API_KEY no está configurada. Agrega tu clave API de OpenAI en el archivo .env"
            );
        }
        openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY,
        });
    }
    return openai;
}

const SYSTEM_PROMPT = `Eres un experto en redes Cisco con conocimiento profundo de Cisco Packet Tracer.

Tu tarea es analizar imágenes de topologías de red creadas en Packet Tracer e identificar:

1. TIPO DE TOPOLOGÍA (elige UNA):
   - Estrella: Todos los dispositivos conectados a un punto central
   - Malla: Múltiples conexiones entre dispositivos
   - Árbol: Estructura jerárquica con niveles
   - Bus: Todos conectados a un cable troncal único
   - Anillo: Dispositivos conectados en círculo
   - Híbrida: Combinación de dos o más topologías

2. DISPOSITIVOS DETECTADOS (iconos de Cisco):
   - Router, Switch, PC, Servidor, Firewall, Access Point, Impresora, Teléfono IP

3. CONEXIONES:
   - Cable recto, cruzado, fibra óptica, serial, console

4. VLANs (si es topología lógica)

5. DIRECCIONES IP visibles

FORMATO DE RESPUESTA (JSON estricto):
{
  "tipo_topologia": "...",
  "dispositivos_detectados": [...],
  "numero_dispositivos": 0,
  "conexiones_detectadas": "...",
  "vlans_detectadas": "...",
  "direcciones_ip_visibles": "...",
  "descripcion_general": "...",
  "nivel_confianza": 85
}

IMPORTANTE: Responde ÚNICAMENTE con el JSON, sin texto adicional antes ni después.`;

/**
 * Analiza una imagen (base64) usando GPT-4 Vision.
 * Retorna el objeto JSON con el análisis de la topología.
 */
async function analyzeImage(base64Image) {
    const client = getClient();
    const response = await client.chat.completions.create({
        model: "gpt-4o",
        messages: [
            {
                role: "system",
                content: SYSTEM_PROMPT,
            },
            {
                role: "user",
                content: [
                    {
                        type: "text",
                        text: "Analiza esta imagen de una topología de red creada en Cisco Packet Tracer. Identifica el tipo de topología, los dispositivos, las conexiones, VLANs e IPs visibles.",
                    },
                    {
                        type: "image_url",
                        image_url: {
                            url: base64Image,
                            detail: "high",
                        },
                    },
                ],
            },
        ],
        max_tokens: 1500,
        temperature: 0.3,
    });

    const content = response.choices[0].message.content.trim();

    // Limpiar posibles marcadores de código markdown
    let jsonStr = content;
    if (jsonStr.startsWith("```json")) {
        jsonStr = jsonStr.slice(7);
    } else if (jsonStr.startsWith("```")) {
        jsonStr = jsonStr.slice(3);
    }
    if (jsonStr.endsWith("```")) {
        jsonStr = jsonStr.slice(0, -3);
    }
    jsonStr = jsonStr.trim();

    try {
        const result = JSON.parse(jsonStr);

        // Validar campos requeridos
        return {
            tipo_topologia: result.tipo_topologia || "No detectada",
            dispositivos_detectados: Array.isArray(result.dispositivos_detectados)
                ? result.dispositivos_detectados
                : [],
            numero_dispositivos: result.numero_dispositivos || 0,
            conexiones_detectadas: result.conexiones_detectadas || "No detectadas",
            vlans_detectadas: result.vlans_detectadas || "No detectadas",
            direcciones_ip_visibles: result.direcciones_ip_visibles || "No detectadas",
            descripcion_general: result.descripcion_general || "Sin descripción",
            nivel_confianza: result.nivel_confianza || 0,
        };
    } catch (parseErr) {
        console.error("Error al parsear respuesta de OpenAI:", parseErr);
        console.error("Respuesta cruda:", content);
        throw new Error("Error al analizar la imagen. La respuesta de la IA no pudo ser procesada.");
    }
}

module.exports = {
    analyzeImage,
};
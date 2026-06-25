require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const os = require("os");

const app = express();
const PORT = process.env.PORT || 3000;

// ===== Validación de variables de entorno =====
const requiredEnvVars = ["OPENAI_API_KEY", "AIRTABLE_API_KEY", "AIRTABLE_BASE_ID"];
const missingEnvVars = requiredEnvVars.filter((v) => !process.env[v]);

if (missingEnvVars.length > 0) {
    console.warn(
        `⚠️  Variables de entorno faltantes: ${missingEnvVars.join(", ")}`
    );
    console.warn("   La aplicación iniciará pero algunas funciones no estarán disponibles.");
    console.warn("   Copia .env.example como .env y completa las credenciales.\n");
}

// Crear directorio de uploads si no existe
const uploadsDir = process.env.VERCEL
    ? path.join(os.tmpdir(), "uploads")
    : path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// ===== Middleware =====
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, "..", "public")));

// Servir archivos subidos
app.use("/uploads", express.static(uploadsDir));

// ===== Rutas API =====
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        timestamp: new Date().toISOString(),
        openai_configured: !!process.env.OPENAI_API_KEY,
        airtable_configured: !!(
            process.env.AIRTABLE_API_KEY && process.env.AIRTABLE_BASE_ID
        ),
    });
});

// Lazy-load de rutas que dependen de servicios externos
const analyzeRouter = require("./routes/analyze");
const saveRouter = require("./routes/save");

app.use("/api/analyze", analyzeRouter);
app.use("/api/save", saveRouter);

// Ruta raíz → frontend
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

// ===== Manejo de errores =====

// Rutas no encontradas
app.use((req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
});

// Errores globales
app.use((err, req, res, next) => {
    console.error("Error no controlado:", err);
    res.status(500).json({ error: "Error interno del servidor" });
});

// ===== Iniciar servidor (solo si no es Vercel) =====
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
        console.log(`   Entorno: ${process.env.NODE_ENV || "development"}`);
        console.log(`   OpenAI: ${process.env.OPENAI_API_KEY ? "✅ Configurado" : "❌ No configurado"}`);
        console.log(`   Airtable: ${process.env.AIRTABLE_API_KEY ? "✅ Configurado" : "❌ No configurado"}`);
        console.log(`\n   Abre http://localhost:${PORT} en tu navegador\n`);
    });
}

module.exports = app;

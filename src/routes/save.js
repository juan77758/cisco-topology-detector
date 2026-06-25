const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { saveRecord } = require("../services/airtableService");

const router = express.Router();

const os = require("os");

// Multer config para recibir imágenes en el guardado
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = process.env.VERCEL
            ? path.join(os.tmpdir(), "uploads")
            : path.join(__dirname, "..", "..", "uploads");
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, "save-" + uniqueSuffix + ext);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ["image/jpeg", "image/jpg", "image/png"];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Solo se aceptan imágenes JPG/PNG"));
        }
    },
});

router.post("/", upload.single("file"), async (req, res) => {
    console.log("📩 Petición recibida en /api/save");
    let uploadedFilePath = null;

    try {
        // Obtener datos del body (puede venir como JSON o FormData)
        let data;
        if (req.body.data) {
            try {
                data = JSON.parse(req.body.data);
            } catch (e) {
                data = req.body;
            }
        } else {
            data = req.body;
        }

        // Validar campos requeridos
        if (!data.nombre) {
            return res
                .status(400)
                .json({ error: "El campo 'nombre' es requerido" });
        }

        // Construir URL de imagen si se subió archivo
        let fileUrl = null;
        if (req.file) {
            uploadedFilePath = req.file.path;
            // Construir URL relativa (funciona con Express static)
            const protocol = req.protocol;
            const host = req.get("host");
            fileUrl = `${protocol}://${host}/uploads/${path.basename(req.file.path)}`;
        }

        // Guardar en Airtable
        const result = await saveRecord(data, fileUrl);

        res.json({
            success: true,
            recordId: result.recordId,
            message: "Registro guardado correctamente en Airtable",
        });
    } catch (err) {
        console.error("Error en /api/save:", err);

        if (err.response && err.response.data) {
            console.error("Airtable error:", err.response.data);
            const airtableError = err.response.data.error;
            let msg = airtableError?.message || err.message;

            if (err.response.status === 403) {
                msg = "Error de permisos en Airtable (403). Verifica: "
                    + "1) Tu API Key tiene permisos data.records:write, "
                    + "2) El token tiene acceso a esta Base, "
                    + "3) La tabla '"
                    + (process.env.AIRTABLE_TABLE_NAME || "Topologías_Analizadas")
                    + "' existe. Detalle: " + msg;
            } else if (err.response.status === 404) {
                msg = "Tabla no encontrada en Airtable (404). "
                    + "Verifica que el nombre '"
                    + (process.env.AIRTABLE_TABLE_NAME || "Topologías_Analizadas")
                    + "' coincida EXACTAMENTE (sensible a mayúsculas y acentos).";
            }

            return res.status(err.response.status).json({ error: msg });
        }

        res.status(500).json({
            error: "Error al guardar en base de datos: " + err.message,
        });
    } finally {
        // No eliminar el archivo si se guardó, porque podría ser necesario para la URL
        // En producción, usar un servicio de almacenamiento externo
    }
});

// Manejo de errores de multer
router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "El archivo excede 10MB" });
        }
        return res
            .status(400)
            .json({ error: "Error al subir el archivo: " + err.message });
    }
    if (err.message) {
        return res.status(400).json({ error: err.message });
    }
    next(err);
});

module.exports = router;
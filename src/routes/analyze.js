const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { convertPdfToImage, fileToBase64 } = require("../services/pdfConverter");
const { analyzeImage } = require("../services/openaiAnalyzer");

const router = express.Router();

const os = require("os");

// Configuración de multer para subida de archivos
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
        cb(null, "upload-" + uniqueSuffix + ext);
    },
});

const ALLOWED_MIMES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "application/pdf",
];

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        if (ALLOWED_MIMES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Solo se aceptan imágenes JPG/PNG o PDF"));
        }
    },
});

router.post("/", upload.single("file"), async (req, res) => {
    console.log("📩 Petición recibida en /api/analyze");
    let uploadedFilePath = null;

    try {
        if (!req.file) {
            return res.status(400).json({ error: "No se ha proporcionado ningún archivo" });
        }

        uploadedFilePath = req.file.path;
        let imagePath = uploadedFilePath;

        // Si es PDF, convertir a imagen
        if (req.file.mimetype === "application/pdf") {
            try {
                imagePath = await convertPdfToImage(uploadedFilePath);
            } catch (pdfErr) {
                return res.status(400).json({ error: "No se pudo procesar el PDF" });
            }
        }

        // Convertir imagen a base64
        let base64Image;
        try {
            base64Image = fileToBase64(imagePath);
        } catch (imgErr) {
            return res.status(400).json({ error: "No se pudo leer la imagen" });
        }

        // Analizar con OpenAI
        let analysisResult;
        try {
            analysisResult = await analyzeImage(base64Image);
        } catch (openaiErr) {
            console.error("Error de OpenAI:", openaiErr);
            return res.status(500).json({ error: "Error al analizar la imagen con GPT-4 Vision" });
        }

        console.log("✅ Análisis completado:", analysisResult.tipo_topologia);
        // Retornar resultado
        res.json(analysisResult);
    } catch (err) {
        console.error("Error en /api/analyze:", err);
        res.status(500).json({ error: "Error interno al procesar la solicitud" });
    } finally {
        // Limpiar archivos temporales
        if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
            fs.unlinkSync(uploadedFilePath);
        }
        // Si se convirtió PDF, limpiar también la imagen generada
        if (
            req.file &&
            req.file.mimetype === "application/pdf" &&
            req.file.path
        ) {
            const pdfBase = path.basename(req.file.path, path.extname(req.file.path));
            const convertedPath = path.join(
                path.dirname(req.file.path),
                pdfBase + ".png"
            );
            if (fs.existsSync(convertedPath)) {
                fs.unlinkSync(convertedPath);
            }
        }
    }
});

// Manejo de errores de multer
router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "El archivo excede 10MB" });
        }
        return res.status(400).json({ error: "Error al subir el archivo: " + err.message });
    }
    if (err.message) {
        return res.status(400).json({ error: err.message });
    }
    next(err);
});

module.exports = router;
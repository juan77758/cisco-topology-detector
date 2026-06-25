const { fromPath } = require("pdf2pic");
const path = require("path");
const fs = require("fs");

/**
 * Convierte la primera página de un PDF a imagen PNG.
 * Retorna la ruta del archivo PNG generado.
 */
async function convertPdfToImage(pdfPath) {
    const outputDir = path.join(__dirname, "..", "..", "uploads");

    const options = {
        density: 200,
        saveFilename: path.basename(pdfPath, path.extname(pdfPath)),
        savePath: outputDir,
        format: "png",
        width: 1200,
        height: 1600,
    };

    const converter = fromPath(pdfPath, options);

    try {
        const result = await converter(1); // Primera página
        if (result && result.path) {
            return result.path;
        }
        throw new Error("No se pudo convertir el PDF");
    } catch (err) {
        console.error("Error al convertir PDF:", err);
        throw new Error("No se pudo procesar el PDF. Asegúrate de que no esté corrupto.");
    }
}

/**
 * Lee un archivo y lo convierte a base64 con el prefijo data URI.
 */
function fileToBase64(filePath) {
    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();

    let mimeType = "image/png";
    if (ext === ".jpg" || ext === ".jpeg") {
        mimeType = "image/jpeg";
    }

    return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

module.exports = {
    convertPdfToImage,
    fileToBase64,
};
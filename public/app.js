// ===== DOM ELEMENTS =====
const uploadForm = document.getElementById("upload-form");
const fileInput = document.getElementById("file-input");
const fileDropZone = document.getElementById("file-drop-zone");
const previewContainer = document.getElementById("preview-container");
const previewImage = document.getElementById("preview-image");
const previewFilename = document.getElementById("preview-filename");
const removeFileBtn = document.getElementById("remove-file-btn");
const analyzeBtn = document.getElementById("analyze-btn");
const loadingIndicator = document.getElementById("loading-indicator");
const uploadSection = document.getElementById("upload-section");
const resultsSection = document.getElementById("results-section");
const resultImage = document.getElementById("result-image");
const confidenceFill = document.getElementById("confidence-fill");
const confidenceValue = document.getElementById("confidence-value");
const resultTopology = document.getElementById("result-topology");
const resultDeviceCount = document.getElementById("result-device-count");
const resultDevices = document.getElementById("result-devices");
const resultConnections = document.getElementById("result-connections");
const resultVlans = document.getElementById("result-vlans");
const resultIps = document.getElementById("result-ips");
const resultDescription = document.getElementById("result-description");
const saveBtn = document.getElementById("save-btn");
const editBtn = document.getElementById("edit-btn");
const newAnalysisBtn = document.getElementById("new-analysis-btn");
const saveMessage = document.getElementById("save-message");
const projectNameInput = document.getElementById("project-name");
const viewTypeSelect = document.getElementById("view-type");

// ===== STATE =====
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "application/pdf",
];

let selectedFile = null;
let analysisData = null;

// ===== FILE SELECTION =====

// Click en la drop zone abre el selector
fileDropZone.addEventListener("click", () => {
    fileInput.click();
});

// Drag & drop
fileDropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    fileDropZone.classList.add("drag-over");
});

fileDropZone.addEventListener("dragleave", () => {
    fileDropZone.classList.remove("drag-over");
});

fileDropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    fileDropZone.classList.remove("drag-over");
    if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
    }
});

// Selección via input
fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

// Quitar archivo
removeFileBtn.addEventListener("click", () => {
    clearFileSelection();
});

// ===== VALIDACIÓN Y PREVIEW =====
function handleFile(file) {
    // Validar tipo
    if (!ALLOWED_TYPES.includes(file.type)) {
        showError("Solo se aceptan imágenes JPG/PNG o PDF");
        return;
    }

    // Validar tamaño
    if (file.size > MAX_FILE_SIZE) {
        showError("El archivo excede 10MB. Por favor, usa un archivo más pequeño.");
        return;
    }

    selectedFile = file;
    previewFilename.textContent = `${file.name} (${formatSize(file.size)})`;

    // Mostrar preview
    if (file.type === "application/pdf") {
        // Para PDFs mostrar un ícono representativo
        previewImage.src = "";
        previewImage.alt = "PDF seleccionado";
        previewImage.style.display = "none";
    } else {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.src = e.target.result;
            previewImage.alt = "Vista previa";
            previewImage.style.display = "block";
        };
        reader.readAsDataURL(file);
    }

    previewContainer.classList.remove("hidden");
    analyzeBtn.disabled = false;
}

function clearFileSelection() {
    selectedFile = null;
    fileInput.value = "";
    previewContainer.classList.add("hidden");
    previewImage.src = "";
    previewImage.style.display = "block";
    analyzeBtn.disabled = true;
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// ===== ANÁLISIS =====
uploadForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!selectedFile) return;

    const projectName = projectNameInput.value.trim();
    if (!projectName) {
        showError("Por favor, ingresa un nombre para el proyecto");
        return;
    }

    // Mostrar loading
    uploadForm.style.display = "none";
    loadingIndicator.classList.remove("hidden");

    try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("viewType", viewTypeSelect.value);
        formData.append("projectName", projectName);

        const response = await fetch("/api/analyze", {
            method: "POST",
            body: formData,
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || "Error al analizar la imagen");
        }

        const data = await response.json();
        analysisData = data;

        // Guardar la imagen para uso posterior
        analysisData.projectName = projectName;
        analysisData.viewType = viewTypeSelect.value;

        displayResults(data);
    } catch (err) {
        showError(err.message || "Error de conexión, intenta nuevamente");
        uploadForm.style.display = "";
    } finally {
        loadingIndicator.classList.add("hidden");
    }
});

// ===== MOSTRAR RESULTADOS =====
function displayResults(data) {
    uploadSection.classList.add("hidden");
    resultsSection.classList.remove("hidden");

    // Mostrar imagen
    if (selectedFile && selectedFile.type !== "application/pdf") {
        const reader = new FileReader();
        reader.onload = (e) => {
            resultImage.src = e.target.result;
        };
        reader.readAsDataURL(selectedFile);
    } else {
        resultImage.src = "";
        resultImage.alt = "Análisis de PDF";
    }

    // Confianza
    const conf = data.nivel_confianza || 0;
    confidenceFill.style.width = conf + "%";
    confidenceValue.textContent = conf + "%";

    // Topología
    resultTopology.textContent = data.tipo_topologia || "No detectada";

    // Dispositivos
    const devices = data.dispositivos_detectados || [];
    resultDeviceCount.textContent = devices.length + " dispositivo(s)";
    resultDevices.innerHTML = "";
    devices.forEach((d) => {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = d;
        resultDevices.appendChild(tag);
    });

    // Campos de texto
    resultConnections.value = data.conexiones_detectadas || "No detectadas";
    resultVlans.value = data.vlans_detectadas || "No detectadas";
    resultIps.value = data.direcciones_ip_visibles || "No detectadas";
    resultDescription.value = data.descripcion_general || "Sin descripción";

    // Resetear mensaje
    saveMessage.classList.add("hidden");
}

// ===== HABILITAR EDICIÓN =====
editBtn.addEventListener("click", () => {
    // Hacer editables los campos de texto
    resultConnections.readOnly = false;
    resultVlans.readOnly = false;
    resultIps.readOnly = false;
    resultDescription.readOnly = false;

    resultConnections.focus();
    editBtn.textContent = "💾 Guardar ediciones";
    editBtn.onclick = saveEdits;
});

function saveEdits() {
    // Actualizar datos con las ediciones
    analysisData.conexiones_detectadas = resultConnections.value;
    analysisData.vlans_detectadas = resultVlans.value;
    analysisData.direcciones_ip_visibles = resultIps.value;
    analysisData.descripcion_general = resultDescription.value;

    // Bloquear campos
    resultConnections.readOnly = true;
    resultVlans.readOnly = true;
    resultIps.readOnly = true;
    resultDescription.readOnly = true;

    editBtn.textContent = "✏️ Corregir Datos";
    editBtn.onclick = saveEdits;
    editBtn.onclick = () => {
        editBtn.textContent = "💾 Guardar ediciones";
        editBtn.onclick = saveEdits;
        resultConnections.readOnly = false;
        resultVlans.readOnly = false;
        resultIps.readOnly = false;
        resultDescription.readOnly = false;
        resultConnections.focus();
    };
}

// ===== GUARDAR EN AIRTABLE =====
saveBtn.addEventListener("click", async () => {
    if (!analysisData) return;

    saveBtn.disabled = true;
    saveBtn.textContent = "⏳ Guardando...";
    saveMessage.classList.add("hidden");

    try {
        // Construir payload para Airtable
        const payload = {
            nombre: analysisData.projectName || "Sin nombre",
            tipoTopologia: analysisData.tipo_topologia || "",
            dispositivos: analysisData.dispositivos_detectados || [],
            numeroDispositivos: analysisData.numero_dispositivos || 0,
            conexiones: analysisData.conexiones_detectadas || "",
            vlans: analysisData.vlans_detectadas || "",
            ipsVisibles: analysisData.direcciones_ip_visibles || "",
            descripcion: analysisData.descripcion_general || "",
            confianza: analysisData.nivel_confianza || 0,
            tipoVista: analysisData.viewType || "Física",
        };

        // Enviar imagen si existe
        let response;
        if (selectedFile) {
            const formData = new FormData();
            formData.append("data", JSON.stringify(payload));
            formData.append("file", selectedFile);

            response = await fetch("/api/save", {
                method: "POST",
                body: formData,
            });
        } else {
            response = await fetch("/api/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
        }

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || "Error al guardar en base de datos");
        }

        const result = await response.json();
        saveMessage.className = "success";
        saveMessage.textContent =
            "✅ Registro guardado correctamente en Airtable. ID: " +
            (result.recordId || "N/A");
        saveMessage.classList.remove("hidden");
    } catch (err) {
        saveMessage.className = "error";
        saveMessage.textContent = "❌ " + (err.message || "Error al guardar");
        saveMessage.classList.remove("hidden");
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "✅ Confirmar y Guardar";
    }
});

// ===== NUEVO ANÁLISIS =====
newAnalysisBtn.addEventListener("click", () => {
    resetAll();
});

function resetAll() {
    selectedFile = null;
    analysisData = null;
    fileInput.value = "";
    projectNameInput.value = "";
    viewTypeSelect.value = "Física";

    previewContainer.classList.add("hidden");
    resultsSection.classList.add("hidden");
    uploadSection.classList.remove("hidden");
    uploadForm.style.display = "";

    analyzeBtn.disabled = true;
    saveBtn.disabled = false;
    saveBtn.textContent = "✅ Confirmar y Guardar";
    saveMessage.classList.add("hidden");

    editBtn.textContent = "✏️ Corregir Datos";
    resultConnections.readOnly = true;
    resultVlans.readOnly = true;
    resultIps.readOnly = true;
    resultDescription.readOnly = true;
}

// ===== VERIFICACIÓN DE CONECTIVIDAD =====
async function checkServerConnection() {
    try {
        const response = await fetch("/api/health");
        if (!response.ok) throw new Error("Server not healthy");
        const data = await response.json();
        console.log("✅ Servidor conectado:", data);
        return true;
    } catch (err) {
        console.error("❌ No se puede conectar al servidor:", err);
        showError(
            "⚠️ No se pudo conectar al servidor.\n\n" +
            "Asegúrate de que el servidor está corriendo con:\n\n" +
            "  cd cisco\n  npm start\n\n" +
            "Luego abre http://localhost:3000 en tu navegador.\n\n" +
            "NO abras el archivo HTML directamente (file://)."
        );
        return false;
    }
}

// Verificar conexión al cargar la página
window.addEventListener("DOMContentLoaded", async () => {
    const connected = await checkServerConnection();
    if (!connected) {
        analyzeBtn.disabled = true;
    }
});

// ===== UTILIDADES =====
function showError(message) {
    console.error("Error:", message);
    alert(message);
}

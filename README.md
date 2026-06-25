# 🌐 Network Topology Analyzer

Aplicación web que detecta topologías de red de **Cisco Packet Tracer** usando **GPT-4 Vision** y guarda los resultados en **Airtable**.

## 📋 Descripción

Esta herramienta permite a estudiantes y profesores de redes:
- Subir capturas de pantalla (JPG/PNG) o archivos PDF de topologías de Cisco Packet Tracer
- Analizar automáticamente el tipo de topología, dispositivos, conexiones, VLANs e IPs
- Revisar y corregir los resultados antes de guardarlos
- Almacenar el historial completo en una base de datos Airtable

## 🏗️ Arquitectura

```
Frontend (HTML/CSS/JS) → Backend (Node.js/Express) → OpenAI API (GPT-4 Vision)
                                     ↓
                              Airtable API
```

## 📁 Estructura del Proyecto

```
cisco/
├── .env.example          # Variables de entorno (plantilla)
├── .gitignore            # Archivos ignorados por Git
├── package.json          # Dependencias del proyecto
├── README.md             # Esta documentación
├── public/               # Archivos estáticos del frontend
│   ├── index.html        # Página principal
│   ├── styles.css        # Estilos CSS
│   └── app.js            # Lógica del cliente
├── src/                  # Código del backend
│   ├── server.js         # Servidor Express principal
│   ├── routes/
│   │   ├── analyze.js    # POST /api/analyze
│   │   └── save.js       # POST /api/save
│   └── services/
│       ├── openaiAnalyzer.js   # Análisis con GPT-4 Vision
│       ├── airtableService.js  # Conexión con Airtable
│       └── pdfConverter.js     # Conversión de PDF a imagen
└── uploads/              # Archivos temporales (auto-generado)
```

## 🚀 Instalación

### 1. Clonar o copiar el proyecto

```bash
cd cisco
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Copia el archivo `.env.example` como `.env` y completa tus credenciales:

```bash
copy .env.example .env
```

Edita el archivo `.env` con tus datos:

```env
# Puerto del servidor
PORT=3000

# Clave API de OpenAI (obtener en https://platform.openai.com/api-keys)
OPENAI_API_KEY=tu_clave_openai_aqui

# Configuración de Airtable (obtener en https://airtable.com/developers)
AIRTABLE_API_KEY=tu_clave_airtable_aqui
AIRTABLE_BASE_ID=tu_base_id_aqui
AIRTABLE_TABLE_NAME=Topologías_Analizadas
```

### 4. Iniciar el servidor

```bash
npm start
```

El servidor arrancará en `http://localhost:3000`

## 🔑 Credenciales Necesarias

### OpenAI API Key
1. Ve a [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Inicia sesión o crea una cuenta
3. Haz clic en "Create new secret key"
4. Copia la clave y pégala en tu archivo `.env`

### Airtable
1. Ve a [https://airtable.com/developers](https://airtable.com/developers)
2. Crea una cuenta o inicia sesión
3. Crea una base de datos nueva
4. Obtén el **API Key** (Personal Access Token) desde tu cuenta de Airtable
5. Obtén el **Base ID** desde la URL de tu base: `https://airtable.com/appXXXXXXXXXX/...`
6. La tabla debe llamarse `Topologías_Analizadas` (o ajusta el `.env`)

## 📊 Estructura de Airtable

La tabla `Topologías_Analizadas` debe tener estos campos:

| Campo | Tipo | Descripción |
|-------|------|-------------|
| Nombre | Texto | Nombre del proyecto |
| Tipo Topología | Texto | Estrella, Malla, Árbol, Bus, Anillo, Híbrida |
| Dispositivos | Select múltiple | Router, Switch, PC, Servidor, etc. |
| Nº Dispositivos | Número | Cantidad total de dispositivos |
| Conexiones | Texto | Tipo de cables detectados |
| VLANs | Texto | VLANs configuradas |
| IPs visibles | Texto | Direcciones IP detectadas |
| Descripción | Texto largo | Descripción general |
| Confianza (%) | Número | Nivel de confianza del análisis |
| Fecha análisis | Fecha | Fecha del análisis |
| Tipo de vista | Texto | Física o Lógica |
| Imagen | Adjunto | Captura de la topología |

## 🖥️ Uso

1. Abre `http://localhost:3000` en tu navegador
2. Escribe el nombre del proyecto
3. Selecciona el tipo de vista (Física o Lógica)
4. Sube una imagen o PDF de la topología de Packet Tracer
5. Haz clic en "🔍 Analizar Topología"
6. Espera el resultado del análisis (10-30 segundos)
7. Revisa los resultados, edita si es necesario con "✏️ Corregir Datos"
8. Guarda en Airtable con "✅ Confirmar y Guardar"
9. Puedes iniciar un nuevo análisis con "🔄 Nuevo Análisis"

## ⚠️ Notas Importantes

- **La API de OpenAI tiene costo**: Cada análisis usa GPT-4o (~$0.01-0.03 por imagen)
- **Los archivos se procesan temporalmente** en el servidor y se eliminan después
- **Las claves API** nunca se exponen al frontend
- **Formatos aceptados**: JPG, PNG (máx. 10MB) y PDF

## 🔧 Desarrollo

```bash
# Modo desarrollo con auto-reinicio
npm run dev
```

## 📝 Licencia

Proyecto educativo - Cisco Packet Tracer Topology Analyzer
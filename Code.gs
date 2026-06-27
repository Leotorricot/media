  /**
  * =============================================
  *  Álbum de Prompts — Google Apps Script Backend
  * =============================================
  *  
  *  Este archivo debe copiarse en el editor de Google Apps Script.
  *  Instrucciones:
  *    1. Abrí Google Sheets y creá una hoja nueva
  *    2. Menú: Extensiones → Apps Script
  *    3. Pegá este código en el editor
  *    4. Ejecutá setupSheet() una vez para crear los encabezados
  *    5. Deploy → Nueva implementación → Web App
  *       - Ejecutar como: Yo
  *       - Acceso: Cualquier persona
  *    6. Copiá la URL generada y pegala en app.js (variable API_URL)
  */

  // ==========================================
  //  CONFIGURACIÓN INICIAL
  // ==========================================

  /**
  * Crea los encabezados de la hoja con formato.
  * Ejecutar UNA SOLA VEZ desde el editor de Apps Script.
  */
  function setupSheet() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getActiveSheet();
    
    // Renombrar la hoja
    sheet.setName("Prompts");
    
    // Definir encabezados
    var headers = ["Categoría", "Nombre prompt", "Prompt", "Ejemplos", "Fecha"];
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    
    // Formato de encabezados
    headerRange
      .setFontWeight("bold")
      .setFontSize(11)
      .setBackground("#6c5ce7")
      .setFontColor("#ffffff")
      .setHorizontalAlignment("center");
    
    // Ajustar ancho de columnas
    sheet.setColumnWidth(1, 160);  // Categoría
    sheet.setColumnWidth(2, 200);  // Nombre prompt
    sheet.setColumnWidth(3, 500);  // Prompt
    sheet.setColumnWidth(4, 400);  // Ejemplos
    sheet.setColumnWidth(5, 160);  // Fecha
    
    // Congelar fila de encabezados
    sheet.setFrozenRows(1);
    
    // Agregar datos de ejemplo
    var sampleData = [
      ["Marketing", "Generador de copies", "Actúa como un copywriter experto. Genera 5 variaciones de copy para {producto} enfocadas en {beneficio_principal}. El tono debe ser {tono}.", "Producto: Zapatillas deportivas\nBeneficio: Comodidad\nTono: Juvenil y energético"],
      ["Desarrollo", "Code Reviewer", "Analiza el siguiente código y proporciona: 1) Errores potenciales, 2) Mejoras de rendimiento, 3) Mejores prácticas no aplicadas, 4) Sugerencias de refactorización.", "Lenguaje: JavaScript\nCódigo: function getData() { ... }"],
      ["Escritura", "Resumidor de textos", "Resume el siguiente texto en {cantidad} puntos clave. Mantén la esencia del mensaje original y usa un lenguaje claro y conciso.", "Cantidad: 5 puntos\nTexto: [artículo largo]"],
      ["Productividad", "Planificador semanal", "Crea un plan semanal detallado para lograr {objetivo} en {plazo}. Incluye tareas diarias específicas, métricas de progreso y puntos de control.", "Objetivo: Lanzar MVP\nPlazo: 2 semanas"]
    ];
    
    if (sheet.getLastRow() <= 1) {
      sheet.getRange(2, 1, sampleData.length, sampleData[0].length).setValues(sampleData);
    }
    
    SpreadsheetApp.flush();
    Logger.log("✅ Hoja configurada correctamente con " + sampleData.length + " prompts de ejemplo.");
  }


  // ==========================================
  //  MANEJO DE REQUESTS HTTP
  // ==========================================

  /**
  * Maneja peticiones GET (lectura de datos)
  */
  function doGet(e) {
    var action = e.parameter.action || "getAll";
    var result;
    
    try {
      switch (action) {
        case "getAll":
          result = getAllPrompts();
          break;
        case "getCategories":
          result = getCategories();
          break;
        default:
          result = { success: false, error: "Acción no reconocida: " + action };
      }
    } catch (error) {
      result = { success: false, error: error.toString() };
    }
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  /**
  * Maneja peticiones POST (escritura de datos)
  */
  function doPost(e) {
    var result;
    
    try {
      var data = JSON.parse(e.postData.contents);
      var action = data.action;
      
      switch (action) {
        case "add":
          result = addPrompt(data);
          break;
        case "update":
          result = updatePrompt(data);
          break;
        case "delete":
          result = deletePrompt(data);
          break;
        default:
          result = { success: false, error: "Acción no reconocida: " + action };
      }
    } catch (error) {
      result = { success: false, error: error.toString() };
    }
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }


  // ==========================================
  //  OPERACIONES CRUD
  // ==========================================

  /**
  * Obtiene todos los prompts de la hoja.
  * Retorna un array de objetos con id (número de fila), categoría, nombre, prompt, ejemplos.
  */
  function getAllPrompts() {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Prompts");
    
    if (!sheet) {
      return { success: false, error: "No se encontró la hoja 'Prompts'. Ejecutá setupSheet() primero." };
    }
    
    var lastRow = sheet.getLastRow();
    
    if (lastRow <= 1) {
      return { success: true, data: [] };
    }
    
    var data = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    var prompts = [];
    
    for (var i = 0; i < data.length; i++) {
      // Saltar filas completamente vacías
      if (data[i][0] === "" && data[i][1] === "" && data[i][2] === "" && data[i][3] === "") {
        continue;
      }
      
      // Formatear la fecha si existe
      var fechaVal = data[i][4];
      var fechaStr = "";
      if (fechaVal instanceof Date && !isNaN(fechaVal.getTime())) {
        fechaStr = Utilities.formatDate(fechaVal, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
      } else if (fechaVal) {
        fechaStr = fechaVal.toString();
      }
      
      prompts.push({
        id: i + 2, // Número de fila real en la hoja (fila 1 = headers)
        categoria: data[i][0],
        nombre: data[i][1],
        prompt: data[i][2],
        ejemplos: data[i][3],
        fecha: fechaStr
      });
    }
    
    return { success: true, data: prompts };
  }

  /**
  * Obtiene las categorías únicas.
  */
  function getCategories() {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Prompts");
    
    if (!sheet) {
      return { success: false, error: "No se encontró la hoja 'Prompts'." };
    }
    
    var lastRow = sheet.getLastRow();
    
    if (lastRow <= 1) {
      return { success: true, data: [] };
    }
    
    var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var categories = {};
    
    for (var i = 0; i < data.length; i++) {
      var cat = data[i][0].toString().trim();
      if (cat !== "") {
        categories[cat] = true;
      }
    }
    
    return { success: true, data: Object.keys(categories).sort() };
  }

  /**
  * Agrega un nuevo prompt.
  * @param {Object} data - { categoria, nombre, prompt, ejemplos }
  */
  function addPrompt(data) {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Prompts");
    
    if (!sheet) {
      return { success: false, error: "No se encontró la hoja 'Prompts'." };
    }
    
    var now = new Date();
    var fechaStr = Utilities.formatDate(now, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
    
    var newRow = [
      data.categoria || "",
      data.nombre || "",
      data.prompt || "",
      data.ejemplos || "",
      now
    ];
    
    sheet.appendRow(newRow);
    var newId = sheet.getLastRow();
    
    // Formatear celda de fecha
    sheet.getRange(newId, 5).setNumberFormat("dd/mm/yyyy hh:mm");
    
    return { 
      success: true, 
      message: "Prompt agregado correctamente.",
      data: {
        id: newId,
        categoria: newRow[0],
        nombre: newRow[1],
        prompt: newRow[2],
        ejemplos: newRow[3],
        fecha: fechaStr
      }
    };
  }

  /**
  * Actualiza un prompt existente.
  * @param {Object} data - { id, categoria, nombre, prompt, ejemplos }
  */
  function updatePrompt(data) {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Prompts");
    
    if (!sheet) {
      return { success: false, error: "No se encontró la hoja 'Prompts'." };
    }
    
    var rowIndex = parseInt(data.id);
    
    if (isNaN(rowIndex) || rowIndex < 2 || rowIndex > sheet.getLastRow()) {
      return { success: false, error: "ID de fila inválido: " + data.id };
    }
    
    // Conservar la fecha original de creación (columna 5)
    var originalFecha = sheet.getRange(rowIndex, 5).getValue();
    var fechaStr = "";
    if (originalFecha instanceof Date && !isNaN(originalFecha.getTime())) {
      fechaStr = Utilities.formatDate(originalFecha, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
    } else if (originalFecha) {
      fechaStr = originalFecha.toString();
    }
    
    var updatedRow = [
      data.categoria || "",
      data.nombre || "",
      data.prompt || "",
      data.ejemplos || ""
    ];
    
    // Solo actualizar columnas 1-4, preservando la fecha original en columna 5
    sheet.getRange(rowIndex, 1, 1, 4).setValues([updatedRow]);
    
    return { 
      success: true, 
      message: "Prompt actualizado correctamente.",
      data: {
        id: rowIndex,
        categoria: updatedRow[0],
        nombre: updatedRow[1],
        prompt: updatedRow[2],
        ejemplos: updatedRow[3],
        fecha: fechaStr
      }
    };
  }

  /**
  * Elimina un prompt.
  * @param {Object} data - { id }
  */
  function deletePrompt(data) {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Prompts");
    
    if (!sheet) {
      return { success: false, error: "No se encontró la hoja 'Prompts'." };
    }
    
    var rowIndex = parseInt(data.id);
    
    if (isNaN(rowIndex) || rowIndex < 2 || rowIndex > sheet.getLastRow()) {
      return { success: false, error: "ID de fila inválido: " + data.id };
    }
    
    sheet.deleteRow(rowIndex);
    
    return { 
      success: true, 
      message: "Prompt eliminado correctamente." 
    };
  }

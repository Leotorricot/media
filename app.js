/**
 * =============================================
 *  Álbum de Prompts — SPA Logic
 * =============================================
 */

(function () {
    'use strict';

    // ==========================================
    //  CONFIGURATION
    // ==========================================

    /**
     * ⚠️ IMPORTANTE: Reemplazá esta URL con la URL de tu Web App de Google Apps Script.
     * 
     * Para obtener la URL:
     * 1. Abrí tu Google Sheet
     * 2. Extensiones → Apps Script
     * 3. Pegá el código de Code.gs
     * 4. Deploy → Nueva implementación → Web App
     * 5. Ejecutar como: Yo  |  Acceso: Cualquier persona
     * 6. Copiá la URL y pegala aquí abajo
     */
    const API_URL = 'https://script.google.com/macros/s/AKfycbzDGw20OaB0ijo1jtSPFyWJ9A28-5khszTMbDnVDf1I7iwY2aKExS3YiGNNfP0lYnnj/exec';

    // ==========================================
    //  STATE
    // ==========================================

    const state = {
        prompts: [],
        filteredPrompts: [],
        categories: [],
        currentFilter: '',
        searchQuery: '',
        editingId: null,
        isLoading: true,
        deleteCallback: null,
    };

    // ==========================================
    //  DOM REFERENCES
    // ==========================================

    const DOM = {
        // Header
        btnNewPrompt: document.getElementById('btn-new-prompt'),
        btnThemeToggle: document.getElementById('btn-theme-toggle'),

        // Toolbar
        searchInput: document.getElementById('search-input'),
        searchClear: document.getElementById('search-clear'),
        filterCategory: document.getElementById('filter-category'),
        countNumber: document.getElementById('count-number'),

        // Content areas
        loadingSkeleton: document.getElementById('loading-skeleton'),
        emptyState: document.getElementById('empty-state'),
        tableContainer: document.getElementById('table-container'),
        promptsTbody: document.getElementById('prompts-tbody'),
        btnEmptyNew: document.getElementById('btn-empty-new'),

        // Modal (form)
        modalOverlay: document.getElementById('modal-overlay'),
        modal: document.getElementById('modal'),
        modalTitle: document.getElementById('modal-title'),
        modalClose: document.getElementById('modal-close'),
        modalCancel: document.getElementById('modal-cancel'),
        modalSubmit: document.getElementById('modal-submit'),
        modalSubmitText: document.getElementById('modal-submit-text'),
        modalSpinner: document.getElementById('modal-spinner'),
        promptForm: document.getElementById('prompt-form'),
        formId: document.getElementById('form-id'),
        formCategoria: document.getElementById('form-categoria'),
        formNombre: document.getElementById('form-nombre'),
        formPrompt: document.getElementById('form-prompt'),
        formEjemplos: document.getElementById('form-ejemplos'),
        categoriesList: document.getElementById('categories-list'),

        // Confirm dialog
        confirmOverlay: document.getElementById('confirm-overlay'),
        confirmTitle: document.getElementById('confirm-title'),
        confirmMessage: document.getElementById('confirm-message'),
        confirmCancel: document.getElementById('confirm-cancel'),
        confirmAccept: document.getElementById('confirm-accept'),

        // View modal
        viewOverlay: document.getElementById('view-overlay'),
        viewClose: document.getElementById('view-close'),
        viewCategory: document.getElementById('view-category'),
        viewTitle: document.getElementById('view-title'),
        viewPrompt: document.getElementById('view-prompt'),
        viewExamples: document.getElementById('view-examples'),
        viewExamplesSection: document.getElementById('view-examples-section'),
        viewCopyPrompt: document.getElementById('view-copy-prompt'),

        // Toast
        toastContainer: document.getElementById('toast-container'),
    };

    // ==========================================
    //  THEME
    // ==========================================

    const Theme = {
        KEY: 'album-prompts-theme',

        init() {
            const saved = localStorage.getItem(this.KEY);
            if (saved === 'dark') {
                document.documentElement.setAttribute('data-theme', 'dark');
            } else {
                document.documentElement.removeAttribute('data-theme');
            }
        },

        toggle() {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem(this.KEY, 'light');
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem(this.KEY, 'dark');
            }
        }
    };

    // ==========================================
    //  API
    // ==========================================

    const API = {
        /**
         * Verifica si la API está configurada.
         */
        isConfigured() {
            return API_URL && API_URL !== 'TU_URL_DE_WEB_APP_AQUI';
        },

        /**
         * GET request al backend.
         */
        async get(action) {
            if (!this.isConfigured()) {
                return this._mockGet(action);
            }

            const url = `${API_URL}?action=${action}&t=${Date.now()}`;
            const response = await fetch(url);
            return response.json();
        },

        /**
         * POST request al backend.
         */
        async post(data) {
            if (!this.isConfigured()) {
                return this._mockPost(data);
            }

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain' },
                body: JSON.stringify(data),
                redirect: 'follow'
            });
            return response.json();
        },

        // ------------------------------------------
        //  Mock API (para desarrollo local sin backend)
        // ------------------------------------------

        _mockData: null,
        _mockNextId: 10,

        _getMockData() {
            if (!this._mockData) {
                const saved = localStorage.getItem('album-prompts-mock-data');
                if (saved) {
                    this._mockData = JSON.parse(saved);
                    this._mockNextId = Math.max(...this._mockData.map(p => p.id), 0) + 1;
                } else {
                    this._mockData = [
                        { id: 2, categoria: 'Marketing', nombre: 'Generador de copies', prompt: 'Actúa como un copywriter experto. Genera 5 variaciones de copy para {producto} enfocadas en {beneficio_principal}. El tono debe ser {tono}.', ejemplos: 'Producto: Zapatillas deportivas\nBeneficio: Comodidad\nTono: Juvenil y energético', fecha: '15/03/2026 10:00' },
                        { id: 3, categoria: 'Desarrollo', nombre: 'Code Reviewer', prompt: 'Analiza el siguiente código y proporciona: 1) Errores potenciales, 2) Mejoras de rendimiento, 3) Mejores prácticas no aplicadas, 4) Sugerencias de refactorización.', ejemplos: 'Lenguaje: JavaScript\nCódigo: function getData() { ... }', fecha: '20/04/2026 14:30' },
                        { id: 4, categoria: 'Escritura', nombre: 'Resumidor de textos', prompt: 'Resume el siguiente texto en {cantidad} puntos clave. Mantén la esencia del mensaje original y usa un lenguaje claro y conciso.', ejemplos: 'Cantidad: 5 puntos\nTexto: [artículo largo]', fecha: '02/05/2026 09:15' },
                        { id: 5, categoria: 'Productividad', nombre: 'Planificador semanal', prompt: 'Crea un plan semanal detallado para lograr {objetivo} en {plazo}. Incluye tareas diarias específicas, métricas de progreso y puntos de control.', ejemplos: 'Objetivo: Lanzar MVP\nPlazo: 2 semanas', fecha: '10/06/2026 16:45' },
                    ];
                    this._mockNextId = 6;
                }
            }
            return this._mockData;
        },

        _saveMockData() {
            localStorage.setItem('album-prompts-mock-data', JSON.stringify(this._mockData));
        },

        async _mockGet(action) {
            await new Promise(r => setTimeout(r, 400)); // simulate latency

            if (action === 'getAll') {
                return { success: true, data: [...this._getMockData()] };
            }
            if (action === 'getCategories') {
                const cats = [...new Set(this._getMockData().map(p => p.categoria))].sort();
                return { success: true, data: cats };
            }
            return { success: false, error: 'Unknown action' };
        },

        async _mockPost(data) {
            await new Promise(r => setTimeout(r, 300));

            if (data.action === 'add') {
                const newPrompt = {
                    id: this._mockNextId++,
                    categoria: data.categoria,
                    nombre: data.nombre,
                    prompt: data.prompt,
                    ejemplos: data.ejemplos || '',
                    fecha: new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                };
                this._getMockData().push(newPrompt);
                this._saveMockData();
                return { success: true, message: 'Prompt agregado.', data: newPrompt };
            }

            if (data.action === 'update') {
                const idx = this._getMockData().findIndex(p => p.id === data.id);
                if (idx >= 0) {
                    this._mockData[idx] = { ...this._mockData[idx], ...data };
                    this._saveMockData();
                    return { success: true, message: 'Prompt actualizado.', data: this._mockData[idx] };
                }
                return { success: false, error: 'Prompt no encontrado.' };
            }

            if (data.action === 'delete') {
                this._mockData = this._getMockData().filter(p => p.id !== data.id);
                this._saveMockData();
                return { success: true, message: 'Prompt eliminado.' };
            }

            return { success: false, error: 'Unknown action' };
        }
    };

    // ==========================================
    //  UI RENDERING
    // ==========================================

    const UI = {
        /**
         * Muestra el estado correcto: skeleton, empty, o tabla
         */
        updateView() {
            DOM.loadingSkeleton.classList.add('hidden');

            if (state.filteredPrompts.length === 0 && state.prompts.length === 0) {
                DOM.emptyState.classList.remove('hidden');
                DOM.tableContainer.classList.add('hidden');
                document.getElementById('empty-title').textContent = 'No hay prompts todavía';
                document.getElementById('empty-description').textContent = 'Creá tu primer prompt para empezar a construir tu colección.';
            } else if (state.filteredPrompts.length === 0) {
                DOM.emptyState.classList.remove('hidden');
                DOM.tableContainer.classList.add('hidden');
                document.getElementById('empty-title').textContent = 'Sin resultados';
                document.getElementById('empty-description').textContent = 'No se encontraron prompts con los filtros actuales. Probá cambiando la búsqueda o categoría.';
            } else {
                DOM.emptyState.classList.add('hidden');
                DOM.tableContainer.classList.remove('hidden');
                this.renderTable();
            }

            DOM.countNumber.textContent = state.filteredPrompts.length;
        },

        /**
         * Renderiza las filas de la tabla
         */
        renderTable() {
            const fragment = document.createDocumentFragment();

            state.filteredPrompts.forEach((prompt, index) => {
                const tr = document.createElement('tr');
                tr.setAttribute('data-id', prompt.id);
                tr.style.animation = `rowIn 0.3s ease-out ${index * 0.04}s both`;

                tr.innerHTML = `
                    <td class="td-categoria" data-label="Categoría">
                        <span class="category-badge">${this.escape(prompt.categoria)}</span>
                    </td>
                    <td class="td-nombre" data-label="Nombre">
                        <span class="prompt-name">${this.escape(prompt.nombre)}</span>
                    </td>
                    <td class="td-prompt" data-label="Prompt">
                        <div class="cell-truncate">${this.escape(prompt.prompt)}</div>
                    </td>
                    <td class="td-ejemplos" data-label="Ejemplos">
                        <div class="cell-truncate">${this.escape(prompt.ejemplos)}</div>
                    </td>
                    <td class="td-fecha" data-label="Fecha">
                        <span class="fecha-badge">${this.escape(prompt.fecha || '—')}</span>
                    </td>
                    <td class="td-acciones" data-label="">
                        <div class="cell-actions">
                            <button class="action-btn action-btn--copy" data-action="copy" data-id="${prompt.id}" title="Copiar prompt">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                </svg>
                            </button>
                            <button class="action-btn" data-action="edit" data-id="${prompt.id}" title="Editar">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                            </button>
                            <button class="action-btn action-btn--danger" data-action="delete" data-id="${prompt.id}" title="Eliminar">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                </svg>
                            </button>
                        </div>
                    </td>
                `;

                // Click on row to view prompt (except action buttons)
                tr.addEventListener('click', (e) => {
                    if (e.target.closest('.action-btn')) return;
                    this.openViewModal(prompt);
                });

                fragment.appendChild(tr);
            });

            DOM.promptsTbody.innerHTML = '';
            DOM.promptsTbody.appendChild(fragment);
        },

        /**
         * Actualiza el select de categorías
         */
        updateCategoryFilter() {
            const currentValue = DOM.filterCategory.value;
            DOM.filterCategory.innerHTML = '<option value="">Todas las categorías</option>';

            state.categories.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat;
                opt.textContent = cat;
                DOM.filterCategory.appendChild(opt);
            });

            // Restore previous selection if still valid
            if (state.categories.includes(currentValue)) {
                DOM.filterCategory.value = currentValue;
            }

            // Update datalist for form
            DOM.categoriesList.innerHTML = '';
            state.categories.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat;
                DOM.categoriesList.appendChild(opt);
            });
        },

        /**
         * Aplica filtros de búsqueda y categoría
         */
        applyFilters() {
            let filtered = [...state.prompts];

            // Filter by category
            if (state.currentFilter) {
                filtered = filtered.filter(p => p.categoria === state.currentFilter);
            }

            // Filter by search
            if (state.searchQuery) {
                const query = state.searchQuery.toLowerCase();
                filtered = filtered.filter(p =>
                    p.categoria.toLowerCase().includes(query) ||
                    p.nombre.toLowerCase().includes(query) ||
                    p.prompt.toLowerCase().includes(query) ||
                    p.ejemplos.toLowerCase().includes(query)
                );
            }

            state.filteredPrompts = filtered;
            this.updateView();
        },

        /**
         * Abre el modal de formulario
         */
        openFormModal(prompt = null) {
            DOM.promptForm.reset();

            if (prompt) {
                // Edit mode
                state.editingId = prompt.id;
                DOM.modalTitle.textContent = 'Editar Prompt';
                DOM.modalSubmitText.textContent = 'Guardar Cambios';
                DOM.formId.value = prompt.id;
                DOM.formCategoria.value = prompt.categoria;
                DOM.formNombre.value = prompt.nombre;
                DOM.formPrompt.value = prompt.prompt;
                DOM.formEjemplos.value = prompt.ejemplos;
            } else {
                // Create mode
                state.editingId = null;
                DOM.modalTitle.textContent = 'Nuevo Prompt';
                DOM.modalSubmitText.textContent = 'Guardar Prompt';
                DOM.formId.value = '';
            }

            DOM.modalOverlay.classList.remove('hidden');
            DOM.formCategoria.focus();
            document.body.style.overflow = 'hidden';
        },

        /**
         * Cierra el modal de formulario
         */
        closeFormModal() {
            DOM.modalOverlay.classList.add('hidden');
            DOM.promptForm.reset();
            state.editingId = null;
            document.body.style.overflow = '';
        },

        /**
         * Abre el modal de vista completa
         */
        openViewModal(prompt) {
            DOM.viewCategory.textContent = prompt.categoria;
            DOM.viewTitle.textContent = prompt.nombre;
            DOM.viewPrompt.textContent = prompt.prompt;

            if (prompt.ejemplos && prompt.ejemplos.trim()) {
                DOM.viewExamples.textContent = prompt.ejemplos;
                DOM.viewExamplesSection.classList.remove('hidden');
            } else {
                DOM.viewExamplesSection.classList.add('hidden');
            }

            // Mostrar fecha de creación
            const viewDate = document.getElementById('view-date');
            if (viewDate) {
                if (prompt.fecha && prompt.fecha.trim()) {
                    viewDate.textContent = prompt.fecha;
                    viewDate.closest('.view__date-row').classList.remove('hidden');
                } else {
                    viewDate.closest('.view__date-row').classList.add('hidden');
                }
            }

            // Store current prompt for copy
            DOM.viewCopyPrompt.setAttribute('data-prompt', prompt.prompt);

            DOM.viewOverlay.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        },

        /**
         * Cierra el modal de vista
         */
        closeViewModal() {
            DOM.viewOverlay.classList.add('hidden');
            document.body.style.overflow = '';
        },

        /**
         * Abre el diálogo de confirmación
         */
        openConfirm(title, message, onAccept) {
            DOM.confirmTitle.textContent = title;
            DOM.confirmMessage.textContent = message;
            state.deleteCallback = onAccept;
            DOM.confirmOverlay.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        },

        /**
         * Cierra el diálogo de confirmación
         */
        closeConfirm() {
            DOM.confirmOverlay.classList.add('hidden');
            state.deleteCallback = null;
            document.body.style.overflow = '';
        },

        /**
         * Muestra un toast notification
         */
        showToast(message, type = 'success') {
            const icons = {
                success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
                error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
                info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
            };

            const toast = document.createElement('div');
            toast.className = `toast toast--${type}`;
            toast.innerHTML = `
                <span class="toast__icon">${icons[type]}</span>
                <span class="toast__message">${this.escape(message)}</span>
                <button class="toast__close" title="Cerrar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            `;

            // Close on click
            toast.querySelector('.toast__close').addEventListener('click', () => {
                this.dismissToast(toast);
            });

            DOM.toastContainer.appendChild(toast);

            // Auto dismiss after 4 seconds
            setTimeout(() => this.dismissToast(toast), 4000);
        },

        /**
         * Cierra un toast con animación
         */
        dismissToast(toast) {
            if (!toast.parentNode) return;
            toast.classList.add('toast--exit');
            setTimeout(() => {
                if (toast.parentNode) toast.remove();
            }, 300);
        },

        /**
         * Muestra/oculta el spinner del botón submit
         */
        setSubmitLoading(loading) {
            if (loading) {
                DOM.modalSubmitText.classList.add('hidden');
                DOM.modalSpinner.classList.remove('hidden');
                DOM.modalSubmit.disabled = true;
            } else {
                DOM.modalSubmitText.classList.remove('hidden');
                DOM.modalSpinner.classList.add('hidden');
                DOM.modalSubmit.disabled = false;
            }
        },

        /**
         * Escapa HTML para prevenir XSS
         */
        escape(str) {
            if (!str) return '';
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
    };

    // ==========================================
    //  ACTIONS (CRUD)
    // ==========================================

    const Actions = {
        /**
         * Carga todos los prompts
         */
        async loadAll() {
            state.isLoading = true;
            DOM.loadingSkeleton.classList.remove('hidden');
            DOM.emptyState.classList.add('hidden');
            DOM.tableContainer.classList.add('hidden');

            try {
                const result = await API.get('getAll');

                if (result.success) {
                    state.prompts = result.data;
                    // Extract unique categories
                    state.categories = [...new Set(state.prompts.map(p => p.categoria).filter(Boolean))].sort();
                    UI.updateCategoryFilter();
                    UI.applyFilters();
                } else {
                    UI.showToast(result.error || 'Error al cargar los prompts.', 'error');
                    DOM.loadingSkeleton.classList.add('hidden');
                }
            } catch (err) {
                console.error('Error loading prompts:', err);
                UI.showToast('No se pudo conectar con el servidor.', 'error');
                DOM.loadingSkeleton.classList.add('hidden');
                // If mock mode, still show empty state
                state.prompts = [];
                state.filteredPrompts = [];
                UI.updateView();
            }

            state.isLoading = false;
        },

        /**
         * Guarda un prompt (crear o editar)
         */
        async save() {
            const data = {
                categoria: DOM.formCategoria.value.trim(),
                nombre: DOM.formNombre.value.trim(),
                prompt: DOM.formPrompt.value.trim(),
                ejemplos: DOM.formEjemplos.value.trim()
            };

            // Validation
            if (!data.categoria || !data.nombre || !data.prompt) {
                UI.showToast('Completá los campos obligatorios: Categoría, Nombre y Prompt.', 'error');
                return;
            }

            UI.setSubmitLoading(true);

            try {
                let result;

                if (state.editingId) {
                    // Update
                    data.action = 'update';
                    data.id = state.editingId;
                    result = await API.post(data);
                } else {
                    // Create
                    data.action = 'add';
                    result = await API.post(data);
                }

                if (result.success) {
                    UI.showToast(result.message || (state.editingId ? 'Prompt actualizado.' : 'Prompt creado.'));
                    UI.closeFormModal();
                    await this.loadAll();
                } else {
                    UI.showToast(result.error || 'Error al guardar.', 'error');
                }
            } catch (err) {
                console.error('Error saving prompt:', err);
                UI.showToast('Error de conexión al guardar.', 'error');
            }

            UI.setSubmitLoading(false);
        },

        /**
         * Elimina un prompt
         */
        async delete(id) {
            try {
                const result = await API.post({ action: 'delete', id });

                if (result.success) {
                    UI.showToast(result.message || 'Prompt eliminado.');
                    await this.loadAll();
                } else {
                    UI.showToast(result.error || 'Error al eliminar.', 'error');
                }
            } catch (err) {
                console.error('Error deleting prompt:', err);
                UI.showToast('Error de conexión al eliminar.', 'error');
            }
        },

        /**
         * Copia un prompt al clipboard
         */
        async copyToClipboard(text) {
            try {
                await navigator.clipboard.writeText(text);
                UI.showToast('Prompt copiado al portapapeles.', 'info');
            } catch (err) {
                // Fallback
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                UI.showToast('Prompt copiado al portapapeles.', 'info');
            }
        }
    };

    // ==========================================
    //  EVENT BINDINGS
    // ==========================================

    function bindEvents() {
        // Theme toggle
        DOM.btnThemeToggle.addEventListener('click', () => Theme.toggle());

        // New prompt buttons
        DOM.btnNewPrompt.addEventListener('click', () => UI.openFormModal());
        DOM.btnEmptyNew.addEventListener('click', () => UI.openFormModal());

        // Search
        DOM.searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            DOM.searchClear.classList.toggle('hidden', !e.target.value);
            UI.applyFilters();
        });

        DOM.searchClear.addEventListener('click', () => {
            DOM.searchInput.value = '';
            state.searchQuery = '';
            DOM.searchClear.classList.add('hidden');
            UI.applyFilters();
            DOM.searchInput.focus();
        });

        // Category filter
        DOM.filterCategory.addEventListener('change', (e) => {
            state.currentFilter = e.target.value;
            UI.applyFilters();
        });

        // Form modal
        DOM.modalClose.addEventListener('click', () => UI.closeFormModal());
        DOM.modalCancel.addEventListener('click', () => UI.closeFormModal());
        DOM.modalOverlay.addEventListener('click', (e) => {
            if (e.target === DOM.modalOverlay) UI.closeFormModal();
        });

        // Form submit
        DOM.promptForm.addEventListener('submit', (e) => {
            e.preventDefault();
            Actions.save();
        });

        // View modal
        DOM.viewClose.addEventListener('click', () => UI.closeViewModal());
        DOM.viewOverlay.addEventListener('click', (e) => {
            if (e.target === DOM.viewOverlay) UI.closeViewModal();
        });

        DOM.viewCopyPrompt.addEventListener('click', () => {
            const text = DOM.viewCopyPrompt.getAttribute('data-prompt');
            Actions.copyToClipboard(text);
        });

        // Confirm dialog
        DOM.confirmCancel.addEventListener('click', () => UI.closeConfirm());
        DOM.confirmOverlay.addEventListener('click', (e) => {
            if (e.target === DOM.confirmOverlay) UI.closeConfirm();
        });
        DOM.confirmAccept.addEventListener('click', () => {
            if (state.deleteCallback) {
                state.deleteCallback();
            }
            UI.closeConfirm();
        });

        // Table action buttons (event delegation)
        DOM.promptsTbody.addEventListener('click', (e) => {
            const btn = e.target.closest('.action-btn');
            if (!btn) return;

            e.stopPropagation();

            const action = btn.getAttribute('data-action');
            const id = parseInt(btn.getAttribute('data-id'));
            const prompt = state.prompts.find(p => p.id === id);

            if (!prompt) return;

            switch (action) {
                case 'copy':
                    Actions.copyToClipboard(prompt.prompt);
                    break;
                case 'edit':
                    UI.openFormModal(prompt);
                    break;
                case 'delete':
                    UI.openConfirm(
                        '¿Eliminar este prompt?',
                        `Se eliminará "${prompt.nombre}". Esta acción no se puede deshacer.`,
                        () => Actions.delete(id)
                    );
                    break;
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Escape to close modals
            if (e.key === 'Escape') {
                if (!DOM.confirmOverlay.classList.contains('hidden')) {
                    UI.closeConfirm();
                } else if (!DOM.viewOverlay.classList.contains('hidden')) {
                    UI.closeViewModal();
                } else if (!DOM.modalOverlay.classList.contains('hidden')) {
                    UI.closeFormModal();
                }
            }

            // Ctrl+K to focus search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                DOM.searchInput.focus();
            }

            // Ctrl+N for new prompt (only if no modal is open)
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                const anyModalOpen = !DOM.modalOverlay.classList.contains('hidden') ||
                    !DOM.viewOverlay.classList.contains('hidden') ||
                    !DOM.confirmOverlay.classList.contains('hidden');

                if (!anyModalOpen) {
                    e.preventDefault();
                    UI.openFormModal();
                }
            }
        });
    }

    // ==========================================
    //  INITIALIZATION
    // ==========================================

    function init() {
        Theme.init();
        bindEvents();
        Actions.loadAll();

        // Show API config warning
        if (!API.isConfigured()) {
            console.log(
                '%c⚠️ Álbum de Prompts — Modo Demo',
                'background: #6c5ce7; color: #fff; padding: 8px 14px; border-radius: 6px; font-size: 14px; font-weight: bold;'
            );
            console.log(
                '%cEstás usando datos de demostración. Para conectar con Google Sheets:\n' +
                '1. Abrí el archivo Code.gs y copiá el código en Google Apps Script\n' +
                '2. Ejecutá setupSheet() desde el editor\n' +
                '3. Desplegá como Web App\n' +
                '4. Pegá la URL en la variable API_URL de app.js',
                'color: #a29bfe; font-size: 12px;'
            );
        }
    }

    // Start
    document.addEventListener('DOMContentLoaded', init);

})();

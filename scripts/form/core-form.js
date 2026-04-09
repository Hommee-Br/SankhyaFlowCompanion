class FormMaestro {
    constructor(appState) {
        this.state = appState;
        this.pronto = false;
    }

    async init() {
        const dependencias = [
            'scripts/form/form-components.js',
            'scripts/form/form-ui.js',
            'scripts/form/actions/HeaderActions.js',
            'scripts/form/actions/TaskActions.js',
            'scripts/form/actions/TabActions.js',
            'scripts/form/actions/CardActions.js',
            'scripts/form/actions/DragActions.js'
        ];

        if (window.logger) window.logger.info("Maestro Form: Carregando operários...");

        try {
            await Promise.all(dependencias.map(src => {
                return new Promise((resolve, reject) => {
                    const s = document.createElement('script');
                    s.src = src; s.onload = resolve; s.onerror = () => reject(src);
                    document.head.appendChild(s);
                });
            }));

            this.ui = new FormUI(this.state);
            this.header = new HeaderActions(this.state);
            this.task = new TaskActions(this.state);
            this.tabs = new TabActions(this.state);
            this.cards = new CardActions(this.state);
            this.drag = new DragActions(this.state);

            this.pronto = true;
            if (window.logger) window.logger.info("✅ Maestro Form: Sistema de Preview pronto.");
        } catch (err) {
            if (window.logger) window.logger.error(`Falha crítica ao carregar módulo: ${err}`);
        }
    }

    render(auto) { if (this.pronto) this.ui.renderPreview(auto); }
    refresh() { if (this.pronto) this.task.manualRefresh(); }
}

window.AppForm = new FormMaestro(window.App);

// PONTES
window.renderFormPreview = (a) => window.AppForm.render(a);
window.manualRefreshPreview = () => window.AppForm.refresh();
window.setHeaderState = (s) => { if(window.AppForm.pronto) window.AppForm.header.setState(s); };
window.abrirConfiguracoesTarefa = () => { if(window.AppForm.pronto) window.AppForm.task.abrirConfiguracoes(); };
window.switchRootTab = (id, d) => { if(window.AppForm.pronto) window.AppForm.tabs.switchRoot(id, d); };
window.switchNestedTab = (f, a) => { if(window.AppForm.pronto) window.AppForm.tabs.switchNested(f, a); };
window.criarNovaAba = (c) => { if(window.AppForm.pronto) window.AppForm.tabs.criarNova(c); };
window.setStatus = (e, id, a) => { if(window.AppForm.pronto) window.AppForm.cards.setStatus(e, id, a); };
window.handleCardClick = (e, id) => { if(window.AppForm.pronto) window.AppForm.cards.handleClick(e, id); };
window.cycleStatus = (e, id) => { if(window.AppForm.pronto) window.AppForm.cards.cycleStatus(e, id); };
window.editLabelInline = (e, id) => { if(window.AppForm.pronto) window.AppForm.cards.editLabel(e, id); };
window.handleDragOver = (e) => { if(window.AppForm.pronto) window.AppForm.drag.handleOver(e); };
window.handleDragLeaveTab = (e) => { if(window.AppForm.pronto) window.AppForm.drag.handleLeave(e); };
window.handleDropToTab = (e, a, c) => { if(window.AppForm.pronto) window.AppForm.drag.handleDrop(e, a, c); };
window.handleSortableEnd = (evt) => { if(window.AppForm.pronto) window.AppForm.drag.handleSortableEnd(evt); };
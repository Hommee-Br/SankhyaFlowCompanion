// scripts/flow/core-flow.js

class FlowMaestro {
    constructor(appState) {
        this.state = appState;
        this.pronto = false;
    }

    async init() {
        const dependencias = [
            'scripts/flow/rule-translator.js',
            'scripts/flow/flow-engine.js',
            'scripts/flow/ui-flow.js',
            'scripts/flow/flow-actions.js'
        ];

        if (window.logger) window.logger.info("Maestro de Fluxo: Carregando motores de lógica e tradução...");

        await Promise.all(dependencias.map(src => {
            return new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = resolve;
                s.onerror = () => reject(new Error(`Falha ao carregar: ${src}`));
                document.head.appendChild(s);
            });
        }));

        // Instancia os operários agora que os arquivos existem
        this.engine = new FlowEngine(this.state);
        this.ui = new FlowUI(this.state, this.engine);
        this.actions = new FlowActions(this.state);
		window.AppFlowActions = this.actions;

        // Inicia os ouvintes de eventos (ex: cliques no diagrama)
        this.ui.init();

        this.pronto = true;
        if (window.logger) window.logger.info("✅ Maestro de Fluxo: Motores prontos!");
    }
	// Encapsulamento Real (Padronizado com os outros módulos)
    mapear(doc) { return this.engine.mapearFluxo(doc); }
    render(taskId) { this.ui.render(taskId); }
    advance(id, name, cond) { this.ui.advancePath(id, name, cond); }
    jump(idx, id) { this.ui.jumpToHistoryStep(idx, id); }
    editarRota(id) { this.actions.editarRota(id); } 
	resetHistory(taskId) { this.ui.resetHistory(taskId); }
}
window.AppFlow = new FlowMaestro(window.App);

// 🌉 PONTES DE LEGADO UNIFORMES
window.mapearFluxoBPMN = (doc) => window.AppFlow.mapear(doc);
window.buildPathUI = (id) => window.AppFlow.render(id);
window.advancePath = (id, n, c) => window.AppFlow.advance(id, n, c);
window.jumpToHistoryStep = (idx, id) => window.AppFlow.jump(idx, id);
window.editarCondicaoFluxo = (id) => window.AppFlow.editarRota(id); 
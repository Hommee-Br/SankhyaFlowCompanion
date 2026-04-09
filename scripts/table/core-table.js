// scripts/table/core-table.js

class TableMaestro {
    constructor(appState) {
        this.state = appState;
        this.pronto = false;
    }

    async init() {
        const dependencias = [
            'scripts/table/actions/TableUI.js',
            'scripts/table/actions/TableLogic.js',
            'scripts/table/actions/TableRenderer.js'
        ];

        if (window.logger) window.logger.info("Maestro Table: Recrutando operários especializados...");

        await Promise.all(dependencias.map(src => {
            return new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src; s.onload = resolve; s.onerror = reject;
                document.head.appendChild(s);
            });
        }));

        this.ui = new TableUI(this.state);
        this.logic = new TableLogic(this.state);
        this.renderer = new TableRenderer(this.state, this.logic);

        this.ui.initGroupButtons();
        this.pronto = true;
        if (window.logger) window.logger.info("✅ Maestro Table: Operários prontos!");
    }

    preencherSelectsListas() { 
        if (this.pronto) this.ui.preencherSelectsListas(); 
    }

    render() { 
        if (this.pronto) this.renderer.build(); 
    }

    aplicarAgrupamento() { 
        if (this.pronto) this.ui.aplicarAgrupamento(); 
    }
}

window.AppTable = new TableMaestro(window.App);

// 🌉 PONTES DE LEGADO (Garante compatibilidade total)
window.renderizarTabela = () => window.AppTable.render();
window.preencherSelectsListas = () => window.AppTable.preencherSelectsListas();
window.aplicarAgrupamento = () => window.AppTable.aplicarAgrupamento();
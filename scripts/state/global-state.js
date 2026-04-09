// ==========================================
// 📦 O NOVO COFRE DE DADOS (CLASSE STATE)
// ==========================================
class FlowState {
    constructor() {
        // Visualizador BPMN
        this.bpmnViewer = new window.BpmnJS({ container: '#diagram-container' });
        this.eventBus = this.bpmnViewer.get('eventBus');

        // Arquivos e Dados Core
        this.xmlDoc = null;
        this.xmlRawText = "";
        this.dadosExtraidos = [];
        this.mapTabelasCampos = {};
        this.mapTarefas = new Map();
        this.abasCustomizadasManuais = { "Mestre": new Set() };
        this.metadadosSankhya = new Map();

        // UI e Controles de Estado
        this.table = null;
        this.activeGroups = [];
        this.rowDataEditandoEventos = null;
        this.rowDataEditandoCampo = null;
        this.draggedId = null;

        // Motor de Fluxo
        this.nodeMapBPMN = {};
        this.flowMapBPMN = {};
        this.flowPathHistory = [];
        this.ordenacaoTarefas = [];

        // Configurações
        this.APP_DEBUG = true;
    }
	
    limparDadosProcesso() {
        this.dadosExtraidos = [];
        this.mapTabelasCampos = {};
        this.mapTarefas.clear();
        this.abasCustomizadasManuais = { "Mestre": new Set() };
        this.nodeMapBPMN = {};
        this.flowMapBPMN = {};
        this.flowPathHistory = [];
    }
}

// 1. Iniciamos o Cofre Principal
window.App = new FlowState();

// ==========================================
// 🌉 PONTE DE TRANSIÇÃO
// ==========================================
// Isso garante que todos os arquivos antigos (da v1.7) continuem funcionando.
// Eles vão achar que estão falando com o window, mas estão falando com a Classe App.

const variaveisLegadas = [
    'bpmnViewer', 'eventBus', 'xmlDoc', 'xmlRawText', 'table',
    'dadosExtraidos', 'mapTabelasCampos', 'mapTarefas', 'abasCustomizadasManuais',
    'activeGroups', 'rowDataEditandoEventos', 'rowDataEditandoCampo', 'draggedId',
    'nodeMapBPMN', 'flowMapBPMN', 'flowPathHistory', 'ordenacaoTarefas',
    'metadadosSankhya', 'APP_DEBUG'
];

variaveisLegadas.forEach(varName => {
    Object.defineProperty(window, varName, {
        get: function() { return window.App[varName]; },
        set: function(value) { window.App[varName] = value; }
    });
});
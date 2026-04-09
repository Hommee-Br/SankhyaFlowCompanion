// scripts/table/actions/TableRenderer.js

class TableRenderer {
    constructor(appState, logic) {
        this.state = appState;
        this.logic = logic;
    }

    build() {
        this.state.table = new Tabulator("#tabela-dados", {
            data: this.state.dadosExtraidos, 
            layout: "fitColumns", 
            height: "100%", 
            movableColumns: true,
            columns: [
                { title: "Tipo", field: "tipo", width: 100, editable: false, formatter: (cell) => this._tipoFormatter(cell), headerFilter: "list", headerFilterParams: {values: {"": "Todos", "Mestre": "Mestre", "Detalhe": "Detalhe", "Service Task": "Service Task"}}, hozAlign: "center" },
                { title: "Tabela", field: "formulario", headerFilter: "list", headerFilterParams: { valuesLookup: true, clearable: true }, editable: false, width: 140 },
                { title: "Ordem", field: "ordem", headerFilter: "input", editor: "number", width: 85, hozAlign: "center" },
                { title: "Campo", field: "nomeCampo", headerFilter: "list", headerFilterParams: { valuesLookup: true, clearable: true }, editable: false, width: 150 },
                { 
                    title: "Eventos JS", field: "eventosLista", width: 110, editable: false, 
                    formatter: (cell) => {
                        const val = cell.getValue();
                        return val ? `<button class="btn-evento">⚡ ${val.split(",").length} Eventos</button>` : `<button class="btn-evento" style="background:#475569; opacity:0.5;">+ Add Script</button>`;
                    }, 
                    hozAlign: "center", 
                    cellClick: (e, cell) => this._handleEventClick(cell)
                },
                { title: "Tarefa", field: "tarefa", headerFilter: "list", headerFilterParams: { valuesLookup: true, clearable: true }, editable: false, width: 200 },
                { title: "Descrição", field: "descricao", headerFilter: "input", editor: "input" },
                { title: "Visível", field: "visivel", headerFilter: "list", headerFilterParams: {values: {"": "Todos", "S": "S", "N": "N"}}, editor: "list", editorParams: {values: {"S":"S", "N":"N"}}, hozAlign: "center", width: 85 },
                { title: "Leitura", field: "somenteLeitura", headerFilter: "list", headerFilterParams: {values: {"": "Todos", "S": "S", "N": "N"}}, editor: "list", editorParams: {values: {"S":"S", "N":"N"}}, hozAlign: "center", width: 85 },
                { title: "Obrigatório", field: "obrigatorio", headerFilter: "list", headerFilterParams: {values: {"": "Todos", "S": "S", "N": "N"}}, editor: "list", editorParams: {values: {"S":"S", "N":"N"}}, hozAlign: "center", width: 100 }
            ],
        });

        this.state.table.on("cellEdited", (cell) => this._onCellEdited(cell));
    }

    _tipoFormatter(cell) {
        const val = cell.getValue();
        if(val === "Mestre") return `<span class="badge-mestre">Mestre</span>`;
        if(val === "Detalhe") return `<span class="badge-detalhe">Detalhe</span>`;
        return `<span class="badge-service">Serviço ⚙️</span>`;
    }

    _handleEventClick(cell) {
        const rowData = cell.getRow().getData();
        if (window.AppModals) {
            if (rowData.tipo === "Service Task") window.AppModals.eventosSistema.abrir(rowData);
            else window.AppModals.eventosUI.abrir(rowData);
        }
    }

    _onCellEdited(cell) {
        const rowData = cell.getRow().getData(); 
        const colName = cell.getField(); 
        const newVal = cell.getValue();
        if (newVal !== null) {
            if (colName === "ordem" && rowData.tipo !== "Service Task"){ 
                this.logic.reordenarCampos(rowData.tarefaId, rowData.formulario, rowData.nomeCampo, newVal); 
                this.state.table.updateRow(rowData.id, rowData); 
                if (window.AppForm) window.AppForm.render(false);
            } else { 
                rowData.nodeRef.setAttribute(colName, newVal); 
            }
        }
    }
}
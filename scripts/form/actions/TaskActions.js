class TaskActions {
    constructor(appState) {
        this.state = appState;
    }

    async abrirConfiguracoes() {
        const select = document.getElementById('previewTarefaSelect');
        if (!select || select.selectedIndex === -1) return;

        const option = select.options[select.selectedIndex];
        const taskId = option.getAttribute('data-task-id');
        const currentName = this.state.mapTarefas.get(taskId) || option.text.replace(/^\d+\.\s*/, '');
        
        if (currentName === "Abertura formulário" || taskId.includes("Participant")) {
            if (window.AppModal) await window.AppModal.alert("🔒 A etapa inicial 'Abertura formulário' é estrutural e não pode ser renomeada.");
            return;
        }

        const novoNome = await window.AppModal.prompt(`⚙️ Configurações da Tarefa\n\nDigite o novo nome para a tarefa:`, currentName);
        
        if (novoNome !== null && novoNome.trim() !== "" && novoNome.trim() !== currentName) {
            const nomeFinal = novoNome.trim();
            
            // Atualiza Mapas de Estado [cite: 435]
            this.state.mapTarefas.set(taskId, nomeFinal);
            if (this.state.nodeMapBPMN[taskId]) this.state.nodeMapBPMN[taskId].name = nomeFinal;
            
            let orderItem = this.state.ordenacaoTarefas.find(t => t.id === taskId);
            if (orderItem) orderItem.name = nomeFinal;
            
            // Atualiza XML Físico [cite: 436]
            let xmlUpdated = false;
            const allNodes = this.state.xmlDoc.querySelectorAll('*');
            for (let i = 0; i < allNodes.length; i++) {
                if (allNodes[i].getAttribute('id') === taskId) {
                    allNodes[i].setAttribute('name', nomeFinal);
                    xmlUpdated = true;
                    break;
                }
            }

            this.state.dadosExtraidos.forEach(row => { 
                if (row.tarefaId === taskId) row.tarefa = nomeFinal; 
            });

            // Sincroniza Tabelas e Selects [cite: 438-440]
            if (window.AppTable) window.AppTable.preencherSelectsListas();
            
            select.value = taskId;

            if (this.state.table) {
                this.state.table.replaceData(this.state.dadosExtraidos);
                if (window.AppTable) window.AppTable.aplicarAgrupamento(); 
            }

            if (window.AppFlow) window.AppFlow.render(taskId);
            
            if (xmlUpdated) this._syncDiagram();
        }
    }

    _syncDiagram() {
        const serializer = new XMLSerializer();
        let newXmlString = serializer.serializeToString(this.state.xmlDoc);
        if (!newXmlString.startsWith('<?xml')) newXmlString = '<?xml version="1.0" encoding="UTF-8"?>\n' + newXmlString;
        
        const canvas = this.state.bpmnViewer.get('canvas');
        const vb = canvas.viewbox();
        
        this.state.bpmnViewer.importXML(newXmlString).then(() => {
            canvas.viewbox(vb);
        }).catch(err => console.warn("Diagrama atualizado em background."));
    }
	
	manualRefresh() {
        const select = document.getElementById('previewTarefaSelect');
        if (!select || select.selectedIndex === -1) return;

        const tarefaIdAtual = select.value;
        // Chama o processamento global para reler o XML [cite: 520]
        if (window.appParser) {
            window.appParser.processXML(this.state.xmlDoc, false);
        }

        setTimeout(() => {
            const novoSelect = document.getElementById('previewTarefaSelect');
            if (novoSelect) {
                novoSelect.value = tarefaIdAtual;
                if (window.AppForm) window.AppForm.render(false);
            }
        }, 50);
    }
	
}
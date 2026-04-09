// scripts/form/form-actions.js

class FormActions {
    constructor(appState) {
        this.state = appState;
    }

    // --- CONTROLES DE INTERFACE (HEADER) ---
    setHeaderState(state) {
        const header = document.getElementById('mainPreviewHeader');
        const container = document.getElementById('form-preview-container');
        if (!header || !container) return;
        
        header.classList.remove('compact', 'hidden');
        container.classList.remove('header-hidden');
        header.style.display = 'flex';
        
        if (state === 'compact') {
            header.classList.add('compact');
        } else if (state === 'hidden') {
            header.classList.add('hidden');
            container.classList.add('header-hidden');
        }
    }

    // --- CONFIGURAÇÃO DE TAREFA (XML & UI) ---
    async abrirConfiguracoesTarefa() {
        const select = document.getElementById('previewTarefaSelect');
        if (select.selectedIndex === -1) return;

        const option = select.options[select.selectedIndex];
        const taskId = option.getAttribute('data-task-id');
        const currentName = this.state.mapTarefas.get(taskId) || option.text.replace(/^\d+\.\s*/, '');
        
        if (currentName === "Abertura formulário" || taskId.includes("Participant")) {
            if(window.AppModal) await window.AppModal.alert("🔒 A etapa inicial 'Abertura formulário' é estrutural e não pode ser renomeada.");
            return;
        }

        const novoNome = await window.AppModal.prompt(`⚙️ Configurações da Tarefa\n\nDigite o novo nome:`, currentName);
        if (novoNome !== null && novoNome.trim() !== "" && novoNome.trim() !== currentName) {
            const nomeFinal = novoNome.trim();
            
            this.state.mapTarefas.set(taskId, nomeFinal);
            if(this.state.nodeMapBPMN[taskId]) this.state.nodeMapBPMN[taskId].name = nomeFinal;
            
            let orderItem = this.state.ordenacaoTarefas.find(t => t.id === taskId);
            if (orderItem) orderItem.name = nomeFinal;
            
            // Atualiza o XML Físico
            let xmlUpdated = false;
            const allNodes = this.state.xmlDoc.querySelectorAll('*');
            for (let i = 0; i < allNodes.length; i++) {
                if (allNodes[i].getAttribute('id') === taskId) {
                    allNodes[i].setAttribute('name', nomeFinal);
                    xmlUpdated = true;
                    break;
                }
            }

            this.state.dadosExtraidos.forEach(row => { if (row.tarefaId === taskId) row.tarefa = nomeFinal; });
            
            // Notifica o Maestro da Tabela
            if(window.AppTable) window.AppTable.preencherSelectsListas();
            
            this._sincronizarSelectTarefa(taskId);

            if (this.state.table) {
                this.state.table.replaceData(this.state.dadosExtraidos);
                if(window.AppTable) window.AppTable.aplicarAgrupamento(); 
            }

            if (window.AppFlow) window.AppFlow.render(taskId);
            
            if(xmlUpdated) this._syncBPMNDiagram();
        }
    }

    // --- GESTÃO DE ABAS (TABS) ---
    switchRootTab(tabId, isDetail = false) {
        document.querySelectorAll('#mockTabsHeader > .mock-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('#mockTabsContentArea > .root-pane').forEach(p => { p.style.display = 'none'; p.classList.remove('active'); });
        
        const tab = document.querySelector(`#mockTabsHeader > .mock-tab[data-aba="${tabId}"]`); 
        if(tab) tab.classList.add('active');
        
        const pane = document.getElementById(`mock-pane-${tabId.replace(/\s+/g, '')}`);
        if(pane) { 
            pane.style.display = isDetail ? 'block' : 'grid'; 
            pane.classList.add('active'); 
            if (isDetail) {
                let formName = tabId.replace('detalhe_root_', '');
                let activeNested = document.querySelector(`#nested-header-${formName} > .mock-tab.active`);
                if (!activeNested) { 
                    let firstNested = document.querySelector(`#nested-header-${formName} > .mock-tab:not(.btn-add-tab)`); 
                    if(firstNested) this.switchNestedTab(formName, firstNested.getAttribute('data-det-aba')); 
                }
            }
        }
    }

    switchNestedTab(formName, abaName) {
        const header = document.getElementById(`nested-header-${formName}`); 
        const content = document.getElementById(`nested-content-${formName}`);
        if(!header || !content) return;

        header.querySelectorAll('.mock-tab').forEach(t => { t.classList.remove('active'); t.style.borderBottomColor = 'transparent'; });
        content.querySelectorAll('.mock-tab-content').forEach(c => { c.style.display = 'none'; c.classList.remove('active'); });
        
        const tab = header.querySelector(`.mock-tab[data-det-aba="${abaName}"]`);
        if(tab) { tab.classList.add('active'); tab.style.borderBottomColor = '#D946EF'; }
        
        const pane = content.querySelector(`#pane-${formName}-${abaName.replace(/\s+/g, '')}`); 
        if(pane) { pane.style.display = 'grid'; pane.classList.add('active'); }
    }

    async criarNovaAba(contexto) {
        let nome = await window.AppModal.prompt(`➕ Nome da nova Aba (${contexto}):`);
        if(nome && nome.trim() !== "") { 
            if(!this.state.abasCustomizadasManuais[contexto]) this.state.abasCustomizadasManuais[contexto] = new Set();
            this.state.abasCustomizadasManuais[contexto].add(nome.trim());
            
            if(contexto === 'Mestre') sessionStorage.setItem('tempAbaRoot', nome.trim()); 
            else sessionStorage.setItem('tempAbaNested_' + contexto, nome.trim());
            
            if(window.AppForm) window.AppForm.render(false); 
        }
    }

    // --- INTERAÇÕES COM CAMPOS (CARDS) ---
    handleCardClick(e, id) { 
        const mode = document.getElementById('editModeSelect').value;
        if(mode === 'modal' && window.AppModals) { 
            window.AppModals.edicaoCampo.abrir(id); 
        } 
    }

    cycleStatus(e, id) {
        e.stopPropagation();
        const mode = document.getElementById('editModeSelect').value;
        if(mode === 'modal') {
            if(window.AppModals) window.AppModals.edicaoCampo.abrir(id);
            return;
        }
        
        let row = this.state.dadosExtraidos.find(r => r.id === id); 
        let state = 'editavel';
        
        if(row.visivel === 'N') state = 'oculto'; 
        else if(row.somenteLeitura === 'S') state = 'leitura'; 
        else if(row.obrigatorio === 'S') state = 'obrigatorio';

        if(state === 'editavel') { row.visivel = 'S'; row.somenteLeitura = 'N'; row.obrigatorio = 'S'; } 
        else if(state === 'obrigatorio') { row.visivel = 'S'; row.somenteLeitura = 'S'; row.obrigatorio = 'N'; } 
        else if(state === 'leitura') { row.visivel = 'N'; row.somenteLeitura = 'N'; row.obrigatorio = 'N'; } 
        else if(state === 'oculto') { row.visivel = 'S'; row.somenteLeitura = 'N'; row.obrigatorio = 'N'; }
        
        row.nodeRef.setAttribute("visivel", row.visivel); 
        row.nodeRef.setAttribute("somenteLeitura", row.somenteLeitura); 
        row.nodeRef.setAttribute("obrigatorio", row.obrigatorio);
        
        if(this.state.table) this.state.table.updateRow(id, row); 
        if(window.AppForm) window.AppForm.render(false);
    }

    async editLabelInline(e, id) {
        e.stopPropagation(); 
        const mode = document.getElementById('editModeSelect').value;
        if(mode === 'modal' && window.AppModals) {
            window.AppModals.edicaoCampo.abrir(id);
            return;
        }
        
        let row = this.state.dadosExtraidos.find(r => r.id === id);
        let novoDesc = await window.AppModal.prompt("📝 Novo Label:", row.descricao || row.nomeCampo);
        if(novoDesc !== null) { 
            row.descricao = novoDesc; 
            row.nodeRef.setAttribute("descricao", novoDesc); 
            if(this.state.table) this.state.table.updateRow(id, row);
            if(window.AppForm) window.AppForm.render(false); 
        }
    }

    // --- DRAG AND DROP (ABAS & SORTABLE) ---
    handleDropToTab(e, abaDestino, contextoAba) {
        e.preventDefault(); e.stopPropagation();
        document.querySelectorAll('.mock-tab').forEach(el => el.classList.remove('drag-over'));
        
        if(!this.state.draggedId) return; 
        const draggedRow = this.state.dadosExtraidos.find(r => r.id === this.state.draggedId); 
        if(!draggedRow || draggedRow.abaOriginal === abaDestino) return;

        // Validações de Contexto
        if(contextoAba === "Mestre" && draggedRow.tipo === "Detalhe") return alert("Bloqueado: Mestre não aceita campos Detalhe.");
        if(contextoAba !== "Mestre" && draggedRow.formulario !== contextoAba) return alert("Bloqueado: Campo não pertence a este Detalhe.");
        
        draggedRow.abaOriginal = abaDestino; 
        draggedRow.nodeRef.setAttribute("nomeAba", abaDestino);
        
        const camposAba = this.state.dadosExtraidos.filter(r => r.tarefaId === draggedRow.tarefaId && r.abaOriginal === abaDestino && r.formulario === draggedRow.formulario);
        let maxOrdem = 0;
        camposAba.forEach(c => { let ord = parseInt(c.ordem); if(!isNaN(ord) && ord > maxOrdem) maxOrdem = ord; });
        
        let novaOrd = (maxOrdem + 1).toString(); 
        draggedRow.ordem = novaOrd; 
        draggedRow.nodeRef.setAttribute("ordem", novaOrd);
        
        if(this.state.table) this.state.table.updateRow(draggedRow.id, draggedRow); 
        if(window.AppForm) window.AppForm.render(false); 
    }

    handleSortableEnd(evt) {
        this.state.draggedId = null; 
        if(evt.oldIndex === evt.newIndex && evt.from === evt.to) return;
        
        const id = evt.item.getAttribute('data-id'); 
        const row = this.state.dadosExtraidos.find(r => r.id === id); 
        if(!row) return;

        const newAba = evt.to.getAttribute('data-aba'); 
        if (newAba && row.abaOriginal !== newAba) { 
            row.abaOriginal = newAba; 
            row.nodeRef.setAttribute("nomeAba", newAba); 
        }

        const allInDOM = Array.from(evt.to.querySelectorAll('.mock-field')); 
        const rowsInDOM = allInDOM.map(el => this.state.dadosExtraidos.find(r => r.id === el.getAttribute('data-id'))).filter(Boolean);
        
        let existingOrders = rowsInDOM.map(r => parseInt(r.ordem) || 9999).sort((a,b) => a - b);
        rowsInDOM.forEach((r, index) => { 
            r.ordem = existingOrders[index].toString(); 
            r.nodeRef.setAttribute("ordem", r.ordem); 
            if(this.state.table) this.state.table.updateRow(r.id, r); 
        });

        if(window.AppForm) window.AppForm.render(false);
    }

    // --- AUXILIARES INTERNOS ---
    _sincronizarSelectTarefa(taskId) {
        const select = document.getElementById('previewTarefaSelect');
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].getAttribute('data-task-id') === taskId) {
                select.selectedIndex = i; break;
            }
        }
    }

    _syncBPMNDiagram() {
        const serializer = new XMLSerializer();
        let xmlStr = serializer.serializeToString(this.state.xmlDoc);
        if (!xmlStr.startsWith('<?xml')) xmlStr = '<?xml version="1.0" encoding="UTF-8"?>\n' + xmlStr;
        
        const canvas = this.state.bpmnViewer.get('canvas');
        const vb = canvas.viewbox();
        
        this.state.bpmnViewer.importXML(xmlStr).then(() => {
            canvas.viewbox(vb);
        }).catch(err => console.warn("Erro ao atualizar BPMN:", err));
    }
}
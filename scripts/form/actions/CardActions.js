class CardActions {
    constructor(appState) {
        this.state = appState;
    }

    handleClick(e, id) { 
        const mode = document.getElementById('editModeSelect').value;
        if (mode === 'modal' && window.AppModals) { 
            window.AppModals.edicaoCampo.abrir(id); 
        } 
    }

    cycleStatus(e, id) {
        e.stopPropagation();
        const mode = document.getElementById('editModeSelect').value;
        if (mode === 'modal') {
            if (window.AppModals) window.AppModals.edicaoCampo.abrir(id);
            return;
        }
        
        let row = this.state.dadosExtraidos.find(r => r.id === id); 
        if (!row) return;

        let state = 'editavel';
        if (row.visivel === 'N') state = 'oculto'; 
        else if (row.somenteLeitura === 'S') state = 'leitura'; 
        else if (row.obrigatorio === 'S') state = 'obrigatorio';

        // Lógica de Ciclo [cite: 462-466]
        if (state === 'editavel') { row.visivel = 'S'; row.somenteLeitura = 'N'; row.obrigatorio = 'S'; } 
        else if (state === 'obrigatorio') { row.visivel = 'S'; row.somenteLeitura = 'S'; row.obrigatorio = 'N'; } 
        else if (state === 'leitura') { row.visivel = 'N'; row.somenteLeitura = 'N'; row.obrigatorio = 'N'; } 
        else if (state === 'oculto') { row.visivel = 'S'; row.somenteLeitura = 'N'; row.obrigatorio = 'N'; }

        row.nodeRef.setAttribute("visivel", row.visivel); 
        row.nodeRef.setAttribute("somenteLeitura", row.somenteLeitura); 
        row.nodeRef.setAttribute("obrigatorio", row.obrigatorio);

        if (this.state.table) this.state.table.updateRow(id, row); 
        if (window.AppForm) window.AppForm.render(false);
    }

    async editLabel(e, id) {
        e.stopPropagation();
        const mode = document.getElementById('editModeSelect').value;
        if (mode === 'modal') {
            if (window.AppModals) window.AppModals.edicaoCampo.abrir(id);
            return;
        }
        
        let row = this.state.dadosExtraidos.find(r => r.id === id);
        if (!row) return;

        // 🟢 Chama o novo Prompt Duplo
        const resultado = await window.AppModal.configurarLabelEValor(row.descricao || row.nomeCampo, row.valorPadrao || "");

        if (resultado !== null) { 
            // 1. Atualiza a Label
            row.descricao = resultado.label;
            row.nodeRef.setAttribute("descricao", resultado.label); 

            // 2. Atualiza o Valor Padrão no XML
            row.valorPadrao = resultado.valorPadrao;
            let propPadrao = Array.from(row.nodeRef.children).find(n => n.nodeName === "bpmnsnk:property" && n.getAttribute("name") === "valorPadrao");
            
            if (resultado.valorPadrao.trim() !== "") {
                if (!propPadrao) {
                    propPadrao = this.state.xmlDoc.createElement("bpmnsnk:property");
                    propPadrao.setAttribute("name", "valorPadrao");
                    row.nodeRef.appendChild(propPadrao);
                }
                propPadrao.textContent = resultado.valorPadrao;
            } else if (propPadrao) {
                row.nodeRef.removeChild(propPadrao);
            }

            if (this.state.table) this.state.table.updateRow(id, row);
            if (window.AppForm) window.AppForm.render(false); 
        }
    }
	
	
	setStatus(e, id, acao) {
        e.stopPropagation();
        let row = this.state.dadosExtraidos.find(r => r.id === id);
        if (!row) return;

        // Reset padrão (Editável)
        let v = 'S', l = 'N', o = 'N';

        // Se clicou no que já estava ativo, volta para editável (Toggle)
        const jaEraOculto = (acao === 'oculto' && row.visivel === 'N');
        const jaEraLeitura = (acao === 'leitura' && row.somenteLeitura === 'S');
        const jaEraObg = (acao === 'obrigatorio' && row.obrigatorio === 'S');

        if (!jaEraOculto && !jaEraLeitura && !jaEraObg) {
            if (acao === 'oculto') v = 'N';
            else if (acao === 'leitura') l = 'S';
            else if (acao === 'obrigatorio') o = 'S';
        }

        row.visivel = v;
        row.somenteLeitura = l;
        row.obrigatorio = o;

        row.nodeRef.setAttribute("visivel", v); 
        row.nodeRef.setAttribute("somenteLeitura", l); 
        row.nodeRef.setAttribute("obrigatorio", o);

        if (this.state.table) this.state.table.updateRow(id, row); 
        if (window.AppForm) window.AppForm.render(false);
    }
}
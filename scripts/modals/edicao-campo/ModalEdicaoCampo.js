// scripts/modals/edicao-campo/ModalEdicaoCampo.js

class ModalEdicaoCampo {
    constructor(appState) {
        this.state = appState;
        this.rowDataAtual = null;
    }

    abrir(id) {
        this.rowDataAtual = this.state.dadosExtraidos.find(r => r.id === id);
        if(!this.rowDataAtual) return;

        let contexto = this.rowDataAtual.tipo === "Mestre" ? "Mestre" : this.rowDataAtual.formulario;
        const dl = document.getElementById('listaAbasDisponiveis');
        dl.innerHTML = '<option value="__main">__main (Topo/Fixo)</option>';
        
        let abasDisponiveis = [];
        if(contexto === "Mestre") { 
            abasDisponiveis = [...new Set([...this.state.dadosExtraidos.filter(r => r.tipo === "Mestre").map(r => r.abaOriginal), ...this.state.abasCustomizadasManuais["Mestre"]])];
        } else { 
            abasDisponiveis = [...new Set([...this.state.dadosExtraidos.filter(r => r.formulario === contexto).map(r => r.abaOriginal), ...(this.state.abasCustomizadasManuais[contexto] || [])])];
        }
        
        abasDisponiveis = abasDisponiveis.filter(a => a !== "__main");
        abasDisponiveis.forEach(a => dl.innerHTML += `<option value="${a}"></option>`);

        document.getElementById('editCampoTitle').innerText = `Configurar: ${this.rowDataAtual.nomeCampo}`; 
        document.getElementById('editCampoDesc').value = this.rowDataAtual.descricao; 
        document.getElementById('editCampoAba').value = this.rowDataAtual.abaOriginal;
        
        const inputAba = document.getElementById('editCampoAba');
        const avisoAba = document.getElementById('aviso-bloqueio-aba');
        
        inputAba.disabled = false;
        if(contexto !== "Mestre") { 
            avisoAba.style.display = 'block';
            avisoAba.innerHTML = `<b>Campo de Sub-relatório:</b> Aba restrita ao container <b>${contexto}</b>.`;
        } else { 
            avisoAba.style.display = 'none';
        }

        document.getElementById('editCampoVisivel').checked = (this.rowDataAtual.visivel === 'S'); 
        document.getElementById('editCampoLeitura').checked = (this.rowDataAtual.somenteLeitura === 'S'); 
        document.getElementById('editCampoObg').checked = (this.rowDataAtual.obrigatorio === 'S');
        document.getElementById('modalEdicaoCampo').style.display = 'flex';
    }

    fechar() {
        document.getElementById('modalEdicaoCampo').style.display = 'none'; 
        this.rowDataAtual = null; 
    }

    salvar() {
        if(!this.rowDataAtual) return;
        const desc = document.getElementById('editCampoDesc').value; 
        let aba = document.getElementById('editCampoAba').value;
        if(aba.trim() === "") aba = "Geral"; 
        
        const visivel = document.getElementById('editCampoVisivel').checked ? 'S' : 'N'; 
        const leitura = document.getElementById('editCampoLeitura').checked ? 'S' : 'N'; 
        const obg = document.getElementById('editCampoObg').checked ? 'S' : 'N';
        
        this.rowDataAtual.descricao = desc; 
        this.rowDataAtual.abaOriginal = aba; 
        this.rowDataAtual.visivel = visivel;
        this.rowDataAtual.somenteLeitura = leitura; 
        this.rowDataAtual.obrigatorio = obg;
        
        const node = this.rowDataAtual.nodeRef; 
        node.setAttribute("descricao", desc); 
        node.setAttribute("nomeAba", aba); 
        node.setAttribute("visivel", visivel); 
        node.setAttribute("somenteLeitura", leitura); 
        node.setAttribute("obrigatorio", obg);
        
        if(this.state.table) this.state.table.updateRow(this.rowDataAtual.id, this.rowDataAtual);
        
        let contexto = this.rowDataAtual.tipo === "Mestre" ? "Mestre" : this.rowDataAtual.formulario;
        if(aba !== "__main") { 
            if(!this.state.abasCustomizadasManuais[contexto]) this.state.abasCustomizadasManuais[contexto] = new Set(); 
            this.state.abasCustomizadasManuais[contexto].add(aba);
        }

        if(typeof window.renderFormPreview === 'function') window.renderFormPreview(false); 
        this.fechar();
    }

    abrirEventos() {
        if(this.rowDataAtual) { 
            const row = this.rowDataAtual;
            this.fechar(); 
            // Delegamos para a Fachada abrir o outro modal
            if(window.AppModals && window.AppModals.eventosUI) {
                window.AppModals.eventosUI.abrir(row);
            }
        } 
    }
}
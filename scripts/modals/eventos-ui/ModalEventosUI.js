// scripts/modals/eventos-ui/ModalEventosUI.js

class ModalEventosUI {
    constructor(appState) {
        this.state = appState;
        this.rowDataAtual = null;
    }

    abrirPeloId(id) {
        let row = this.state.dadosExtraidos.find(r => r.id === id);
        if(row) this.abrir(row);
    }

    abrir(rowData) {
        this.rowDataAtual = rowData; 
        const modalTitle = document.getElementById('modalTitle');
        const selectEventos = document.getElementById('novoEventoSelect');
        
        modalTitle.innerText = `📝 Editor de UI (Campo) - [${rowData.nomeCampo}]`;
        selectEventos.innerHTML = `<option value="condicaoApresentacao">condicaoApresentacao</option><option value="eventoEntrada">eventoEntrada</option><option value="eventoSaida">eventoSaida</option><option value="eventoAlteracao">eventoAlteracao</option>`;
        
        const modalBody = document.getElementById('modalBodyEvents'); 
        modalBody.innerHTML = '';
        
        const props = Array.from(rowData.nodeRef.children).filter(n => n.nodeName === "bpmnsnk:property");
        props.forEach(p => { this._adicionarHTMLCaixa(p.getAttribute("name"), p.textContent); }); 
        
        document.getElementById('modalEventos').style.display = 'flex';
    }

    fechar() {
        document.getElementById('modalEventos').style.display = 'none';
        this.rowDataAtual = null; 
    }

    _adicionarHTMLCaixa(nomeEvento, conteudoCodigo = "") {
        const container = document.createElement('div');
        container.className = 'evento-box'; 
        container.innerHTML = `
            <label>
                <span>${nomeEvento}</span>
                <button class="btn-remover-ev" onclick="this.parentElement.parentElement.remove()">Excluir</button>
            </label>
            <textarea data-evento-nome="${nomeEvento}" onfocus="window.lastFocusedClientTextarea = this;">${conteudoCodigo}</textarea>`;
        document.getElementById('modalBodyEvents').appendChild(container); 
    }

    adicionarCaixaNova() {
        const nome = document.getElementById('novoEventoSelect').value; 
        const boxes = document.querySelectorAll('#modalBodyEvents textarea');
        let existe = false;
        
        boxes.forEach(b => { if(b.getAttribute('data-evento-nome') === nome) existe = true; });
        if(existe) { alert("Esse evento já está na lista!"); return; } 
        
        this._adicionarHTMLCaixa(nome, "");
    }

    salvar() {
        if(!this.rowDataAtual) return; 
        const node = this.rowDataAtual.nodeRef;
        const oldProps = Array.from(node.children).filter(n => n.nodeName === "bpmnsnk:property"); 
        oldProps.forEach(p => node.removeChild(p)); 
        
        let nomesAtualizados = []; 
        const caixas = document.querySelectorAll('#modalBodyEvents textarea');
        
        caixas.forEach(txt => { 
            const val = txt.value.trim(); 
            const nomeEvento = txt.getAttribute('data-evento-nome'); 
            if(val !== "") { 
                const novoProp = this.state.xmlDoc.createElement("bpmnsnk:property"); 
                novoProp.setAttribute("name", nomeEvento); 
                novoProp.textContent = val; 
                node.appendChild(novoProp); 
                nomesAtualizados.push(nomeEvento); 
            } 
        });

        this.rowDataAtual.eventosLista = nomesAtualizados.join(", "); 
        if(this.state.table) this.state.table.updateRow(this.rowDataAtual.id, this.rowDataAtual); 
        
        if(document.getElementById('form-preview-container').style.display === 'flex' && typeof window.renderFormPreview === 'function') { 
            window.renderFormPreview(false);
        } 
        this.fechar();
    }
}
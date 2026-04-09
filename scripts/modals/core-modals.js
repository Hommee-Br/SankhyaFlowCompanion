// scripts/modals/core-modals.js

// ==========================================
// 🏛️ MAESTRO DE MODAIS (v1.8)
// ==========================================
class ModalsMaestro {
    constructor(appState) {
        this.state = appState;
        this.serviceTaskWorker = new ModalEventosSistema(this.state);

        this.eventosSistema = this.serviceTaskWorker;
        
        this.eventosUI = { 
            abrir: (row) => window.abrirModalEventos(row) 
        };
        
        this.edicaoCampo = { 
            abrir: (id) => window.abrirModalEdicaoCampo(id) 
        };
    }

    async init() {
        if (window.logger) window.logger.info("✅ Maestro de Modais: Operários a postos e janelas prontas!");
        return Promise.resolve();
    }
}

// ==========================================
// 1. MODAL: EDIÇÃO DE PROPRIEDADES DE CAMPO
// ==========================================
window.abrirModalEdicaoCampo = function(id) {
    window.rowDataEditandoCampo = window.dadosExtraidos.find(r => r.id === id);
    if(!window.rowDataEditandoCampo) return;
    
    let contexto = window.rowDataEditandoCampo.tipo === "Mestre" ? "Mestre" : window.rowDataEditandoCampo.formulario;
    const dl = document.getElementById('listaAbasDisponiveis');
    dl.innerHTML = '<option value="__main">__main (Topo/Fixo)</option>';
    
    let abasDisponiveis = [];
    if(contexto === "Mestre") { 
        abasDisponiveis = [...new Set([...window.dadosExtraidos.filter(r => r.tipo === "Mestre").map(r => r.abaOriginal), ...window.abasCustomizadasManuais["Mestre"]])];
    } else { 
        abasDisponiveis = [...new Set([...window.dadosExtraidos.filter(r => r.formulario === contexto).map(r => r.abaOriginal), ...(window.abasCustomizadasManuais[contexto] || [])])];
    }
    
    abasDisponiveis = abasDisponiveis.filter(a => a !== "__main");
    abasDisponiveis.forEach(a => dl.innerHTML += `<option value="${a}"></option>`);

    document.getElementById('editCampoTitle').innerText = `Configurar: ${window.rowDataEditandoCampo.nomeCampo}`; 
    document.getElementById('editCampoDesc').value = window.rowDataEditandoCampo.descricao; 
	document.getElementById('editCampoValorPadrao').value = window.rowDataEditandoCampo.valorPadrao || "";
    document.getElementById('editCampoAba').value = window.rowDataEditandoCampo.abaOriginal;
    
    const inputAba = document.getElementById('editCampoAba');
    const avisoAba = document.getElementById('aviso-bloqueio-aba');
    
    inputAba.disabled = false;
    if(contexto !== "Mestre") { 
        avisoAba.style.display = 'block';
        avisoAba.innerHTML = `💜 <b>Campo de Sub-relatório:</b> Aba restrita ao container <b>${contexto}</b>.`;
    } else { 
        avisoAba.style.display = 'none';
    }
    
    document.getElementById('editCampoVisivel').checked = (window.rowDataEditandoCampo.visivel === 'S'); 
    document.getElementById('editCampoLeitura').checked = (window.rowDataEditandoCampo.somenteLeitura === 'S'); 
    document.getElementById('editCampoObg').checked = (window.rowDataEditandoCampo.obrigatorio === 'S');
    
    document.getElementById('modalEdicaoCampo').style.display = 'flex';
};

window.fecharModalEdicaoCampo = function() { 
    const modal = document.getElementById('modalEdicaoCampo');
    if (modal) modal.style.display = 'none'; 
    window.rowDataEditandoCampo = null; 
};

window.salvarModalEdicaoCampo = function() {
    if(!window.rowDataEditandoCampo) return;
    const desc = document.getElementById('editCampoDesc').value; 
	const vPadrao = document.getElementById('editCampoValorPadrao').value;
    let aba = document.getElementById('editCampoAba').value;
    if(aba.trim() === "") aba = "Geral"; 
    
    const visivel = document.getElementById('editCampoVisivel').checked ? 'S' : 'N'; 
    const leitura = document.getElementById('editCampoLeitura').checked ? 'S' : 'N'; 
    const obg = document.getElementById('editCampoObg').checked ? 'S' : 'N';
    
    window.rowDataEditandoCampo.descricao = desc; 
	window.rowDataEditandoCampo.valorPadrao = vPadrao;
    window.rowDataEditandoCampo.abaOriginal = aba; 
    window.rowDataEditandoCampo.visivel = visivel;
    window.rowDataEditandoCampo.somenteLeitura = leitura; 
    window.rowDataEditandoCampo.obrigatorio = obg;
    
    const node = window.rowDataEditandoCampo.nodeRef; 
    node.setAttribute("descricao", desc); 
    node.setAttribute("nomeAba", aba); 
    node.setAttribute("visivel", visivel); 
    node.setAttribute("somenteLeitura", leitura); 
    node.setAttribute("obrigatorio", obg);
    
    if(window.table) window.table.updateRow(window.rowDataEditandoCampo.id, window.rowDataEditandoCampo);
    
    let contexto = window.rowDataEditandoCampo.tipo === "Mestre" ? "Mestre" : window.rowDataEditandoCampo.formulario;
    if(aba !== "__main") { 
        if(!window.abasCustomizadasManuais[contexto]) window.abasCustomizadasManuais[contexto] = new Set(); 
        window.abasCustomizadasManuais[contexto].add(aba);
    }
    if(typeof window.renderFormPreview === 'function') window.renderFormPreview(false); 
    window.fecharModalEdicaoCampo();
	
	let propPadrao = Array.from(node.children).find(n => n.nodeName === "bpmnsnk:property" && n.getAttribute("name") === "valorPadrao");
    
    if (vPadrao.trim() !== "") {
        if (!propPadrao) {
            propPadrao = window.xmlDoc.createElement("bpmnsnk:property");
            propPadrao.setAttribute("name", "valorPadrao");
            node.appendChild(propPadrao);
        }
        propPadrao.textContent = vPadrao;
    } else if (propPadrao) {
        node.removeChild(propPadrao); // Se apagou o texto, remove a tag do XML
    }
	
};

window.abrirEventosDoCampoAtual = function() { 
    if(window.rowDataEditandoCampo) { 
        const row = window.rowDataEditandoCampo;
        window.fecharModalEdicaoCampo(); 
        window.abrirModalEventos(row); 
    } 
};

// ==========================================
// 2. MODAL: EVENTOS DE CAMPO (FRONT-END UI)
// ==========================================
window.abrirModalEventosPeloId = function(id) { 
    let row = window.dadosExtraidos.find(r => r.id === id);
    if(row) window.abrirModalEventos(row);
};

window.abrirModalEventos = function(rowData) { 
    window.fecharModalEdicaoCampo(); 
    window.rowDataEditandoEventos = rowData; 
    const modalTitle = document.getElementById('modalTitle');
    const selectEventos = document.getElementById('novoEventoSelect');
    
    modalTitle.innerText = `📝 Editor de UI (Campo) - [${rowData.nomeCampo}]`;
    selectEventos.innerHTML = `<option value="condicaoApresentacao">condicaoApresentacao</option><option value="eventoEntrada">eventoEntrada</option><option value="eventoSaida">eventoSaida</option><option value="eventoAlteracao">eventoAlteracao</option>`;
    
    const modalBody = document.getElementById('modalBodyEvents'); 
    modalBody.innerHTML = '';
    
    const props = Array.from(rowData.nodeRef.children).filter(n => n.nodeName === "bpmnsnk:property");
    props.forEach(p => { window.adicionarHTMLCaixaEvento(p.getAttribute("name"), p.textContent); }); 
    
    document.getElementById('modalEventos').style.display = 'flex';
};

window.fecharModalEventos = function() { 
    document.getElementById('modalEventos').style.display = 'none';
    window.rowDataEditandoEventos = null; 
};

window.adicionarHTMLCaixaEvento = function(nomeEvento, conteudoCodigo = "") { 
    const container = document.createElement('div');
    container.className = 'evento-box'; 
    container.innerHTML = `
        <label>
            <span>${nomeEvento}</span>
            <button class="btn-remover-ev" onclick="this.parentElement.parentElement.remove()">Excluir</button>
        </label>
        <textarea data-evento-nome="${nomeEvento}" onfocus="window.lastFocusedClientTextarea = this;">${conteudoCodigo}</textarea>`;
    document.getElementById('modalBodyEvents').appendChild(container); 
};

window.adicionarCaixaEvento = function() { 
    const nome = document.getElementById('novoEventoSelect').value; 
    const boxes = document.querySelectorAll('#modalBodyEvents textarea');
    let existe = false;
    boxes.forEach(b => { if(b.getAttribute('data-evento-nome') === nome) existe = true; });
    if(existe) { alert("Esse evento já está na lista!"); return; } 
    
    window.adicionarHTMLCaixaEvento(nome, "");
};

window.salvarModalEventos = function() { 
    if(!window.rowDataEditandoEventos) return; 
    const node = window.rowDataEditandoEventos.nodeRef;
    const oldProps = Array.from(node.children).filter(n => n.nodeName === "bpmnsnk:property"); 
    oldProps.forEach(p => node.removeChild(p)); 
    
    let nomesAtualizados = []; 
    const caixas = document.querySelectorAll('#modalBodyEvents textarea');
    caixas.forEach(txt => { 
        const val = txt.value.trim(); 
        const nomeEvento = txt.getAttribute('data-evento-nome'); 
        if(val !== "") { 
            const novoProp = window.xmlDoc.createElement("bpmnsnk:property"); 
            novoProp.setAttribute("name", nomeEvento); 
            novoProp.textContent = val; 
            node.appendChild(novoProp); 
            nomesAtualizados.push(nomeEvento); 
        } 
    });
    
    window.rowDataEditandoEventos.eventosLista = nomesAtualizados.join(", "); 
    if(window.table) window.table.updateRow(window.rowDataEditandoEventos.id, window.rowDataEditandoEventos); 
    
    if(document.getElementById('form-preview-container').style.display === 'flex' && typeof window.renderFormPreview === 'function') { 
        window.renderFormPreview(false);
    } 
    window.fecharModalEventos();
};

// ==========================================
// 3. CLASSE: OPERÁRIO DE EVENTOS DE SISTEMA
// ==========================================
class ModalEventosSistema {
    constructor(appState) {
        this.state = appState; 
        this.rowDataAtual = null; 
    }

    abrirPeloId(id) {
        let row = this.state.dadosExtraidos.find(r => r.id === id || r.id === `serviceTask-${id}`);
        if (row) {
            this.abrir(row);
        }
    }

    abrir(rowData) {
        this.rowDataAtual = rowData;
        const node = rowData.nodeRef;
        
        let rawContent = node.getAttribute("script") || node.getAttribute("classeJava") || node.getAttribute("codigoSql") || "";
        const docRegex = /\/\*DOC:\s*([\s\S]*?)\s*\*\//;
        const match = rawContent.match(docRegex);
        
        const txtDoc = document.getElementById('sistemaDocTextarea');
        const txtCod = document.getElementById('sistemaCodigoTextarea');
        
        if (match) {
            if (txtDoc) txtDoc.value = match[1].trim();
            const codigoLimpo = rawContent.replace(docRegex, "").trim();
            if (txtCod) txtCod.value = codigoLimpo;
        } else {
            if (txtDoc) txtDoc.value = "";
            if (txtCod) txtCod.value = rawContent.trim();
        }

        const modo = node.hasAttribute("script") ? "script" : (node.hasAttribute("classeJava") ? "java" : "sql");
        const selectLang = document.getElementById('sistemaLinguagemSelect');
        if (selectLang) selectLang.value = modo;

        this.mudarLinguagem();
        
        if (typeof window.switchEditorSistema === 'function') window.switchEditorSistema('codigo');
        
        setTimeout(() => {
            if (typeof window.updateHighlightSistema === 'function') window.updateHighlightSistema();
        }, 50);
        
        document.getElementById('modalEventosSistema').style.display = 'flex';
    }

    fechar() {
        document.getElementById('modalEventosSistema').style.display = 'none';
        this.rowDataAtual = null;
    }

    mudarLinguagem() {
        const modo = document.getElementById('sistemaLinguagemSelect').value;
        const txtArea = document.getElementById('sistemaCodigoTextarea');
        const helperPainel = document.getElementById('painelHelperServidor');
        const aviso = document.getElementById('avisoLeituraServidor');
        const btnSalvar = document.getElementById('btnSalvarSistema');

        if (modo === "java" || modo === "sql") {
            txtArea.readOnly = true;
            txtArea.style.opacity = "0.7";
            txtArea.style.borderColor = "#475569";
            helperPainel.style.display = "none";
            aviso.style.display = "block";
            btnSalvar.style.display = "none";
        } else {
            txtArea.readOnly = false;
            txtArea.style.opacity = "1";
            txtArea.style.borderColor = "#10B981";
            helperPainel.style.display = "flex";
            aviso.style.display = "none";
            btnSalvar.style.display = "flex";
        }
    }

    salvar() {
        if (!this.rowDataAtual) return;
        
        const node = this.rowDataAtual.nodeRef;
        const modo = document.getElementById('sistemaLinguagemSelect').value;
        const codigoPuro = document.getElementById('sistemaCodigoTextarea').value.trim();
        const docTexto = document.getElementById('sistemaDocTextarea').value.trim();
        
        let finalContent = docTexto ? `/*DOC: ${docTexto} */\n${codigoPuro}` : codigoPuro;
        
        node.removeAttribute("script");
        node.removeAttribute("scriptFormat");
        node.removeAttribute("classeJava");
        node.removeAttribute("codigoSql");
        node.removeAttribute("type");
        
        if (finalContent !== "") {
            if (modo === "script") {
                node.setAttribute("script", finalContent);
                node.setAttribute("scriptFormat", "javascript");
                node.setAttribute("type", "2");
            } else if (modo === "java") {
                node.setAttribute("classeJava", finalContent);
                node.setAttribute("type", "1");
            } else if (modo === "sql") {
                node.setAttribute("codigoSql", finalContent);
                node.setAttribute("type", "3");
            }
        }
        
        this.rowDataAtual.eventosLista = modo; 
        if (this.state.table) this.state.table.updateRow(this.rowDataAtual.id, this.rowDataAtual);
        
        this.fechar();
    }
}

// 🟢 REGISTRANDO O MAESTRO
window.AppModals = new ModalsMaestro(window);

// PONTES DE UI (Editor Código)
window.switchEditorSistema = function(tab) {
    const btnCod = document.getElementById('btnTabCodigoSistema');
    const btnDoc = document.getElementById('btnTabDocSistema');
    const wrapperCod = document.getElementById('editorSistemaWrapper');
    const txtDoc = document.getElementById('sistemaDocTextarea');
    if(!btnCod || !wrapperCod) return;
    
    if(tab === 'codigo') {
        btnCod.style.background = "#10B981"; btnCod.style.color = "#020617";
        btnDoc.style.background = "transparent"; btnDoc.style.color = "#10B981";
        wrapperCod.style.display = "block"; txtDoc.style.display = "none";
    } else {
        btnDoc.style.background = "#10B981"; btnDoc.style.color = "#020617";
        btnCod.style.background = "transparent"; btnCod.style.color = "#10B981";
        wrapperCod.style.display = "none"; txtDoc.style.display = "block";
    }
};

window.updateHighlightSistema = function() {
    const txtArea = document.getElementById('sistemaCodigoTextarea');
    const highlightCode = document.getElementById('sistemaHighlightCode');
    if(!txtArea || !highlightCode || typeof Prism === 'undefined') return;
    let code = txtArea.value;
    highlightCode.textContent = code + (code.endsWith('\n') ? " " : "");
    Prism.highlightElement(highlightCode);
};

window.syncScrollSistema = function() {
    const textarea = document.getElementById('sistemaCodigoTextarea');
    const pre = document.getElementById('sistemaHighlightPre');
    if (textarea && pre) {
        pre.scrollTop = textarea.scrollTop;
        pre.scrollLeft = textarea.scrollLeft;
    }
};

// PONTES DA SERVICE TASK (Ligando os botões HTML ao Maestro)
window.abrirModalEventosSistemaPeloId = (id) => window.AppModals.serviceTaskWorker.abrirPeloId(id);
window.abrirModalEventosSistema = (row) => window.AppModals.serviceTaskWorker.abrir(row);
window.fecharModalEventosSistema = () => window.AppModals.serviceTaskWorker.fechar();
window.mudarLinguagemSistema = () => window.AppModals.serviceTaskWorker.mudarLinguagem();
window.salvarModalEventosSistema = () => window.AppModals.serviceTaskWorker.salvar();
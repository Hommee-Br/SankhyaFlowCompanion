class ModalEventosSistema {
    constructor(appState) {
        this.state = appState; // Recebe o cofre de dados principal
        this.rowDataAtual = null; // Guarda quem está sendo editado
    }

    abrirPeloId(id) {
        window.logger.info("🚀 [ENTRADA] Tentando abrir Service Task com ID:", id);
        let row = this.state.dadosExtraidos.find(r => r.id === id || r.id === `serviceTask-${id}`);
        
        if (row) {
            this.abrir(row);
        } else {
            window.logger.error("❌ [ERRO] Nenhuma linha encontrada para o ID:", id);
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

// 🟢 1. INSTANCIA O OPERÁRIO (Passando o window como State)
window.operarioServiceTask = new ModalEventosSistema(window);

// 🟢 2. PONTES DE LEGADO: Conecta o HTML aos métodos da classe
window.abrirModalEventosSistemaPeloId = (id) => window.operarioServiceTask.abrirPeloId(id);
window.abrirModalEventosSistema = (row) => window.operarioServiceTask.abrir(row);
window.fecharModalEventosSistema = () => window.operarioServiceTask.fechar();
window.mudarLinguagemSistema = () => window.operarioServiceTask.mudarLinguagem();
window.salvarModalEventosSistema = () => window.operarioServiceTask.salvar();
// scripts/xml/core-xml.js

// ==========================================
// 📄 CLASSE: LEITOR E COORDENADOR DE XML (O MAESTRO)
// ==========================================
class BPMNParser {
    constructor(appState) {
        this.state = appState; // O nosso Cofre de Dados
        this.chavesUnicasParse = new Set();
		this.operariosProntos = false;
    }
	
	async loadDependencies() {
        const dependenciasXML = [
            'scripts/xml/gateway_xml.js',
            'scripts/xml/entry_xml.js',
            'scripts/xml/task_xml.js',
            'scripts/xml/service_xml.js'
        ];

        window.logger.info("Maestro XML: Chamando operários...");

        // Cria uma Promessa para cada arquivo carregar na página
        const promessas = dependenciasXML.map(src => {
            return new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = resolve; // Operário chegou!
                s.onerror = () => {
                    window.logger.error(`Falha ao carregar operário XML: ${src}`);
                    reject();
                };
                document.head.appendChild(s);
            });
        });

        // Espera todos chegarem
        await Promise.all(promessas);
        this.operariosProntos = true;
        window.logger.info("✅ Maestro XML: Todos os operários a postos!");
    }

    async init() {
        // Trava a inicialização até os arquivos JS extras estarem na memória
        await this.loadDependencies();

        const fileInput = document.getElementById('fileInput');
        if (fileInput) fileInput.addEventListener('change', (e) => this.handleFileUpload(e));

        const downloadBtn = document.getElementById('downloadBtn');
        if (downloadBtn) downloadBtn.addEventListener('click', () => this.handleDownload());
    }

    handleFileUpload(event) {
		if (!this.operariosProntos) {
			alert("Aguarde, os motores do XML ainda estão ligando...");
			return;
		}

		const file = event.target.files[0];
		if (!file) return;

		const reader = new FileReader();
		reader.onload = (e) => {
			this.state.xmlRawText = e.target.result;
			const parser = new DOMParser();
			this.state.xmlDoc = parser.parseFromString(this.state.xmlRawText, "text/xml");

			// 🟢 MUDANÇA 1: Processa os dados IMEDIATAMENTE (Preenche o dropdown e tabelas)
			this.processXML(this.state.xmlDoc, true); 

			// 🟢 MUDANÇA 2: Importa o diagrama visual com proteção de zoom
			this.state.bpmnViewer.importXML(this.state.xmlRawText).then(() => {
				setTimeout(() => {
					const canvas = this.state.bpmnViewer.get('canvas');
					const container = document.getElementById('diagram-container');
					// 🛡️ Proteção contra o erro de 'SVGMatrix': só dá zoom se o container estiver visível
					if (container && container.clientWidth > 0) {
						canvas.zoom('fit-viewport');
					}
				}, 150); // Aumentamos um pouco o tempo para o DOM estabilizar
			}).catch(err => console.warn("Diagrama carregado. Zoom aguardando visibilidade."));
		};
		reader.readAsText(file);
	}

	processXML(doc, trocarTab = true) {
		const targetDoc = doc || this.state.xmlDoc;
		if (!targetDoc) return;

		this.state.limparDadosProcesso();
		this.chavesUnicasParse.clear();
		window.chavesUnicasParse = this.chavesUnicasParse; 

		if (window.logger) window.logger.info("Iniciando extração de dados do XML...");

		this._extrairGatewaysEFluxos(targetDoc);
		this._extrairEventosDeInicio(targetDoc);
		this._extrairTarefas(targetDoc);
		this._extrairServicos(targetDoc);

		// 1. Gera a ordem das tarefas
		if (window.AppFlow && window.AppFlow.mapear) { 
			this.state.ordenacaoTarefas = window.AppFlow.mapear(targetDoc);
		} else {
			this.state.ordenacaoTarefas = window.mapearFluxoBPMN ? window.mapearFluxoBPMN(targetDoc) : []; 
		}

		// 2. Popula a UI da Tabela e os Dropdowns
		if (window.AppTable && window.AppTable.pronto) {
			window.AppTable.preencherSelectsListas(); 
			window.AppTable.render(); 
		}

		// Gerencia visibilidade da Ribbon
		const tabs = ['tabAgrupar', 'tabLote', 'tabReplicar', 'tabDiagrama', 'tabBanco'];
		tabs.forEach(id => {
			const el = document.getElementById(id);
			if (el) el.style.display = 'block';
		});
		const exportar = document.getElementById('grpExportar');
		if (exportar) exportar.style.display = 'flex';

		if (window.logger) window.logger.info("Processamento concluído com sucesso.");

		// 🟢 MUDANÇA 3: Renderização Inicial com Verificação de ID
		if (trocarTab) {
			const tabDiag = document.getElementById('tabDiagrama');
			if (tabDiag) tabDiag.click();

			setTimeout(() => {
				const select = document.getElementById('previewTarefaSelect');
				// Só dispara se o dropdown já tiver um valor (evita o "form em branco")
				if (window.renderFormPreview && select && select.value !== "") {
					if (window.logger) window.logger.info(`Disparando renderização para tarefa: ${select.value}`);
					window.renderFormPreview(true); 
				} else if (window.logger) {
					window.logger.warn("Renderização inicial adiada: Aguardando seleção da tarefa.");
				}
			}, 100); // 100ms é o tempo ideal para o navegador registrar as <option>
		}
	}

    handleDownload() {
        if (!this.state.xmlDoc) return;
        const serializer = new XMLSerializer();
        let newXmlString = serializer.serializeToString(this.state.xmlDoc);
        if (!newXmlString.startsWith('<?xml')) newXmlString = '<?xml version="1.0" encoding="UTF-8"?>\n' + newXmlString;
        
        const blob = new Blob([newXmlString], { type: "application/xml" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "processo_final_sankhya.bpmn";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ==========================================
    // 🧩 MÉTODOS DE EXTRAÇÃO 
    // ==========================================

    _extrairGatewaysEFluxos(doc) {
        const allElements = doc.querySelectorAll('[id]');
        allElements.forEach(el => {
            const tag = el.nodeName.toLowerCase();
            const id = el.getAttribute("id");
            const name = el.getAttribute("name") || id;

            if (tag.includes("bpmndi")) return;

            if (tag.includes("sequenceflow")) {
                const src = el.getAttribute("sourceRef");
                const tgt = el.getAttribute("targetRef");
                if (src && tgt) {
                    if (!this.state.flowMapBPMN[src]) this.state.flowMapBPMN[src] = [];
                    this.state.flowMapBPMN[src].push({ id: id, targetId: tgt, name: name });
                }
            } else {
                this.state.nodeMapBPMN[id] = { type: tag, name: tag.includes("participant") ? "Início do Processo" : name };
            }
        });
    }

    _extrairEventosDeInicio(doc) {
        const elements = doc.getElementsByTagName("*");
        for (let i = 0; i < elements.length; i++) {
            let part = elements[i];
            let tag = (part.localName || part.nodeName).toLowerCase();
            
            if (tag === "participant") {
                const partId = part.getAttribute("id");
                if (!partId) continue;
                
                const processRef = part.getAttribute("processRef");
                this.state.mapTarefas.set(partId, "Abertura formulário");
                this._extrairForms(part, partId, "Abertura formulário");

                if (processRef) {
                    let procNode = null;
                    for (let j = 0; j < elements.length; j++) {
                        let pTag = (elements[j].localName || elements[j].nodeName).toLowerCase();
                        if (pTag === "process" && elements[j].getAttribute("id") === processRef) { procNode = elements[j]; break; }
                    }

                    if (procNode) {
                        this._extrairForms(procNode, partId, "Abertura formulário");
                        const pChilds = procNode.getElementsByTagName("*");
                        for (let k = 0; k < pChilds.length; k++) {
                            let sTag = (pChilds[k].localName || pChilds[k].nodeName).toLowerCase();
                            if (sTag === "startevent") {
                                this._extrairForms(pChilds[k], partId, "Abertura formulário");
                                if(!this.state.flowMapBPMN[partId]) this.state.flowMapBPMN[partId] = [];
                                this.state.flowMapBPMN[partId].push({ targetId: pChilds[k].getAttribute("id"), name: "Iniciar" });
                            }
                        }
                    }
                }
            }
        }
    }

    _extrairTarefas(doc) {
        const elements = doc.getElementsByTagName("*");
        for (let i = 0; i < elements.length; i++) {
            let el = elements[i];
            let tag = (el.localName || el.nodeName).toLowerCase();
            
            if (tag === "usertask" || tag === "task") {
                const taskId = el.getAttribute("id");
                if (!taskId) continue;
                const taskName = el.getAttribute("name") || taskId;
                this.state.mapTarefas.set(taskId, taskName);
                this._extrairForms(el, taskId, taskName);
            }
        }
    }

    _extrairServicos(doc) {
        const elements = doc.getElementsByTagName("*");
        for (let i = 0; i < elements.length; i++) {
            let sTask = elements[i];
            let tag = (sTask.localName || sTask.nodeName).toLowerCase();
            
            if (tag === "servicetask") {
                const sTaskId = sTask.getAttribute("id");
                if (!sTaskId) continue;
                const sTaskName = sTask.getAttribute("name") || sTaskId;
                this.state.mapTarefas.set(sTaskId, sTaskName);
                
                let extNode = null;
                let extElementsNode = null;
                const childElements = sTask.getElementsByTagName("*");
                
                for (let j = 0; j < childElements.length; j++) {
                    let cTag = (childElements[j].localName || childElements[j].nodeName).toLowerCase();
                    if (cTag === "servicetaskextension") extNode = childElements[j];
                    if (cTag === "extensionelements") extElementsNode = childElements[j];
                }

                if (!extNode) {
                    if (!extElementsNode) { extElementsNode = doc.createElement("bpmn:extensionElements"); sTask.appendChild(extElementsNode); }
                    extNode = doc.createElement("bpmnsnk:serviceTaskExtension");
                    extElementsNode.appendChild(extNode);
                }

                let eventosArr = [];
                if (extNode.hasAttribute("script")) eventosArr.push("script");
                if (extNode.hasAttribute("classeJava")) eventosArr.push("java");
                if (extNode.hasAttribute("codigoSql") || extNode.hasAttribute("sql")) eventosArr.push("sql");
                if (eventosArr.length === 0) eventosArr.push("Ação Vazia");

                this.state.dadosExtraidos.push({
                    id: `serviceTask-${sTaskId}`, tarefaId: sTaskId, tarefa: sTaskName, tipo: "Service Task", 
                    formulario: "Configuração de Serviço", tabelaFormatada: "[Service Task]", ordem: "1", 
                    nomeCampo: "Regras de Execução", descricao: "Script Service Task", abaOriginal: "Geral", 
                    visivel: "S", somenteLeitura: "N", obrigatorio: "N", eventosLista: eventosArr.join(", "), nodeRef: extNode
                });
            }
        }
    }

    _extrairForms(node, tId, tName) {
        if(!node) return;
        const allChildNodes = node.getElementsByTagName("*");
        
        for (let i = 0; i < allChildNodes.length; i++) {
            let formAttr = allChildNodes[i];
            let tag = (formAttr.localName || formAttr.nodeName).toLowerCase();
            
            if (tag === "formextensionattribute") {
                let parent = formAttr.parentNode;
                let ownerNode = null;
                
                while(parent && parent.nodeType === 1) { 
                    let nName = (parent.localName || parent.nodeName).toLowerCase();
                    if (nName.includes("task") || nName === "process" || nName === "participant" || nName.includes("event")) {
                        ownerNode = parent;
                        break;
                    }
                    parent = parent.parentNode;
                }
                if (ownerNode !== node) continue;

                const formName = formAttr.getAttribute("name");
                const typeExt = formAttr.getAttribute("typeExtension"); 
                const tipoFormatado = typeExt === "details" ? "Detalhe" : "Mestre";

                const fields = Array.from(formAttr.children).filter(n => {
                    const t = (n.localName || n.nodeName).toLowerCase();
                    return t.includes("fieldproperty"); // Aqui estava o causador do fantasma!
                });

                for (let j = 0; j < fields.length; j++) {
                    let field = fields[j];
                    const nomeCampo = field.getAttribute("nome");
                    const chaveUnica = `${tId}-${formName}-${nomeCampo}`;
                    
                    if(this.chavesUnicasParse.has(chaveUnica)) continue; 
                    this.chavesUnicasParse.add(chaveUnica);

                    const nomeTabelaFormatado = `[${tipoFormatado}] ${formName}`;
                    if (!this.state.mapTabelasCampos[nomeTabelaFormatado]) this.state.mapTabelasCampos[nomeTabelaFormatado] = new Set();
                    this.state.mapTabelasCampos[nomeTabelaFormatado].add(nomeCampo);

                    let eventosArr = []; 
					let valorPadrao = "";
                    const fieldProps = field.getElementsByTagName("*");
                    for (let p = 0; p < fieldProps.length; p++) {
                        let pTag = (fieldProps[p].localName || fieldProps[p].nodeName).toLowerCase();
                        if (pTag === "property") {
                            const pName = fieldProps[p].getAttribute("name");
                            // Intercepta o Valor Padrão
                            if (pName === "valorPadrao") {
                                valorPadrao = fieldProps[p].textContent;
                            } 
                            // Ignora eventoValidacao e adiciona os outros na lista de eventos JS
                            else if (pName !== "eventoValidacao") {
                                eventosArr.push(pName);
                            }
                        }
                    }
                    
                    let abaRaw = field.getAttribute("nomeAba");
                    let abaOriginal = (abaRaw && abaRaw.trim() !== "") ? abaRaw : "Geral";

                    this.state.dadosExtraidos.push({
                        id: `${tId}-${formName}-${nomeCampo}-${j}`, tarefaId: tId, tarefa: tName, 
                        tipo: tipoFormatado, formulario: formName, tabelaFormatada: nomeTabelaFormatado,
                        ordem: field.getAttribute("ordem") || "", nomeCampo: nomeCampo, descricao: field.getAttribute("descricao") || "",
                        abaOriginal: abaOriginal, visivel: field.getAttribute("visivel") || "", somenteLeitura: field.getAttribute("somenteLeitura") || "",
                        obrigatorio: field.getAttribute("obrigatorio") || "", eventosLista: eventosArr.join(", "), 
                        valorPadrao: valorPadrao, // 🟢 Salva no objeto extraído
                        nodeRef: field
                    });
                }
            }
        }
    }
}

window.appParser = new BPMNParser(window.App);
window.appParser.init();

// Ponte (Legado)
window.processarXML = function(doc, trocar) { window.appParser.processXML(doc, trocar); };
window.chavesUnicasParse = new Set(); // Global para o parser atual

window.extrairForms = function(node, tId, tName) {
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
            
            const fields = formAttr.getElementsByTagName("*");
            for (let j = 0; j < fields.length; j++) {
                let field = fields[j];
                let fTag = (field.localName || field.nodeName).toLowerCase();
                
                if (fTag === "fieldproperty") {
                    const nomeCampo = field.getAttribute("nome");
                    const chaveUnica = `${tId}-${formName}-${nomeCampo}`;
                    
                    if(window.chavesUnicasParse.has(chaveUnica)) continue; 
                    window.chavesUnicasParse.add(chaveUnica);

                    const nomeTabelaFormatado = `[${tipoFormatado}] ${formName}`;
                    if (!window.mapTabelasCampos[nomeTabelaFormatado]) window.mapTabelasCampos[nomeTabelaFormatado] = new Set();
                    window.mapTabelasCampos[nomeTabelaFormatado].add(nomeCampo);
                    
                    let eventosArr = []; 
                    const fieldProps = field.getElementsByTagName("*");
                    for (let p = 0; p < fieldProps.length; p++) {
                        let pTag = (fieldProps[p].localName || fieldProps[p].nodeName).toLowerCase();
                        if (pTag === "property" && fieldProps[p].getAttribute("name") !== "eventoValidacao") {
                            eventosArr.push(fieldProps[p].getAttribute("name"));
                        }
                    }
                    
                    let abaRaw = field.getAttribute("nomeAba");
                    let abaOriginal = (abaRaw && abaRaw.trim() !== "") ? abaRaw : "Geral";
                    
                    window.dadosExtraidos.push({
                        id: `${tId}-${formName}-${nomeCampo}-${j}`, tarefaId: tId, tarefa: tName, 
                        tipo: tipoFormatado, formulario: formName, tabelaFormatada: nomeTabelaFormatado,
                        ordem: field.getAttribute("ordem") || "", nomeCampo: nomeCampo, descricao: field.getAttribute("descricao") || "",
                        abaOriginal: abaOriginal, visivel: field.getAttribute("visivel") || "", somenteLeitura: field.getAttribute("somenteLeitura") || "",
                        obrigatorio: field.getAttribute("obrigatorio") || "", eventosLista: eventosArr.join(", "), nodeRef: field
                    });
                }
            }
        }
    }
};

window.obterMetaDoCampo = function(nomeTabelaRaw, nomeCampo) {
    if (!metadadosSankhya || metadadosSankhya.size === 0) return null;
    
    // Limpa "[Detalhe] " ou espaços do nome da tabela
    const nomeTabelaLimpo = nomeTabelaRaw.replace(/^\[.*?\]\s*/, '').trim();
    const tabela = metadadosSankhya.get(nomeTabelaLimpo);
    
    if (!tabela) return null;
    return tabela.fields.find(f => f.name === nomeCampo.toUpperCase()) || null;
};

window.logger = {
    // Niveis: 0:DEBUG, 1:WARN, 2:ERROR, 3:OFF
    level: 0, 

    info: function(msg, det) {
        if (this.level <= 0) {
            console.log('[' + new Date().toLocaleTimeString() + '] INFO: ' + msg, det || '');
        }
    },

    warn: function(msg, det) {
        if (this.level <= 1) {
            console.warn('[' + new Date().toLocaleTimeString() + '] AVISO: ' + msg, det || '');
        }
    },

    error: function(msg, det) {
        if (this.level <= 2) {
            console.error('[' + new Date().toLocaleTimeString() + '] ERRO: ' + msg, det || '');
        }
    },

    group: function(title) {
        if (this.level <= 1) {
            console.group('--- ' + title + ' ---');
        }
    },

    groupEnd: function() {
        if (this.level <= 1) {
            console.groupEnd();
        }
    },

    setLevel: function(newLevel) {
        this.level = newLevel;
        var names = ['DEBUG', 'WARN', 'ERROR', 'OFF'];
        console.log('Log Level alterado para: ' + names[newLevel]);
    }
};
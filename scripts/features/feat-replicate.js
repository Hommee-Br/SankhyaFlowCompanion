// scripts/features/feat-replicate.js

window.getTaskIdByName = function(name) {
    for (let [id, val] of mapTarefas.entries()) { 
        if (val === name) return id;
    } 
    return null;
};

// 🟢 Função para atualizar o preview mantendo o contexto do usuário
window.refreshStudioContext = function() {
    const selectTarefa = document.getElementById('previewTarefaSelect');
    const tarefaAtivaId = selectTarefa ? selectTarefa.value : null;

    // Reprocessa o XML sem forçar a troca de aba 
    if (typeof window.processarXML === 'function') {
        window.processarXML(xmlDoc, false); 
    }

    // Restaura a tarefa selecionada e atualiza o preview visual [cite: 1078, 1091]
    if (tarefaAtivaId && selectTarefa) {
        selectTarefa.value = tarefaAtivaId;
        if (typeof window.renderFormPreview === 'function') {
            window.renderFormPreview(false); 
        }
    }
};

// 🟢 Transformada em ASYNC para suportar o AppModal.alert no final
window.executarReplicacaoEstrutura = async function(tarefaBaseId, tabelaFormatadaSelecionada) {
    const isDetalhe = tabelaFormatadaSelecionada.includes("[Detalhe]");
    const tabelaBaseReal = tabelaFormatadaSelecionada.replace(/^\[.*?\]\s*/, '');
    
    let camposBase = dadosExtraidos.filter(r => r.tarefaId === tarefaBaseId && r.tabelaFormatada === tabelaFormatadaSelecionada);
    camposBase.sort((a, b) => (parseInt(a.ordem) || 9999) - (parseInt(b.ordem) || 9999));
    
    let baseTableNode = null; 
    
    // 🟢 Busca expandida: Inclui Processos (onde fica a Abertura) [cite: 256-257]
    const userTasks = Array.from(xmlDoc.getElementsByTagName("bpmn:userTask"));
    const participants = Array.from(xmlDoc.getElementsByTagName("bpmn:participant"));
    const processes = Array.from(xmlDoc.getElementsByTagName("bpmn:process"));
    const allFormNodes = [...userTasks, ...participants, ...processes]; 
    
    // Identifica corretamente o nó base (Se for participant, procura no processRef)
    let baseTaskNode = allFormNodes.find(t => t.getAttribute("id") === tarefaBaseId);
    if(baseTaskNode && baseTaskNode.nodeName.toLowerCase().includes("participant")) {
        const procRef = baseTaskNode.getAttribute("processRef");
        baseTaskNode = processes.find(p => p.getAttribute("id") === procRef) || baseTaskNode;
    }

    if(baseTaskNode) { 
        const forms = baseTaskNode.getElementsByTagName("bpmnsnk:formExtensionAttribute");
        baseTableNode = Array.from(forms).find(f => f.getAttribute("name") === tabelaBaseReal); 
    }
    
    let contTarefasModificadas = 0;
    let contCamposAdicionados = 0; 
    let contTabelasCriadas = 0;
    
    // 🟢 Alvos da Replicação: Tarefas + Processos
    const targetContainers = [...userTasks, ...processes];

    for (let i = 0; i < targetContainers.length; i++) {
        const task = targetContainers[i];
        const taskId = task.getAttribute("id");
        
        // Proteção para não replicar para si mesmo
        let isSameAsBase = (taskId === tarefaBaseId);
        if (task.nodeName.toLowerCase().includes("process")) {
            let partNode = participants.find(p => p.getAttribute("processRef") === taskId);
            if (partNode && partNode.getAttribute("id") === tarefaBaseId) isSameAsBase = true;
        }
        if (isSameAsBase) continue; 
        
        const formAttributes = task.getElementsByTagName("bpmnsnk:formExtensionAttribute");
        let mestreFormNode = null;
        let targetFormNode = null;
        
        for(let k=0; k<formAttributes.length; k++){ 
            if(formAttributes[k].getAttribute("typeExtension") === "form") { 
                mestreFormNode = formAttributes[k];
            } 
            if(formAttributes[k].getAttribute("name") === tabelaBaseReal) { 
                targetFormNode = formAttributes[k];
            } 
        }
        
        if(isDetalhe) {
            if(!mestreFormNode) continue;
            if(!targetFormNode && baseTableNode) {
                let instanciaForm = Array.from(mestreFormNode.children).find(n => n.nodeName === "bpmnsnk:instanciaForm");
                if (!instanciaForm) { 
                    instanciaForm = xmlDoc.createElement("bpmnsnk:instanciaForm");
                    mestreFormNode.appendChild(instanciaForm); 
                }
                targetFormNode = baseTableNode.cloneNode(false);
                targetFormNode.setAttribute("utilizaTarefa", "S");
                instanciaForm.appendChild(targetFormNode); 
                contTabelasCriadas++;
            }
        }
        
        if(!targetFormNode) continue;
        contTarefasModificadas++;

        if(targetFormNode.getAttribute("typeExtension") === "details" && targetFormNode.getAttribute("utilizaTarefa") !== "S") {
            targetFormNode.setAttribute("utilizaTarefa", "S");
        }
        
        camposBase.forEach(campoBaseInfo => {
            const nomeCampo = campoBaseInfo.nomeCampo; 
            const ordemCorreta = campoBaseInfo.ordem;
            let targetFieldNode = null; 
            const childNodes = targetFormNode.children;
            
            for(let j=0; j<childNodes.length; j++){ 
                if(childNodes[j].nodeName === "bpmnsnk:fieldProperty" && childNodes[j].getAttribute("nome") === nomeCampo) { 
                    targetFieldNode = childNodes[j]; 
                    break; 
                } 
            }
            
            if(targetFieldNode) { 
                targetFieldNode.setAttribute("ordem", ordemCorreta); 
                if (targetFieldNode.getAttribute("somenteLeitura") === "N") {
                    const oldProps = Array.from(targetFieldNode.children).filter(n => n.nodeName === "bpmnsnk:property"); 
                    oldProps.forEach(p => targetFieldNode.removeChild(p));
                    const baseProps = Array.from(campoBaseInfo.nodeRef.children).filter(n => n.nodeName === "bpmnsnk:property");
                    baseProps.forEach(p => targetFieldNode.appendChild(p.cloneNode(true)));
                }
            } else {
                targetFieldNode = campoBaseInfo.nodeRef.cloneNode(true);
                targetFieldNode.setAttribute("ordem", ordemCorreta); 
                targetFieldNode.setAttribute("visivel", "N"); 
                targetFieldNode.setAttribute("somenteLeitura", "N"); 
                targetFieldNode.setAttribute("obrigatorio", "N");
                
                let instanciaForm = Array.from(targetFormNode.children).find(n => n.nodeName === "bpmnsnk:instanciaForm");
                if(instanciaForm) { 
                    targetFormNode.insertBefore(targetFieldNode, instanciaForm);
                } else { 
                    targetFormNode.appendChild(targetFieldNode);
                }
                contCamposAdicionados++;
            }
        });
    }

    await AppModal.alert(
        `🚀 Replicação concluída!\n\n` +
        `• Etapas afetadas: ${contTarefasModificadas}\n` +
        `• Tabelas Detalhe auto-criadas: ${contTabelasCriadas}\n` +
        `• Novos campos adicionados: ${contCamposAdicionados}`, 
        "Sucesso na Replicação"
    );
    window.refreshStudioContext(); 
};

// 🟢 Listener da Sincronização DNA Expandido
document.getElementById('btnGlobalSyncMetadata').addEventListener('click', async function() {
    if (!metadadosSankhya || metadadosSankhya.size === 0) {
        await AppModal.alert("Você precisa importar o Dicionário de Dados antes de sincronizar!", "Aviso");
        return;
    }

    const confirmou = await AppModal.confirm("⚠️ SINCRONIZAÇÃO DNA\n\nIsso injetará todos os campos em todas as tarefas (incluindo a Abertura do Formulário).\n\nDeseja continuar?");
    if (!confirmou) return;

    // Busca expandida [cite: 293]
    const allNodes = Array.from(xmlDoc.getElementsByTagName("*"));
    const targetContainers = allNodes.filter(n => {
        const tag = (n.localName || n.nodeName).toLowerCase();
        return tag === "usertask" || tag === "task" || tag === "process";
    });

    let totalCampos = 0;
    let totalDetalhes = 0;
    let tarefasProcessadas = 0;

    targetContainers.forEach(task => {
        const formAttributes = Array.from(task.getElementsByTagName("*")).filter(n => {
            return (n.localName || n.nodeName).toLowerCase() === "formextensionattribute";
        });
        
        const masterNode = formAttributes.find(f => f.getAttribute("typeExtension") === "form");
        if (!masterNode) return;
        
        const masterTableName = masterNode.getAttribute("name");
        tarefasProcessadas++;

        if (metadadosSankhya.has(masterTableName)) {
            totalCampos += window.injetarCamposNoNode(masterNode, metadadosSankhya.get(masterTableName).fields);
        }

        metadadosSankhya.forEach((metaTable, tableName) => {
            if (tableName === masterTableName) return;
            
            let instanciaForm = Array.from(masterNode.children).find(n => {
                return (n.localName || n.nodeName).toLowerCase() === "instanciaform";
            });
            
            if (!instanciaForm) {
                instanciaForm = xmlDoc.createElement("bpmnsnk:instanciaForm");
                masterNode.appendChild(instanciaForm);
            }
            
            let detailNode = Array.from(instanciaForm.children).find(n => n.getAttribute("name") === tableName);
            if (!detailNode) {
                detailNode = xmlDoc.createElement("bpmnsnk:formExtensionAttribute");
                detailNode.setAttribute("name", tableName);
                detailNode.setAttribute("typeExtension", "details");
                detailNode.setAttribute("utilizaTarefa", "S");
                instanciaForm.appendChild(detailNode);
                totalDetalhes++;
            }
            totalCampos += window.injetarCamposNoNode(detailNode, metaTable.fields);
        });
    });

    await AppModal.alert(`✅ Sincronização concluída!\n\nEtapas Processadas: ${tarefasProcessadas}\nCampos Injetados: ${totalCampos}\nNovos Detalhes: ${totalDetalhes}`, "Sucesso");
    window.refreshStudioContext(); 
});

// 🟢 Listener do botão Executar Manual (ASYNC)
document.getElementById('btnReplicate').addEventListener('click', async function() { 
    const tarefaBaseName = document.getElementById('repTarefa').value; 
    const tabelaBase = document.getElementById('repTabela').value; 
    const tarefaBaseId = window.getTaskIdByName(tarefaBaseName);

    if (!tarefaBaseId || !tabelaBase || !mapTabelasCampos[tabelaBase]) { 
        await AppModal.alert("Seleção inválida! Verifique se a Tarefa e a Tabela de origem foram preenchidas corretamente.", "Atenção"); 
        return; 
    } 
    
    await window.executarReplicacaoEstrutura(tarefaBaseId, tabelaBase); 
});

// 🟢 Listener do botão Sugerir Campeã (ASYNC)
document.getElementById('btnAutoReplicate').addEventListener('click', async function() { 
    const tabelaBase = document.getElementById('repTabela').value; 
    if (!tabelaBase || !mapTabelasCampos[tabelaBase]) { 
        await AppModal.alert("Selecione uma Tabela de Origem primeiro para que eu possa analisar qual tarefa está mais completa.", "Dica"); 
        return; 
    } 
    
    let contagemPorTarefa = {}; 
    dadosExtraidos.forEach(r => { 
        if(r.tabelaFormatada === tabelaBase) { 
            contagemPorTarefa[r.tarefaId] = (contagemPorTarefa[r.tarefaId] || 0) + 1; 
        } 
    }); 
    
    let tarefaMaisCompletaId = ""; 
    let maxCampos = 0; 
    for(let tId in contagemPorTarefa) { 
        if(contagemPorTarefa[tId] > maxCampos) { 
            maxCampos = contagemPorTarefa[tId]; 
            tarefaMaisCompletaId = tId; 
        } 
    } 
    
    if(tarefaMaisCompletaId) { 
        const nomeTarefaCompleta = mapTarefas.get(tarefaMaisCompletaId);
        document.getElementById('repTarefa').value = nomeTarefaCompleta; 
        
        await AppModal.alert(
            `✨ Encontrei a melhor candidata!\n\nA tarefa "${nomeTarefaCompleta}" possui ${maxCampos} campos mapeados.\n\nEla foi selecionada como origem automaticamente.`, 
            "Análise Concluída"
        ); 
    } else { 
        await AppModal.alert("Não encontrei nenhum campo para essa tabela no XML carregado.", "Erro de Dados");
    } 
});

// 🟢 Função auxiliar para injetar campos
// 🟢 Função auxiliar para injetar campos (BUSCA ROBUSTA)
window.injetarCamposNoNode = function(formNode, camposMeta) {
    let adicionados = 0;
    
    // Busca ignorando namespaces (bpmnsnk:)
    const camposAtuaisNodes = Array.from(formNode.children).filter(n => {
        return (n.localName || n.nodeName).toLowerCase() === "fieldproperty";
    });
    
    const blacklist = ["IDINSTTAR", "IDINSTPRN", "CODREGISTRO"];
    let maxOrdem = 0;
    
    camposAtuaisNodes.forEach(n => {
        let ord = parseInt(n.getAttribute("ordem"));
        if (!isNaN(ord) && ord > maxOrdem) maxOrdem = ord;
    });

    camposMeta.forEach(meta => {
        if (blacklist.includes(meta.name.toUpperCase())) return;
        const campoExistente = camposAtuaisNodes.find(n => n.getAttribute("nome") === meta.name);
        
        if (!campoExistente) {
            maxOrdem++;
            const novoCampo = xmlDoc.createElement("bpmnsnk:fieldProperty");
            novoCampo.setAttribute("nome", meta.name);
            novoCampo.setAttribute("descricao", meta.description || meta.name);
            novoCampo.setAttribute("nomeAba", "Geral"); // 🟢 Garante que não fique órfão
            novoCampo.setAttribute("ordem", maxOrdem.toString());
            novoCampo.setAttribute("visivel", "N"); 
            novoCampo.setAttribute("somenteLeitura", "N");
            novoCampo.setAttribute("obrigatorio", "N");
            
            const instanciaForm = Array.from(formNode.children).find(n => {
                return (n.localName || n.nodeName).toLowerCase() === "instanciaform";
            });
            
            if (instanciaForm) {
                formNode.insertBefore(novoCampo, instanciaForm);
            } else {
                formNode.appendChild(novoCampo);
            }
            adicionados++;
        }
    });
    return adicionados;
};

// 🟢 Listener da Sincronização DNA Expandido e Robusto
document.getElementById('btnGlobalSyncMetadata').addEventListener('click', async function() {
    if (!metadadosSankhya || metadadosSankhya.size === 0) {
        await AppModal.alert("Você precisa importar o Dicionário de Dados antes de sincronizar!", "Aviso");
        return;
    }

    const confirmou = await AppModal.confirm("⚠️ SINCRONIZAÇÃO DNA\n\nIsso injetará todos os campos em todas as tarefas (incluindo a Abertura do Formulário).\n\nDeseja continuar?");
    if (!confirmou) return;

    // 🟢 Busca expandida e independente de namespace
    const allNodes = Array.from(xmlDoc.getElementsByTagName("*"));
    const targetContainers = allNodes.filter(n => {
        const tag = (n.localName || n.nodeName).toLowerCase();
        return tag === "usertask" || tag === "task" || tag === "process";
    });

    let totalCampos = 0;
    let totalDetalhes = 0;
    let tarefasProcessadas = 0;

    targetContainers.forEach(task => {
        const formAttributes = Array.from(task.getElementsByTagName("*")).filter(n => {
            return (n.localName || n.nodeName).toLowerCase() === "formextensionattribute";
        });
        
        const masterNode = formAttributes.find(f => f.getAttribute("typeExtension") === "form");
        if (!masterNode) return;
        
        const masterTableName = masterNode.getAttribute("name");
        tarefasProcessadas++;

        if (metadadosSankhya.has(masterTableName)) {
            totalCampos += window.injetarCamposNoNode(masterNode, metadadosSankhya.get(masterTableName).fields);
        }

        metadadosSankhya.forEach((metaTable, tableName) => {
            if (tableName === masterTableName) return;
            
            let instanciaForm = Array.from(masterNode.children).find(n => {
                return (n.localName || n.nodeName).toLowerCase() === "instanciaform";
            });
            
            if (!instanciaForm) {
                instanciaForm = xmlDoc.createElement("bpmnsnk:instanciaForm");
                masterNode.appendChild(instanciaForm);
            }
            
            let detailNode = Array.from(instanciaForm.children).find(n => n.getAttribute("name") === tableName);
            if (!detailNode) {
                detailNode = xmlDoc.createElement("bpmnsnk:formExtensionAttribute");
                detailNode.setAttribute("name", tableName);
                detailNode.setAttribute("typeExtension", "details");
                detailNode.setAttribute("utilizaTarefa", "S");
                instanciaForm.appendChild(detailNode);
                totalDetalhes++;
            }
            totalCampos += window.injetarCamposNoNode(detailNode, metaTable.fields);
        });
    });

    // 🟢 Alerta com as métricas corretas
    await AppModal.alert(`✅ Sincronização concluída!\n\nEtapas Processadas: ${tarefasProcessadas}\nCampos Injetados: ${totalCampos}\nNovos Detalhes: ${totalDetalhes}`, "Sucesso");
    window.refreshStudioContext(); 
});
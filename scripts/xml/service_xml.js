window.extractServiceXML = function(doc) {
    const elements = doc.getElementsByTagName("*");
    
    for (let i = 0; i < elements.length; i++) {
        let sTask = elements[i];
        let tag = (sTask.localName || sTask.nodeName).toLowerCase();
        
        if (tag === "servicetask") {
            const sTaskId = sTask.getAttribute("id");
            if (!sTaskId) continue;
            const sTaskName = sTask.getAttribute("name") || sTaskId;
            window.mapTarefas.set(sTaskId, sTaskName);
            
            let extNode = null;
            let extElementsNode = null;
            const childElements = sTask.getElementsByTagName("*");
            
            // Busca os nodes internos ignorando namespaces
            for (let j = 0; j < childElements.length; j++) {
                let cTag = (childElements[j].localName || childElements[j].nodeName).toLowerCase();
                if (cTag === "servicetaskextension") extNode = childElements[j];
                if (cTag === "extensionelements") extElementsNode = childElements[j];
            }

            if (!extNode) {
                if (!extElementsNode) {
                    extElementsNode = doc.createElement("bpmn:extensionElements");
                    sTask.appendChild(extElementsNode);
                }
                extNode = doc.createElement("bpmnsnk:serviceTaskExtension");
                extElementsNode.appendChild(extNode);
            }

            let eventosArr = [];
            if (extNode.hasAttribute("script")) eventosArr.push("script");
            if (extNode.hasAttribute("classeJava")) eventosArr.push("java");
            if (extNode.hasAttribute("codigoSql") || extNode.hasAttribute("sql")) eventosArr.push("sql");
            if (eventosArr.length === 0) eventosArr.push("Ação Vazia");

            window.dadosExtraidos.push({
                id: `serviceTask-${sTaskId}`, 
                tarefaId: sTaskId, 
                tarefa: sTaskName, 
                tipo: "Service Task", 
                formulario: "Configuração de Serviço", 
                tabelaFormatada: "[Service Task]",
                ordem: "1", 
                nomeCampo: "Regras de Execução", 
                descricao: "Script Service Task",
                abaOriginal: "Geral", 
                visivel: "S", 
                somenteLeitura: "N", 
                obrigatorio: "N", 
                eventosLista: eventosArr.join(", "), 
                nodeRef: extNode
            });
        }
    }
};
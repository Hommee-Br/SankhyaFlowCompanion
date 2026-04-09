window.extractEntryXML = function(doc) {
    const elements = doc.getElementsByTagName("*");
    
    for (let i = 0; i < elements.length; i++) {
        let part = elements[i];
        let tag = (part.localName || part.nodeName).toLowerCase();
        
        if (tag === "participant") {
            const partId = part.getAttribute("id");
            if (!partId) continue;
            const processRef = part.getAttribute("processRef");
            window.mapTarefas.set(partId, "Abertura formulário");

            if (typeof window.extrairForms === 'function') window.extrairForms(part, partId, "Abertura formulário");

            if (processRef) {
                let procNode = null;
                for (let j = 0; j < elements.length; j++) {
                    let pTag = (elements[j].localName || elements[j].nodeName).toLowerCase();
                    if (pTag === "process" && elements[j].getAttribute("id") === processRef) {
                        procNode = elements[j];
                        break;
                    }
                }

                if (procNode) {
                    window.extrairForms(procNode, partId, "Abertura formulário");
                    const pChilds = procNode.getElementsByTagName("*");
                    for (let k = 0; k < pChilds.length; k++) {
                        let sTag = (pChilds[k].localName || pChilds[k].nodeName).toLowerCase();
                        if (sTag === "startevent") {
                            window.extrairForms(pChilds[k], partId, "Abertura formulário");
                            if(!window.flowMapBPMN[partId]) window.flowMapBPMN[partId] = [];
                            window.flowMapBPMN[partId].push({ targetId: pChilds[k].getAttribute("id"), name: "Iniciar" });
                        }
                    }
                }
            }
        }
    }
};
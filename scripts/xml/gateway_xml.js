// scripts/xml/gateway_xml.js

window.extractGatewaysAndFlows = function(doc) {
    // Reset global dos mapas
    window.nodeMapBPMN = {};
    window.flowMapBPMN = {};

    // Pegamos absolutamente tudo que tem um ID
    const allElements = doc.querySelectorAll('[id]');
    
    allElements.forEach(el => {
        const tag = el.nodeName.toLowerCase();
        const id = el.getAttribute("id");
        const name = el.getAttribute("name") || id;

        // Ignora elementos visuais do BPMN-DI
        if (tag.includes("bpmndi")) return;

        // 🟢 Identifica Linhas de Fluxo (Setas)
        if (tag.includes("sequenceflow")) {
            const src = el.getAttribute("sourceRef");
            const tgt = el.getAttribute("targetRef");
            if (src && tgt) {
                if (!window.flowMapBPMN[src]) window.flowMapBPMN[src] = [];
                window.flowMapBPMN[src].push({ 
                    id: id, 
                    targetId: tgt, 
                    name: name 
                });
            }
        } 
        // 🟢 Identifica Nós (Tarefas, Gateways, Eventos)
        else {
            window.nodeMapBPMN[id] = { 
                type: tag, 
                name: tag.includes("participant") ? "Início do Processo" : name 
            };
        }
    });

    window.logger.info(`🗺️ Mapeamento Concluído: ${Object.keys(window.nodeMapBPMN).length} nós e ${Object.keys(window.flowMapBPMN).length} fluxos.`);
};
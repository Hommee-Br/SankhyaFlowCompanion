// scripts/flow/flow-engine.js

class FlowEngine {
    constructor(appState) {
        this.state = appState;
    }

    mapearFluxo(doc) {
		if (window.logger) window.logger.info("Engenharia de Fluxo: Calculando árvore de tarefas...");
		let orderList = [];
		const elements = doc.getElementsByTagName("*");
		let flowMap = {}; 
		
		// 1. Mapeia conexões (Case-insensitive) [cite: 381, 382]
		for (let i = 0; i < elements.length; i++) {
			let el = elements[i];
			let tag = (el.localName || el.nodeName).toLowerCase();
			if (tag === "sequenceflow") {
				let src = el.getAttribute("sourceRef"), tgt = el.getAttribute("targetRef");
				if(src && tgt) {
					if(!flowMap[src]) flowMap[src] = []; 
					flowMap[src].push(tgt);
				}
			}
		}
		
		let visited = new Set();
		const traverse = (nodeId) => {
			if(!nodeId || visited.has(nodeId)) return;
			visited.add(nodeId);
			
			if(this.state.mapTarefas.has(nodeId)) {
				if (!orderList.find(t => t.id === nodeId)) {
					orderList.push({id: nodeId, name: this.state.mapTarefas.get(nodeId)});
				}
			}
			if(flowMap[nodeId]) flowMap[nodeId].forEach(tgt => traverse(tgt));
		};

		// 2. Procura pontos de entrada (Considerando participantes e eventos de início) [cite: 387]
		for (let i = 0; i < elements.length; i++) {
			let tag = (elements[i].localName || elements[i].nodeName).toLowerCase();
			if (tag.includes("participant") || tag.includes("startevent")) {
				traverse(elements[i].getAttribute("id"));
			}
		}

		// 3. Fallback: Se a árvore falhou, adiciona todas as tarefas conhecidas [cite: 786, 792]
		if (orderList.length === 0) {
			if (window.logger) window.logger.warn("Aviso: Árvore de fluxo vazia. Usando modo de lista simples.");
			for (let [id, name] of this.state.mapTarefas.entries()) {
				orderList.push({ id, name });
			}
		}

		if (window.logger) window.logger.info(`Sucesso: ${orderList.length} tarefas mapeadas.`);
		return orderList;
	}

    getNextTasks(taskId) {
        let results = [], visitados = new Set();
        const buscar = (idAtual) => {
            if (visitados.has(idAtual)) return;
            visitados.add(idAtual);
            const fluxos = this.state.flowMapBPMN[idAtual] || [];
            const idPadraoXml = this.state.xmlDoc?.querySelector(`[id="${idAtual}"]`)?.getAttribute("default");

            fluxos.forEach(f => {
                const destino = this.state.nodeMapBPMN[f.targetId];
                if (!destino) return;
                const ehPadrao = (f.id && idPadraoXml && f.id === idPadraoXml);

                if (this.state.mapTarefas.has(f.targetId)) {
                    results.push({ taskId: f.targetId, taskName: destino.name, condition: f.name || "", flowId: f.id, isDefault: ehPadrao });
                } else if (destino.type.includes("endevent")) {
                    results.push({ taskId: f.targetId, taskName: "Fim do Processo", condition: f.name || "", flowId: f.id, isEnd: true, isDefault: ehPadrao });
                } else buscar(f.targetId);
            });
        };
        buscar(taskId);
        return results;
    }
}
// scripts/flow/flow-actions.js

class FlowActions {
    constructor(appState) {
        this.state = appState;
    }

    async editarRota(flowId) {
        const node = this.state.xmlDoc.querySelector(`[id="${flowId}"]`);
        const source = this.state.xmlDoc.querySelector(`[id="${node.getAttribute("sourceRef")}"]`);
        const isGateway = source?.nodeName.toLowerCase().includes("gateway");
        
        const ext = node.getElementsByTagName("bpmn:extensionElements")[0];
        const snkExt = ext?.getElementsByTagName("bpmnsnk:sequenceFlowExtension")[0];
        const ruleText = snkExt ? RuleTranslator.traduzirRegraSankhya(snkExt.textContent || "") : "";

        const result = await AppModal.configurarRota({
            name: node.getAttribute("name") || "",
            isDefault: source?.getAttribute("default") === flowId,
            expression: node.getElementsByTagName("bpmn:conditionExpression")[0]?.textContent || "",
            isGateway, hasSankhyaRule: !!snkExt, sankhyaRuleText: ruleText
        });

        if (result) {
            node.setAttribute("name", result.name);
            if (isGateway) this._applyGatewayLogic(node, source, result);
            if (window.renderFormPreview) window.renderFormPreview(false);
            this._syncDiagram();
        }
    }

    _applyGatewayLogic(node, source, res) {
        if (res.isDefault) {
            source.setAttribute("default", node.getAttribute("id"));
            const exp = node.getElementsByTagName("bpmn:conditionExpression")[0];
            if (exp) node.removeChild(exp);
        } else {
            if (source.getAttribute("default") === node.getAttribute("id")) source.removeAttribute("default");
            let exp = node.getElementsByTagName("bpmn:conditionExpression")[0];
            if (res.expression) {
                if (!exp) {
                    exp = this.state.xmlDoc.createElement("bpmn:conditionExpression");
                    exp.setAttribute("xsi:type", "bpmn:tFormalExpression");
                    node.appendChild(exp);
                }
                exp.setAttribute("language", "javascript");
                exp.textContent = res.expression;
            }
        }
    }

    _syncDiagram() {
        const xml = new XMLSerializer().serializeToString(this.state.xmlDoc);
        this.state.bpmnViewer.importXML(xml);
    }
}
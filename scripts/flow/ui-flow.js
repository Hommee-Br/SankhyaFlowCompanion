// scripts/flow/ui-flow.js

class FlowUI {
    constructor(appState, engine) {
        this.state = appState;
        this.engine = engine;
    }

    init() {
        this.state.eventBus.on('element.click', (e) => {
            const id = e.element.businessObject.id;
            if (this.state.mapTarefas.has(id)) {
                document.getElementById('toggleFormPreview').click(); 
                const sel = document.getElementById('previewTarefaSelect');
                sel.value = id;
                if(window.renderFormPreview) window.renderFormPreview(true);
            }
        });
    }
    
    advancePath(taskId, taskName, condition) {
        this.state.flowPathHistory.push({ taskId, taskName, condition });
        this._sincronizarInterface(taskId);
    }

    jumpToHistoryStep(index, taskId) {
        this.state.flowPathHistory = this.state.flowPathHistory.slice(0, index + 1);
        this._sincronizarInterface(taskId);
    }
    
    resetHistory(taskId) {
        const taskName = this.state.mapTarefas.get(taskId) || taskId;
        this.state.flowPathHistory = [{ taskId, taskName, condition: '' }];
    }

    render(taskId) {
        const breadcrumbEl = document.getElementById('flowBreadcrumb');
        const nextStepsEl = document.getElementById('flowNextSteps') || this._createNextStepsContainer();
        if (!breadcrumbEl) return;

        // Render Breadcrumb
        let hist = `<span style="color:#D946EF; font-weight:bold;">📍 Caminho:</span> `;
        this.state.flowPathHistory.forEach((step, i) => {
            hist += (i > 0 ? ` <span class="flow-arrow">➔</span> ` : "") + 
                    `<div class="flow-history-item ${i === this.state.flowPathHistory.length-1 ? 'active' : ''}" onclick="window.AppFlow.jump(${i}, '${step.taskId}')">${step.taskName}</div>`;
        });
        breadcrumbEl.innerHTML = hist;

        // Render Rotas
        const steps = this.engine.getNextTasks(taskId);
        let nHtml = `<span style="color:#60A5FA; font-weight:bold; font-size:12px; margin-right: 10px;">Tracks:</span>`;
        
        // 🟢 V1.9: Distingue "Fim Real" de "Dead End (Sem rotas)"
        if (steps.length === 0) {
            const nodeBPMN = this.state.nodeMapBPMN ? this.state.nodeMapBPMN[taskId] : null;
            const isEndEvent = nodeBPMN && nodeBPMN.type.includes('endevent');

            if (isEndEvent) {
                nHtml += `
                    <div style="background: rgba(16, 185, 129, 0.1); border: 1px dashed #10B981; border-radius: 6px; padding: 6px 12px; display: inline-flex; align-items: center; gap: 8px;">
                        <span style="font-size: 16px;">🏁</span>
                        <div style="display: flex; flex-direction: column;">
                            <span style="color:#10B981; font-size: 12px; font-weight: bold;">Processo Concluído</span>
                            <span style="color:#A7F3D0; font-size: 10px;">Este é o ponto final do fluxo.</span>
                        </div>
                    </div>`;
            } else {
                nHtml += `
                    <div style="background: rgba(239, 68, 68, 0.1); border: 1px dashed #EF4444; border-radius: 6px; padding: 6px 12px; display: inline-flex; align-items: center; gap: 8px;">
                        <span style="font-size: 16px;">🛑</span>
                        <div style="display: flex; flex-direction: column;">
                            <span style="color:#EF4444; font-size: 12px; font-weight: bold;">Tarefa "Dead End"</span>
                            <span style="color:#FCA5A5; font-size: 10px;">Nenhuma rota de saída configurada!</span>
                        </div>
                    </div>`;
            }
        } else {
            steps.forEach(s => {
                const color = s.isEnd ? "#EF4444" : "#8B5CF6";
                const border = s.isDefault ? '#F59E0B' : color;
                nHtml += `
                    <div class="next-step-container">
                        <button class="next-step-btn" onclick="window.AppFlow.advance('${s.taskId}', '${s.taskName}', '${s.condition}')" style="border-color:${border}">
                            <span class="next-step-cond">🔸 ${s.condition || "Sem Nome"}</span>
                            <span class="next-step-name">➔ ${s.taskName}</span>
                        </button>
                        <button class="btn-mini" onclick="window.AppFlow.editarRota('${s.flowId}')" style="border-color:${color}; color:${color}">⚙️</button>
                    </div>`;
            });
        }
        nextStepsEl.innerHTML = nHtml;
    }
    
    _sincronizarInterface(taskId) {
        const sel = document.getElementById('previewTarefaSelect');
        if (sel) {
            sel.value = taskId;
            if (window.renderFormPreview) window.renderFormPreview(false);
        }
        this.render(taskId);
    }

    _createNextStepsContainer() {
        const div = document.createElement('div');
        div.id = "flowNextSteps"; div.className = "flow-next-steps";
        document.querySelector('.preview-header').appendChild(div);
        return div;
    }
}
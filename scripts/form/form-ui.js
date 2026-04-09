// scripts/form/form-ui.js

class FormUI {
    constructor(appState) {
        this.state = appState;
    }

    _getSafeHtml(c, isDetalhe) {
        if (typeof window.criarHTMLDoCard !== 'function') return "";
        const result = window.criarHTMLDoCard(c, isDetalhe);
        if (!result) return ""; 
        if (typeof result === 'string') return result; 
        if (result.outerHTML) return result.outerHTML; 
        return "";
    }

    renderPreview(isReset = true) {
        if (window.logger) window.logger.group("📱 Operário UI: Renderizando Preview");

        const selectTarefa = document.getElementById('previewTarefaSelect');
        let tarefaAtualId = null;
        let tarefaAtualName = "";

        // 🟢 V1.9: Intercepta o Evento de Fim via histórico de navegação
        if (this.state.flowPathHistory && this.state.flowPathHistory.length > 0) {
            const lastStep = this.state.flowPathHistory[this.state.flowPathHistory.length - 1];
            const nodeInfo = this.state.nodeMapBPMN ? this.state.nodeMapBPMN[lastStep.taskId] : null;
            if (nodeInfo && nodeInfo.type.includes('endevent')) {
                tarefaAtualId = lastStep.taskId;
                tarefaAtualName = lastStep.taskName;
                if(selectTarefa) selectTarefa.value = ""; // Remove o foco visual do Dropdown
            }
        }

        // Se não for um evento final, pega normalmente do dropdown
        if (!tarefaAtualId) {
            if (!selectTarefa || selectTarefa.selectedIndex === -1) {
                if (window.logger) window.logger.groupEnd();
                return;
            }
            const selectOption = selectTarefa.options[selectTarefa.selectedIndex];
            tarefaAtualId = selectOption.getAttribute('data-task-id');
        }

        if (!tarefaAtualId) return;

        const nodeBPMN = this.state.nodeMapBPMN ? this.state.nodeMapBPMN[tarefaAtualId] : null;
        const isEndEvent = nodeBPMN && nodeBPMN.type.includes('endevent');

        // Sincroniza o Histórico
        if (window.AppFlow) {
            if ((isReset && !isEndEvent) || this.state.flowPathHistory.length === 0) {
                window.AppFlow.resetHistory(tarefaAtualId);
            }
            window.AppFlow.render(tarefaAtualId);
        }

        const mainArea = document.getElementById('mainFieldsArea');
        const headerHTML = document.getElementById('mockTabsHeader');
        const contentArea = document.getElementById('mockTabsContentArea');

        if (!mainArea || !headerHTML || !contentArea) return;

        // 🟢 V1.9: TELA DE FIM DO PROCESSO
        if (isEndEvent) {
            mainArea.style.display = "block";
            mainArea.className = "mock-tab-content active";
            mainArea.innerHTML = `
                <div style="background: #0A1128; border: 2px solid #10B981; padding: 50px; border-radius: 8px; text-align: center; margin-top: 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.15);">
                    <div style="font-size: 60px; margin-bottom: 20px; text-shadow: 0 0 20px rgba(16, 185, 129, 0.5);">🏁</div>
                    <h3 style="color: #10B981; margin-top: 0; font-size: 26px;">Processo Encerrado</h3>
                    <p style="color: #94A3B8; font-size: 15px; max-width: 500px; margin: 10px auto 0;">O fluxo atingiu o Evento de Fim. Não há mais etapas ou formulários a serem preenchidos.</p>
                </div>
            `;
            headerHTML.innerHTML = "";
            contentArea.innerHTML = "";
            if (window.logger) window.logger.groupEnd();
            return;
        }

        const camposDaTarefa = this.state.dadosExtraidos.filter(r => r.tarefaId === tarefaAtualId);
        const servicos = camposDaTarefa.filter(r => r.tipo === "Service Task");
        if (servicos.length > 0) {
            this._renderizarServiceTask(servicos[0], mainArea, headerHTML, contentArea);
            if (window.logger) window.logger.groupEnd();
            return;
        }

        // --- MANUTENÇÃO DE ABAS ---
        let activeRootAba = sessionStorage.getItem('tempAbaRoot') || null;
        sessionStorage.removeItem('tempAbaRoot');
        if (!activeRootAba) {
            let activeRootTabEl = document.querySelector('#mockTabsHeader > .mock-tab.active');
            if (activeRootTabEl) activeRootAba = activeRootTabEl.getAttribute('data-aba');
        }

        let activeNestedAbas = {};
        document.querySelectorAll('[id^="nested-header-"]').forEach(header => {
            let formName = header.id.replace('nested-header-', '');
            let activeNested = header.querySelector('.mock-tab.active');
            let cachedNested = sessionStorage.getItem('tempAbaNested_' + formName);
            if (cachedNested) {
                activeNestedAbas[formName] = cachedNested;
                sessionStorage.removeItem('tempAbaNested_' + formName);
            } else if (activeNested) {
                activeNestedAbas[formName] = activeNested.getAttribute('data-det-aba');
            }
        });

        const mestres = camposDaTarefa.filter(r => r.tipo === "Mestre").sort((a,b) => (parseInt(a.ordem)||999) - (parseInt(b.ordem)||999));
        const detalhes = camposDaTarefa.filter(r => r.tipo === "Detalhe").sort((a,b) => (parseInt(a.ordem)||999) - (parseInt(b.ordem)||999));

        const mainFields = mestres.filter(m => m.abaOriginal === '__main');
        const tabFields = mestres.filter(m => m.abaOriginal !== '__main');

        const chkHideGhosts = document.getElementById('chkHideGhostFields');
        const isLivePreview = chkHideGhosts && chkHideGhosts.checked;

        let htmlMain = "";
        mainFields.forEach(c => { htmlMain += this._getSafeHtml(c, false); });

        if (htmlMain === "") {
            mainArea.style.display = "none";
        } else {
            mainArea.style.display = "grid";
            mainArea.className = "mock-tab-content active mestre-sortable-area";
            mainArea.innerHTML = htmlMain;
        }

        let abasNoXmlMestre = tabFields.map(m => m.abaOriginal);
        let abasCustomizadas = this.state.abasCustomizadasManuais["Mestre"] || new Set();
        let abasUnicasMestre = [...new Set([...abasNoXmlMestre, ...abasCustomizadas])];

        let finalHeaderHtml = "";
        let finalContentHtml = "";

        abasUnicasMestre.forEach((aba) => {
            let htmlCamposAba = "";
            const camposDestaAba = tabFields.filter(m => m.abaOriginal === aba);
            camposDestaAba.forEach(c => { htmlCamposAba += this._getSafeHtml(c, false); });

            if (isLivePreview && htmlCamposAba.trim() === "") return;

            finalHeaderHtml += `<div class="mock-tab root-mestre-tab" data-aba="${aba}" onclick="window.switchRootTab('${aba}')" ondragover="window.handleDragOver(event)" ondragleave="window.handleDragLeaveTab(event)" ondrop="window.handleDropToTab(event, '${aba}', 'Mestre')">${aba}</div>`;
            finalContentHtml += `<div id="mock-pane-${aba.replace(/\s+/g, '')}" class="mock-tab-content root-pane mestre-sortable-area" data-aba="${aba}">${htmlCamposAba}</div>`;
        });
        
        if (!isLivePreview) finalHeaderHtml += `<button class="btn-add-tab" onclick="window.criarNovaAba('Mestre')">+ Nova Aba</button>`;

        const tabsDetalhe = [...new Set(detalhes.map(d => d.formulario))];
        tabsDetalhe.forEach(formDetalhe => {
            const camposDet = detalhes.filter(d => d.formulario === formDetalhe);
            const detMain = camposDet.filter(c => c.abaOriginal === '__main');
            const detTabs = camposDet.filter(c => c.abaOriginal !== '__main');

            if (!this.state.abasCustomizadasManuais[formDetalhe]) this.state.abasCustomizadasManuais[formDetalhe] = new Set();
            let abasDetUnicas = [...new Set([...detTabs.map(m => m.abaOriginal), ...this.state.abasCustomizadasManuais[formDetalhe]])];

            let htmlDetMain = "";
            detMain.forEach(c => htmlDetMain += this._getSafeHtml(c, true));

            let nestedTabsHeader = "";
            let nestedTabsContent = "";
            let temConteudoNoDetalhe = htmlDetMain.trim() !== "";

            abasDetUnicas.forEach(aba => {
                let fieldsThisAba = detTabs.filter(c => c.abaOriginal === aba);
                let htmlFields = fieldsThisAba.map(c => this._getSafeHtml(c, true)).join('');

                if (isLivePreview && htmlFields.trim() === "") return;

                temConteudoNoDetalhe = true;
                nestedTabsHeader += `<div class="mock-tab" data-det-aba="${aba}" onclick="window.switchNestedTab('${formDetalhe}', '${aba}')" ondragover="window.handleDragOver(event)" ondragleave="window.handleDragLeaveTab(event)" ondrop="window.handleDropToTab(event, '${aba}', '${formDetalhe}')" style="border-bottom: 2px solid transparent;">${aba}</div>`;
                nestedTabsContent += `<div id="pane-${formDetalhe}-${aba.replace(/\s+/g, '')}" class="mock-tab-content detalhe-sortable-area" data-detalhe-form="${formDetalhe}" data-aba="${aba}">${htmlFields}</div>`;
            });
            
            if (isLivePreview && !temConteudoNoDetalhe) return;

            finalHeaderHtml += `<div class="mock-tab detail-root-tab" data-aba="detalhe_root_${formDetalhe}" onclick="window.switchRootTab('detalhe_root_${formDetalhe}', true)"><span style="font-size:14px;">📄</span> Sub-rel: ${formDetalhe}</div>`;
            if (!isLivePreview) nestedTabsHeader += `<button class="btn-add-tab" onclick="window.criarNovaAba('${formDetalhe}')" style="border-color:#D946EF; color:#D946EF;">+ Aba (Detalhe)</button>`;

            finalContentHtml += `
                <div id="mock-pane-detalhe_root_${formDetalhe}" class="root-pane" style="display:none; background: #0A1128; border: 1px solid #4c1d95; border-radius: 6px; padding: 15px; margin-top: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">
                    <h4 style="margin-top:0; color:#D946EF; margin-bottom: 15px; border-bottom: 1px dashed #4c1d95; padding-bottom: 5px;">Ambiente Isolado do Sub-relatório</h4>
                    <div class="mock-tab-content active detalhe-sortable-area" data-detalhe-form="${formDetalhe}" data-aba="__main" style="min-height: 40px; margin-bottom: 20px;">${htmlDetMain}</div>
                    <div class="mock-tabs" id="nested-header-${formDetalhe}" style="border-bottom-color: #4c1d95;">${nestedTabsHeader}</div>
                    <div id="nested-content-${formDetalhe}">${nestedTabsContent}</div>
                </div>`;
        });

        headerHTML.innerHTML = finalHeaderHtml;
        contentArea.innerHTML = finalContentHtml;

        if (activeRootAba && document.querySelector(`#mockTabsHeader > .mock-tab[data-aba="${activeRootAba}"]`)) {
            window.switchRootTab(activeRootAba, activeRootAba.startsWith('detalhe_root_'));
        } else {
            let firstTab = document.querySelector('#mockTabsHeader > .mock-tab:not(.btn-add-tab)');
            if (firstTab) window.switchRootTab(firstTab.getAttribute('data-aba'), firstTab.classList.contains('detail-root-tab'));
        }

        for (let formName in activeNestedAbas) {
            if (window.switchNestedTab) window.switchNestedTab(formName, activeNestedAbas[formName]);
        }

        setTimeout(() => {
            if (typeof Sortable === 'undefined') return;
            document.querySelectorAll('.mestre-sortable-area').forEach(container => {
                new Sortable(container, { group: { name: 'mestre', put: ['mestre'] }, animation: 150, draggable: ".mock-field", ghostClass: "dragging", onStart: function (evt) { window.draggedId = evt.item.getAttribute('data-id'); }, onEnd: function (evt) { if(window.handleSortableEnd) window.handleSortableEnd(evt); } });
            });
            document.querySelectorAll('.detalhe-sortable-area').forEach(container => {
                const detForm = container.getAttribute('data-detalhe-form');
                new Sortable(container, { group: { name: 'detalhe-' + detForm, put: ['detalhe-' + detForm] }, animation: 150, draggable: ".mock-field", ghostClass: "dragging", onStart: function (evt) { window.draggedId = evt.item.getAttribute('data-id'); }, onEnd: function (evt) { if(window.handleSortableEnd) window.handleSortableEnd(evt); } });
            });
        }, 50);

        if (window.logger) window.logger.groupEnd();
    }

    _renderizarServiceTask(sTask, mainArea, headerHTML, contentArea) {
        const node = sTask.nodeRef;
        const rawContent = node.getAttribute("script") || node.getAttribute("classeJava") || node.getAttribute("codigoSql") || "";
        const docRegex = /\/\*DOC:\s*([\s\S]*?)\s*\*\//;
        const match = rawContent.match(docRegex);
        const docTexto = match ? match[1].trim() : "Nenhuma documentação cadastrada para este serviço.";

        mainArea.style.display = "block";
        mainArea.className = "mock-tab-content active";
        mainArea.innerHTML = `
<div style="background: #0A1128; border: 2px dashed #059669; padding: 24px; border-radius: 8px; text-align: center;">
    <div style="font-size: 40px; margin-bottom: 10px;">⚙️</div>
    <h3 style="color: #10B981; margin: 0 0 10px; font-size: 20px;">Tarefa de Sistema (Service Task)</h3>
    <p style="color: #94A3B8; font-size: 14px; max-width: 500px; margin: 0 auto 10px;">Esta etapa executa scripts no servidor. Não possui UI visual humana.</p>
    
    <div style="background: #064E3B; border: 1px solid #059669; color: #A7F3D0; padding: 12px; border-radius: 6px; max-width: 600px; margin: 10px auto; text-align: left; font-size: 13px; line-height: 1.5; font-style: italic; position: relative;"><span style="position: absolute; top: -10px; left: 10px; background: #059669; color: #020617; font-size: 9px; font-weight: bold; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">📖 Documentação do Script</span>${docTexto.trim().replace(/\n/g, '<br>')}
    </div>

    <button class="action-btn large btn-success" style="margin: 10px auto 0; padding: 12px 24px; font-size: 15px; border: 2px solid #34D399;"
    onclick="window.abrirModalEventosSistemaPeloId('${sTask.id}')">
        <span style="font-size: 18px;">⚡</span> Editar Scripts e Detalhes
    </button>
</div>
`;
        headerHTML.innerHTML = "";
        contentArea.innerHTML = "";
    }
}
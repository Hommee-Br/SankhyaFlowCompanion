// scripts/form/form-render.js

// ==========================================
// 🔄 MOTOR DE RENDERIZAÇÃO E PREVIEW
// ==========================================
window.manualRefreshPreview = function() {
    const select = document.getElementById('previewTarefaSelect');
    if (!select || select.selectedIndex === -1) return;

    const tarefaIdAtual = select.value;

    if (typeof window.processarXML === 'function') {
        window.processarXML(xmlDoc, false);
    }

    setTimeout(() => {
        const novoSelect = document.getElementById('previewTarefaSelect');
        if (novoSelect) {
            novoSelect.value = tarefaIdAtual;
            if (typeof window.renderFormPreview === 'function') {
                window.renderFormPreview(false); 
            }
        }
    }, 50); 
};

window.renderFormPreview = function(isReset = true) {
    const selectTarefa = document.getElementById('previewTarefaSelect');
    if(!selectTarefa || selectTarefa.selectedIndex === -1) return;
    
    const selectOption = selectTarefa.options[selectTarefa.selectedIndex];
    const tarefaAtualId = selectOption.getAttribute('data-task-id');
    if(!tarefaAtualId) return;

    let tarefaAtualName = mapTarefas.get(tarefaAtualId) || tarefaAtualId;
    if(isReset || flowPathHistory.length === 0) { 
        flowPathHistory = [{ taskId: tarefaAtualId, taskName: tarefaAtualName, condition: '' }];
    }
    
    if(typeof window.buildPathUI === 'function') window.buildPathUI(tarefaAtualId);

    const camposDaTarefa = dadosExtraidos.filter(r => r.tarefaId === tarefaAtualId);
    const servicos = camposDaTarefa.filter(r => r.tipo === "Service Task");

    const mainArea = document.getElementById('mainFieldsArea');
    const headerHTML = document.getElementById('mockTabsHeader');
    const contentArea = document.getElementById('mockTabsContentArea');

   if (servicos.length > 0) {
        let sTask = servicos[0];
        
        // Extração de Doc para o Preview (Leitura) [cite: 549-550]
        const node = sTask.nodeRef;
        const rawContent = node.getAttribute("script") || node.getAttribute("classeJava") || node.getAttribute("codigoSql") || "";
        const docRegex = /\/\*DOC:\s*([\s\S]*?)\s*\*\//;
        const match = rawContent.match(docRegex);
        const docTexto = match ? match[1].trim() : "Nenhuma documentação cadastrada para este serviço.";

        mainArea.style.display = "block";
        mainArea.className = "mock-tab-content active";
        mainArea.innerHTML = `
            <div style="background: #0A1128; border: 2px dashed #059669; padding: 40px; border-radius: 8px; text-align: center; margin-top: 20px;">
                <div style="font-size: 40px; margin-bottom: 10px;">⚙️</div>
                <h3 style="color: #10B981; margin-top: 0; font-size: 20px;">Tarefa de Sistema (Service Task)</h3>
                <p style="color: #94A3B8; font-size: 14px; max-width: 500px; margin: 0 auto 10px;">Esta etapa executa scripts no servidor. Não possui UI visual humana.</p>                
                <div style="background: #064E3B; border: 1px solid #059669; color: #A7F3D0; padding: 15px; border-radius: 6px; max-width: 600px; margin: 20px auto; text-align: left; font-size: 13px; line-height: 1.5; font-style: italic; position: relative;">
                    <span style="position: absolute; top: -10px; left: 10px; background: #059669; color: #020617; font-size: 9px; font-weight: bold; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">📖 Documentação do Script</span>
                    ${docTexto.replace(/\n/g, '<br>')}
                </div>
                <button class="action-btn large btn-success" style="margin: 20px auto 0; padding: 12px 24px; font-size: 15px; border: 2px solid #34D399;"
                    onclick="window.abrirModalEventosSistemaPeloId('${sTask.id}')">
                    <span style="font-size: 18px;">⚡</span> Editar Scripts e Detalhes
                </button>
            </div>
        `;
        headerHTML.innerHTML = ""; 
        contentArea.innerHTML = ""; 
        return; 
    }

    let activeRootAba = sessionStorage.getItem('tempAbaRoot') || null; sessionStorage.removeItem('tempAbaRoot');
    if(!activeRootAba) { let activeRootTabEl = document.querySelector('#mockTabsHeader > .mock-tab.active'); if(activeRootTabEl) activeRootAba = activeRootTabEl.getAttribute('data-aba'); }

    let activeNestedAbas = {};
    document.querySelectorAll('[id^="nested-header-"]').forEach(header => {
        let formName = header.id.replace('nested-header-', ''); let activeNested = header.querySelector('.mock-tab.active');
        let cachedNested = sessionStorage.getItem('tempAbaNested_' + formName);
        if(cachedNested) { activeNestedAbas[formName] = cachedNested; sessionStorage.removeItem('tempAbaNested_' + formName); } 
        else if(activeNested) { activeNestedAbas[formName] = activeNested.getAttribute('data-det-aba'); }
    });

    const mestres = camposDaTarefa.filter(r => r.tipo === "Mestre").sort((a,b) => (parseInt(a.ordem)||999) - (parseInt(b.ordem)||999));
    const detalhes = camposDaTarefa.filter(r => r.tipo === "Detalhe").sort((a,b) => (parseInt(a.ordem)||999) - (parseInt(b.ordem)||999));

    const mainFields = mestres.filter(m => m.abaOriginal === '__main');
    const tabFields = mestres.filter(m => m.abaOriginal !== '__main');

    let htmlMain = ""; mainFields.forEach(c => { htmlMain += window.criarHTMLDoCard(c, false); });
    if(htmlMain === "") mainArea.style.display = "none";
    else { mainArea.style.display = "grid"; mainArea.className = "mock-tab-content active mestre-sortable-area"; mainArea.innerHTML = htmlMain; }

    let abasNoXmlMestre = tabFields.map(m => m.abaOriginal); let abasUnicasMestre = [...new Set([...abasNoXmlMestre, ...abasCustomizadasManuais["Mestre"]])];
    let finalHeaderHtml = ""; let finalContentHtml = "";

    abasUnicasMestre.forEach((aba) => {
        finalHeaderHtml += `<div class="mock-tab root-mestre-tab" data-aba="${aba}" onclick="window.switchRootTab('${aba}')" ondragover="window.handleDragOver(event)" ondragleave="window.handleDragLeaveTab(event)" ondrop="window.handleDropToTab(event, '${aba}', 'Mestre')">${aba}</div>`;
        let htmlCamposAba = ""; const camposDestaAba = tabFields.filter(m => m.abaOriginal === aba); camposDestaAba.forEach(c => { htmlCamposAba += window.criarHTMLDoCard(c, false); });
        finalContentHtml += `<div id="mock-pane-${aba.replace(/\s+/g, '')}" class="mock-tab-content root-pane mestre-sortable-area" data-aba="${aba}">${htmlCamposAba}</div>`;
    });
    finalHeaderHtml += `<button class="btn-add-tab" onclick="window.criarNovaAba('Mestre')">+ Nova Aba</button>`;

    const tabsDetalhe = [...new Set(detalhes.map(d => d.formulario))];
    tabsDetalhe.forEach(formDetalhe => {
        finalHeaderHtml += `<div class="mock-tab detail-root-tab" data-aba="detalhe_root_${formDetalhe}" onclick="window.switchRootTab('detalhe_root_${formDetalhe}', true)"><span style="font-size:14px;">📄</span> Sub-rel: ${formDetalhe}</div>`;

        const camposDet = detalhes.filter(d => d.formulario === formDetalhe);
        const detMain = camposDet.filter(c => c.abaOriginal === '__main'); const detTabs = camposDet.filter(c => c.abaOriginal !== '__main');

        if(!abasCustomizadasManuais[formDetalhe]) abasCustomizadasManuais[formDetalhe] = new Set();
        let abasDetUnicas = [...new Set([...detTabs.map(m => m.abaOriginal), ...abasCustomizadasManuais[formDetalhe]])];

        let htmlDetMain = ""; detMain.forEach(c => htmlDetMain += window.criarHTMLDoCard(c, true));
        let nestedTabsHeader = ""; let nestedTabsContent = "";

        abasDetUnicas.forEach(aba => {
            nestedTabsHeader += `<div class="mock-tab" data-det-aba="${aba}" onclick="window.switchNestedTab('${formDetalhe}', '${aba}')" ondragover="window.handleDragOver(event)" ondragleave="window.handleDragLeaveTab(event)" ondrop="window.handleDropToTab(event, '${aba}', '${formDetalhe}')" style="border-bottom: 2px solid transparent;">${aba}</div>`;
            let fieldsThisAba = detTabs.filter(c => c.abaOriginal === aba); let htmlFields = fieldsThisAba.map(c => window.criarHTMLDoCard(c, true)).join('');
            nestedTabsContent += `<div id="pane-${formDetalhe}-${aba.replace(/\s+/g, '')}" class="mock-tab-content detalhe-sortable-area" data-detalhe-form="${formDetalhe}" data-aba="${aba}">${htmlFields}</div>`;
        });
        nestedTabsHeader += `<button class="btn-add-tab" onclick="window.criarNovaAba('${formDetalhe}')" style="border-color:#D946EF; color:#D946EF;">+ Aba (Detalhe)</button>`;
        finalContentHtml += `
            <div id="mock-pane-detalhe_root_${formDetalhe}" class="root-pane" style="display:none; background: #0A1128; border: 1px solid #4c1d95; border-radius: 6px; padding: 15px; margin-top: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">
                <h4 style="margin-top:0; color:#D946EF; margin-bottom: 15px; border-bottom: 1px dashed #4c1d95; padding-bottom: 5px;">Ambiente Isolado do Sub-relatório</h4>
                <div class="detalhe-sortable-area" data-detalhe-form="${formDetalhe}" data-aba="__main" style="min-height: 40px; display: grid; gap: 15px; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); margin-bottom: 20px;">${htmlDetMain}</div>
                <div class="mock-tabs" id="nested-header-${formDetalhe}" style="border-bottom-color: #4c1d95;">${nestedTabsHeader}</div>
                <div id="nested-content-${formDetalhe}">${nestedTabsContent}</div>
            </div>`;
    });

    headerHTML.innerHTML = finalHeaderHtml; contentArea.innerHTML = finalContentHtml;

    if (activeRootAba) {
        let tabToRestore = document.querySelector(`#mockTabsHeader > .mock-tab[data-aba="${activeRootAba}"]`);
        if(tabToRestore) { window.switchRootTab(activeRootAba, activeRootAba.startsWith('detalhe_root_')); } 
        else { let firstTab = document.querySelector('#mockTabsHeader > .mock-tab:not(.btn-add-tab)');
        if(firstTab) window.switchRootTab(firstTab.getAttribute('data-aba'), firstTab.classList.contains('detail-root-tab')); }
    } else { let firstTab = document.querySelector('#mockTabsHeader > .mock-tab:not(.btn-add-tab)'); if(firstTab) window.switchRootTab(firstTab.getAttribute('data-aba'), firstTab.classList.contains('detail-root-tab'));
    }

    for (let formName in activeNestedAbas) { window.switchNestedTab(formName, activeNestedAbas[formName]); }

    setTimeout(() => {
        document.querySelectorAll('.mestre-sortable-area').forEach(container => {
            new Sortable(container, { group: { name: 'mestre', put: ['mestre'] }, animation: 150, draggable: ".mock-field", ghostClass: "dragging", onStart: function (evt) { draggedId = evt.item.getAttribute('data-id'); }, onEnd: function (evt) { window.handleSortableEnd(evt); } });
        });
        document.querySelectorAll('.detalhe-sortable-area').forEach(container => {
            const detForm = container.getAttribute('data-detalhe-form');
            new Sortable(container, { group: { name: 'detalhe-' + detForm, put: ['detalhe-' + detForm] }, animation: 150, draggable: ".mock-field", ghostClass: "dragging", onStart: function (evt) { draggedId = evt.item.getAttribute('data-id'); }, onEnd: function (evt) { window.handleSortableEnd(evt); } });
        });
    }, 50);
};
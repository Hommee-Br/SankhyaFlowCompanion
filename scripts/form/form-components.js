// scripts/form/form-components.js

// 🟢 Cria o Objeto Global para atender a arquitetura v1.8
window.FormComponents = {
    gerarHTMLComponentePreview: function(row) {
        const meta = window.obterMetaDoCampo(row.formulario, row.nomeCampo);
        const tipoLabel = meta ? window.getLabelTipo(meta) : 'TEXTO';
        const vPadrao = (row.valorPadrao || "").toUpperCase();
		
        if (tipoLabel === 'TOGGLE') {
            const isChecked = vPadrao === 'S' ? 'checked' : '';
            return `
                <div class="form-preview-input-wrapper">
                    <label class="switch" onclick="event.stopPropagation()">
                        <input type="checkbox" ${isChecked} disabled>
                        <span class="slider round"></span>
                    </label>
                    <span style="font-size: 10px; color: #64748B; margin-left: 8px;">(S/N)</span>
                </div>`;
        }
        
        if (tipoLabel === 'LIST' && meta && meta.options.length > 0) {
            return `
                <select class="preview-input-select" style="cursor: pointer; background: #1E293B;" onclick="event.stopPropagation()">
                    <option value="">-- Selecione (${meta.options.length} opções) --</option>
                    ${meta.options.map(opt => {
                        // Verifica se o valor da opção é igual ao valor padrão definido
                        const isSelected = opt.value.toUpperCase() === vPadrao ? 'selected' : '';
                        return `<option value="${opt.value}" ${isSelected}>${opt.value} - ${opt.label}</option>`;
                    }).join('')}
                </select>`;
        }

        if (tipoLabel === 'DATE') {
            return `
                <div class="preview-input-container">
                    <input type="text" value="${row.valorPadrao || ''}" placeholder="DD/MM/AAAA" class="preview-input-field" disabled 
                           style="${row.valorPadrao ? 'color: #60A5FA; font-weight: bold;' : ''}">
                    <span class="preview-input-icon">📅</span>
                </div>`;
        }

        const isNumeric = tipoLabel === 'INT' || tipoLabel === 'DECIMAL';
		// Se tiver valor padrão, ele fica com a cor preenchida (text-white)
        const valorProp = row.valorPadrao ? `value="${row.valorPadrao}"` : "";
        
        // Monta o style garantindo alinhamento e cor de destaque para valores padrão
        let estiloCustom = isNumeric ? "text-align: right; " : "";
        if (row.valorPadrao) {
            estiloCustom += "color: #60A5FA; font-weight: bold;";
        }

        return `<input type="text" 
                       placeholder="${row.nomeCampo}" 
                       ${valorProp} 
                       style="${estiloCustom}" 
                       class="preview-input-field" 
                       disabled>`;
    },

    createField: function(c, isDetalhe = false) {
        const isHidden = c.visivel === 'N';
        const isReadonly = c.somenteLeitura === 'S'; 
        const isReq = c.obrigatorio === 'S';
        
        const chkHideGhosts = document.getElementById('chkHideGhostFields');
        if (chkHideGhosts && chkHideGhosts.checked && isHidden) return "";
        
        const meta = window.obterMetaDoCampo(c.formulario, c.nomeCampo);
        const tipoTecnico = meta ? window.getLabelTipo(meta) : 'TEXTO';

        // 1. Definição dos Botões de Status Individuais (v1.9)

        const badge = `
            <div class="status-toolbar" style="position: absolute; top: -10px; right: 2px; display: flex; gap: 4px; z-index: 10;">
                <button class="status-btn ${isHidden ? 'active' : ''}" 
                        onclick="window.setStatus(event, '${c.id}', 'oculto')" title="Ocultar Campo">👻</button>
                <button class="status-btn ${isReadonly ? 'active' : ''}" 
                        onclick="window.setStatus(event, '${c.id}', 'leitura')" title="Somente Leitura">🗝️</button>
                <button class="status-btn ${isReq ? 'active' : ''}" 
                        onclick="window.setStatus(event, '${c.id}', 'obrigatorio')" title="Obrigatório">🚨</button>
            </div>
        `;

        // 2. Montagem da Linha de Sub-descrição (Tipo | Valor Padrão | [NOME_TECNICO])
        const vPadraoHTML = c.valorPadrao ? `<span style="color: #FCD34D; font-weight: bold;"> Padrão: ${c.valorPadrao}</span>` : "";
        const subHeaderHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; font-family: monospace; font-size: 11px;">
                <div style="color: #64748B;">
                    <span class="field-preview-type">${tipoTecnico}</span>
                    ${vPadraoHTML}
                </div>
                <span style="color: #475569;">[${c.nomeCampo}]</span>
            </div>
        `;

        // 3. Gerenciamento de Eventos JS
        let eventosUI = "";
        const jsStyle = (c.eventosLista && c.eventosLista.trim() !== "") 
            ? "background: #D946EF; color: white; box-shadow: 0 0 5px rgba(217,70,239,0.5); opacity: 1;"
            : "background: rgba(139, 92, 246, 0.15); color: #A78BFA; opacity: 0.6;";
        
        eventosUI += `<span class="evt-icon" title="Gerenciar Script JS" onclick="window.abrirEventosInline(event, '${c.id}')" style="font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: bold; transition: 0.2s; ${jsStyle}">⚡ JS</span>`;

        const fieldClass = isDetalhe ? 'detalhe-field' : 'mestre-field';
        
        return `
            <div class="mock-field ${fieldClass} ${isHidden ? 'hidden-field' : ''} ${isReadonly ? 'readonly' : ''}" data-id="${c.id}" onclick="window.handleCardClick(event, '${c.id}')">
                ${badge}
                
                <label style="margin:0 0 4px 0; font-size:12px; font-weight:bold; color:#E2E8F0; cursor:pointer; display: block;" 
                       onclick="window.editLabelInline(event, '${c.id}')" title="Clique para editar Descrição e Valor Padrão">
                    ${c.descricao || c.nomeCampo} ${isReq ? '<span class="req-star">*</span>' : ''}
                </label>

                ${subHeaderHTML}
                
                <div style="margin-top: 8px;">
                    ${this.gerarHTMLComponentePreview(c)}
                </div>

                <div class="evt-icons-container" style="display:flex; align-items:center;">${eventosUI}</div>
            </div>`;
    }
};

// 🌉 PONTES DE LEGADO: Atende a arquitetura v1.7 se algum outro arquivo ainda usar
window.criarHTMLDoCard = function(c, isDetalhe) { return window.FormComponents.createField(c, isDetalhe); };
window.gerarHTMLComponentePreview = function(row) { return window.FormComponents.gerarHTMLComponentePreview(row); };

// Ponte para abrir o modal de Eventos JS a partir do Card
window.abrirEventosInline = function(e, id) {
    e.stopPropagation(); // Impede que o clique "vaze" e abra a edição do campo junto
    if (window.abrirModalEventosPeloId) {
        window.abrirModalEventosPeloId(id);
    }
};
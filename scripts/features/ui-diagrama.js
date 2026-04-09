// scripts/features/ui-diagrama.js

window.getLabelTipo = function(f) {
    // 1. Detecta TOGGLE se tiver opções exclusivas 'S' e 'N'
    if (f.options && f.options.length === 2) {
        const values = f.options.map(o => o.value.toUpperCase());
        if (values.includes('S') && values.includes('N')) return 'TOGGLE'; 
    }
    
    // 2. 🟢 REGRA DA V1.4: Se tem opções, é sempre LISTA (Dropdown), não importa o dataType do Sankhya
    if (f.options && f.options.length > 0) {
        return 'LIST';
    }
    
    // 3. Fallback Padrão
    let label = "";
    switch(f.type) {
        case 'I': label = 'INT'; break;
        case 'S': label = 'VARCHAR'; break;
        case 'D': label = 'DATE'; break;
        case 'F': label = 'DECIMAL'; break;
        case 'B': label = 'BLOB'; break;
        case 'O': label = 'LIST'; break;
        default: label = 'DATA';
    }
    if (f.type === 'S' && f.size) label += `(${f.size})`;
    return label;
};

window.toggleOpcoesCampo = function(e, fieldId) {
    e.stopPropagation();
    const painel = document.getElementById('opts-' + fieldId);
    if (!painel) return;
    const isVisible = painel.style.display === 'block';
    painel.style.display = isVisible ? 'none' : 'block';
    
    // Troca o ícone se quiser um feedback visual extra
    e.currentTarget.innerHTML = isVisible ? '☰' : '▼';
};

window.renderizarDiagramaBanco = function() {
    const container = document.getElementById('diagramaBancoContainer');
    const datalistBusca = document.getElementById('listaBuscaBanco'); 
    
    if (!container) return;
    container.innerHTML = '';
    if (datalistBusca) datalistBusca.innerHTML = '';

    if (!metadadosSankhya || metadadosSankhya.size === 0) return;

    const sugestoesUnicas = new Set();
    let htmlFinal = ''; // Acumulador para evitar erros de renderização parcial

    metadadosSankhya.forEach((table, tableName) => {
        sugestoesUnicas.add(tableName);
        
        const localFKs = new Set();
        if (table.relations) {
            table.relations.forEach(rel => rel.mapping.forEach(m => localFKs.add(m.local)));
        }

        // Montagem dos Campos
        let fieldsHTML = '';
        if (table.fields) {
            fieldsHTML = table.fields.map((f, idx) => {
                sugestoesUnicas.add(f.name);
                const fieldId = `${tableName}-${f.name}-${idx}`;
                const labelTipo = window.getLabelTipo(f);
                const hasOptions = f.options && f.options.length > 0 && labelTipo !== 'TOGGLE';

                // 🛡️ Proteção contra valores nulos (Evita o erro toLowerCase)
                const safeName = (f.name || "").toLowerCase();
                const safeDesc = (f.description || "").toLowerCase();

                return `
                    <div class="field-container banco-campo" data-nome="${safeName}" data-desc="${safeDesc}">
                        <div class="banco-grid-row" id="row-${fieldId}">
                            <div style="text-align:center">${f.isPk ? '<span title="PK" style="color:#F59E0B; font-size:11px;">🔑</span>' : ''}</div>
                            <div style="text-align:center">${localFKs.has(f.name) ? '<span title="FK" style="color:#3B82F6; font-size:11px;">🔗</span>' : ''}</div>
                            <div class="col-name">${f.name}</div>
                            <div class="col-desc" title="${f.description || ''}">${f.description || ''}</div>
                            <div class="col-type">${labelTipo}</div>
                            <div style="text-align:center">
                                ${hasOptions ? `<span onclick="window.toggleOpcoesCampo(event, '${fieldId}')" style="cursor:pointer; color:#10B981; font-weight:bold;">☰</span>` : ''}
                            </div>
                        </div>
                        <div id="opts-${fieldId}" class="options-panel" style="display:none;">
                            ${f.options.map(opt => `
                                <div style="display:flex; gap:12px; font-size:10px; margin-bottom:3px; border-bottom:1px solid #111827; padding-bottom:2px;">
                                    <code style="color:#FCD34D; font-weight:bold; min-width:25px;">${opt.value}</code>
                                    <span style="color:#94A3B8;">${opt.label}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>`;
            }).join('');
        }

        // Montagem dos Relacionamentos
        let relHTML = '';
        if (table.relations && table.relations.length > 0) {
            relHTML = `
                <div style="background:#111827; padding:8px 12px; border-top:1px solid #1F2937;">
                    <div style="color:#D946EF; font-size:9px; font-weight:bold; margin-bottom:5px; text-transform:uppercase;">Relacionamentos:</div>
                    ${table.relations.map(rel => `
                        <div style="font-size:10px; color:#94A3B8; margin-bottom:3px; display:flex; align-items:center; gap:6px;">
                            <span style="color:#D946EF;">➔</span> <b style="color:#E2E8F0">${rel.table}</b>
                            <span style="font-size:9px; color:#475569;">(${rel.mapping.map(m => m.local).join(',')})</span>
                        </div>
                    `).join('')}
                </div>`;
        }

        // Adiciona o Card completo ao acumulador
        htmlFinal += `
            <div class="banco-table-card" data-table="${tableName.toLowerCase()}">
                <div style="background:#162447; border-bottom:2px solid #3B82F6; padding:10px 12px;">
                    <h3 style="margin:0; color:#60A5FA; font-size:14px; display:flex; align-items:center; justify-content:space-between;">
                        <span>🗄️ ${tableName}</span>
                        <span style="font-size:10px; color:#64748B;">${table.fields ? table.fields.length : 0} colunas</span>
                    </h3>
                    <div style="color:#94A3B8; font-size:10px; margin-top:3px; font-weight:bold; text-transform:uppercase;">${table.description || ''}</div>
                </div>
                <div class="banco-grid-row header">
                    <div style="text-align:center">PK</div>
                    <div style="text-align:center">FK</div>
                    <div>NOME</div>
                    <div>DESCRIÇÃO</div>
                    <div style="text-align:center">TIPO</div>
                    <div></div>
                </div>
                <div class="banco-card-body" style="max-height:450px; overflow-y:auto; background:#0A1128;">
                    ${fieldsHTML}
                </div>
                ${relHTML}
            </div>`;
    });

    container.innerHTML = htmlFinal;

    // 🚀 ALIMENTA O AUTO-COMPLETE (Tabelas + Campos)
    if (datalistBusca) {
        const ordenadas = Array.from(sugestoesUnicas).sort();
        ordenadas.forEach(item => {
            datalistBusca.appendChild(new Option(item, item));
        });
    }
};

window.filtrarDiagramaBanco = function() {
    const termo = document.getElementById('searchBanco').value.toLowerCase();
    const cards = document.querySelectorAll('.banco-table-card');

    cards.forEach(card => {
        const tName = card.getAttribute('data-table');
        const campos = card.querySelectorAll('.banco-campo');
        let mostrarCard = false;

        // Se o termo bater com o nome da tabela, mostra tudo dela
        if (tName.includes(termo)) {
            mostrarCard = true;
            campos.forEach(c => c.style.display = 'block'); // Volta a mostrar todos os campos da tabela
        } else {
            // Caso contrário, filtra campo por campo
            campos.forEach(c => {
                const cName = c.getAttribute('data-nome');
                const cDesc = c.getAttribute('data-desc');
                
                if (cName.includes(termo) || cDesc.includes(termo)) {
                    c.style.display = 'block';
                    mostrarCard = true;
                } else {
                    c.style.display = 'none';
                }
            });
        }
        
        card.style.display = mostrarCard ? 'block' : 'none';
    });
};
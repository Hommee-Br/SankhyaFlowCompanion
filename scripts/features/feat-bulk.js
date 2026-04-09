// ==========================================
// FUNÇÕES DE UI: ATIVAR E DESFAZER TOGGLE
// ==========================================

// Quando clica no Switch, ele "acorda" a configuração
window.activateBulkToggle = function(campo) {
    document.getElementById('applyBulk' + campo).value = "true";
    document.getElementById('lblBulk' + campo).style.opacity = "1";
    document.getElementById('undoBulk' + campo).style.display = "inline"; // Mostra o "X"
};

// Quando clica no "X" (Undo), ele cancela a configuração e volta a ignorar
window.resetBulkToggle = function(campo) {
    document.getElementById('applyBulk' + campo).value = "false";
    document.getElementById('lblBulk' + campo).style.opacity = "0.4";
    document.getElementById('undoBulk' + campo).style.display = "none"; // Esconde o "X"
    document.getElementById('bulk' + campo).checked = false; // Reseta visualmente o switch
};

// ==========================================
// EVENTOS DE CAMPO DA ABA DE LOTE
// ==========================================
document.getElementById('bulkTabela').addEventListener('input', function(e) { 
    const tabelaSelecionada = e.target.value; 
    const campoInput = document.getElementById('bulkCampo'); 
    const datalistCampos = document.getElementById('listaCampos'); 
    
    campoInput.value = ''; 
    datalistCampos.innerHTML = ''; 
    
    if (mapTabelasCampos[tabelaSelecionada]) { 
        campoInput.disabled = false; 
        Array.from(mapTabelasCampos[tabelaSelecionada]).sort().forEach(campo => { 
            datalistCampos.appendChild(new Option(campo, campo)); 
        }); 
    } else { 
        campoInput.disabled = true; 
    } 
});

// ==========================================
// BOTÃO APLICAR LOTE
// ==========================================
document.getElementById('btnApplyBulk').addEventListener('click', async function() {
    const tabelaSelecionada = document.getElementById('bulkTabela').value; 
    const campoSelecionado = document.getElementById('bulkCampo').value;
    
    if (!tabelaSelecionada || !campoSelecionado) { 
        await AppModal.alert("Selecione Tabela e Campo válidos antes de aplicar!", "Atenção"); 
        return; 
    }
    
    const ordem = document.getElementById('bulkOrdem').value; 
    const desc = document.getElementById('bulkDesc').value;
    
    // 🧠 LÓGICA INTUITIVA: Verifica se o campo está "Ativo" (applyBulk = true)
    const aplicarVisivel = document.getElementById('applyBulkVisivel').value === "true";
    const visivel = aplicarVisivel ? (document.getElementById('bulkVisivel').checked ? 'S' : 'N') : "";

    const aplicarLeitura = document.getElementById('applyBulkLeitura').value === "true";
    const leitura = aplicarLeitura ? (document.getElementById('bulkLeitura').checked ? 'S' : 'N') : "";

    const aplicarObrig = document.getElementById('applyBulkObrigatorio').value === "true";
    const obrigatorio = aplicarObrig ? (document.getElementById('bulkObrigatorio').checked ? 'S' : 'N') : "";
    
    let alterados = 0;
    
    dadosExtraidos.forEach(row => {
        if (row.tabelaFormatada === tabelaSelecionada && row.nomeCampo === campoSelecionado) {
            if (desc !== "") { 
                row.descricao = desc; 
                row.nodeRef.setAttribute("descricao", desc); 
            }
            if (visivel !== "") { 
                row.visivel = visivel; 
                row.nodeRef.setAttribute("visivel", visivel);
            }
            if (leitura !== "") { 
                row.somenteLeitura = leitura;
                row.nodeRef.setAttribute("somenteLeitura", leitura); 
            }
            if (obrigatorio !== "") { 
                row.obrigatorio = obrigatorio;
                row.nodeRef.setAttribute("obrigatorio", obrigatorio); 
            }
            if (ordem !== "" && row.tipo !== "Service Task") {
                let camposDaTarefa = dadosExtraidos.filter(r => r.tarefaId === row.tarefaId && r.formulario === row.formulario);
                let camposMutaveis = camposDaTarefa.filter(r => parseInt(r.nodeRef.getAttribute("ordem")) >= 0 || r.nodeRef.getAttribute("ordem") === "" || isNaN(parseInt(r.nodeRef.getAttribute("ordem"))));
                camposMutaveis.sort((a, b) => (parseInt(a.nodeRef.getAttribute("ordem")) || 9999) - (parseInt(b.nodeRef.getAttribute("ordem")) || 9999));
                
                const indexAlvo = camposMutaveis.findIndex(r => r.nomeCampo === campoSelecionado);
                if(indexAlvo !== -1){
                    const alvo = camposMutaveis.splice(indexAlvo, 1)[0];
                    let indexInsercao = parseInt(ordem, 10) - 1; 
                    if (indexInsercao < 0) indexInsercao = 0;
                    if (indexInsercao > camposMutaveis.length) indexInsercao = camposMutaveis.length;
                    
                    camposMutaveis.splice(indexInsercao, 0, alvo);
                    camposMutaveis.forEach((campo, index) => { 
                        const seq = (index + 1).toString(); 
                        campo.ordem = seq; 
                        campo.nodeRef.setAttribute("ordem", seq); 
                    });
                }
            }
            alterados++;
        }
    });
    
    if(table) table.replaceData(dadosExtraidos); 
    
    // 1. Resetar Inputs de Texto
    document.getElementById('bulkOrdem').value = ""; 
    document.getElementById('bulkDesc').value = ""; 
    
    // 2. Resetar Toggles para o estado "Ignorar" (Opaco)
    ['Visivel', 'Leitura', 'Obrigatorio'].forEach(campo => {
        window.resetBulkToggle(campo);
    });
    
    await AppModal.alert(`⚡ Sucesso! Atualizado em ${alterados} tarefas.`, "Edição em Lote Concluída");
});

// ==========================================
// BOTÕES DE REMOÇÃO E LIMPEZA
// ==========================================
document.getElementById('btnRemoveBulk').addEventListener('click', async function() {
    const tabelaSelecionada = document.getElementById('bulkTabela').value; 
    const campoSelecionado = document.getElementById('bulkCampo').value;
    
    if (!tabelaSelecionada || !campoSelecionado) { 
        await AppModal.alert("Selecione a Tabela e o Campo!"); 
        return; 
    }
    
    const confirmou = await AppModal.confirm(`⚠️ ATENÇÃO!\nDeseja DELETAR o campo "${campoSelecionado}" da tabela "${tabelaSelecionada}" em TODAS as tarefas?`);
    if(!confirmou) return;
    
    let removidos = 0;
    dadosExtraidos = dadosExtraidos.filter(row => {
        if (row.tabelaFormatada === tabelaSelecionada && row.nomeCampo === campoSelecionado) {
            if(row.nodeRef && row.nodeRef.parentNode) { 
                row.nodeRef.parentNode.removeChild(row.nodeRef); 
            }
            removidos++; 
            return false; 
        } 
        return true; 
    });
    
    if (mapTabelasCampos[tabelaSelecionada]) mapTabelasCampos[tabelaSelecionada].delete(campoSelecionado);
    if(table) table.replaceData(dadosExtraidos); 
    
    document.getElementById('bulkTabela').value = '';
    document.getElementById('bulkCampo').value = ''; 
    document.getElementById('bulkCampo').disabled = true; 
    
    await AppModal.alert(`🗑️ Concluído: campo apagado de ${removidos} tarefas.`, "Sucesso");
});

document.getElementById('btnCleanEvents').addEventListener('click', async function() {
    const confirmou = await AppModal.confirm("⚠️ Deseja remover eventos JS de campos 'Somente Leitura' em todas as tarefas?");
    if(!confirmou) return;
    
    let camposLimpos = 0; 
    let eventosRemovidos = 0;
    
    dadosExtraidos.forEach(row => {
        if (row.somenteLeitura === "S" && row.eventosLista !== "") {
            const oldProps = Array.from(row.nodeRef.children).filter(n => n.nodeName === "bpmnsnk:property");
            if (oldProps.length > 0) { 
                oldProps.forEach(p => row.nodeRef.removeChild(p)); 
                eventosRemovidos += oldProps.length; 
                row.eventosLista = ""; 
                camposLimpos++; 
            }
        }
    });
    
    if (camposLimpos > 0) { 
        if(table) table.replaceData(dadosExtraidos); 
        await AppModal.alert(`🧹 Limpeza concluída!\n\n- ${eventosRemovidos} eventos removidos.\n- ${camposLimpos} campos limpos.`); 
    } else { 
        await AppModal.alert("Tudo já está limpo!", "Aviso"); 
    }
});
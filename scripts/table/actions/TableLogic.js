// scripts/table/actions/TableLogic.js

class TableLogic {
    constructor(appState) {
        this.state = appState;
    }

    reordenarCampos(tarefaId, formulario, nomeCampoAlvo, novaOrdemStr) {
        let novaOrdem = parseInt(novaOrdemStr, 10);
        let camposDaTarefa = this.state.dadosExtraidos.filter(r => r.tarefaId === tarefaId && r.formulario === formulario);
        let camposMutaveis = camposDaTarefa.filter(r => parseInt(r.nodeRef.getAttribute("ordem")) >= 0 || r.nodeRef.getAttribute("ordem") === "" || isNaN(parseInt(r.nodeRef.getAttribute("ordem"))));
        
        camposMutaveis.sort((a, b) => (parseInt(a.nodeRef.getAttribute("ordem")) || 9999) - (parseInt(b.nodeRef.getAttribute("ordem")) || 9999));
        
        if (isNaN(novaOrdem)) novaOrdem = camposMutaveis.length + 1;
        
        const indexAlvo = camposMutaveis.findIndex(r => r.nomeCampo === nomeCampoAlvo); 
        if (indexAlvo === -1) return;
        
        const alvo = camposMutaveis.splice(indexAlvo, 1)[0];
        let indexInsercao = Math.max(0, Math.min(novaOrdem - 1, camposMutaveis.length));
        
        camposMutaveis.splice(indexInsercao, 0, alvo);
        camposMutaveis.forEach((campo, index) => { 
            const seq = (index + 1).toString(); 
            campo.ordem = seq; 
            campo.nodeRef.setAttribute("ordem", seq); 
        });
    }
}
class DragActions {
    constructor(appState) {
        this.state = appState;
    }

    handleOver(e) { 
        e.preventDefault(); 
        e.dataTransfer.dropEffect = "move"; 
        if (e.currentTarget.classList.contains('mock-tab')) e.currentTarget.classList.add('drag-over'); 
    }

    handleLeave(e) { 
        e.currentTarget.classList.remove('drag-over'); 
    }

    handleDrop(e, abaDestino, contextoAba) {
        e.preventDefault(); e.stopPropagation();
        document.querySelectorAll('.mock-tab').forEach(el => el.classList.remove('drag-over'));
        
        if (!this.state.draggedId) return; 
        
        const draggedRow = this.state.dadosExtraidos.find(r => r.id === this.state.draggedId); 
        if (!draggedRow || draggedRow.abaOriginal === abaDestino) return;

        // Validações de cruzamento de contexto [cite: 478-481]
        if (contextoAba === "Mestre" && draggedRow.tipo === "Detalhe") return alert("Bloqueado: Campo de Detalhe no Mestre.");
        if (contextoAba !== "Mestre" && draggedRow.formulario !== contextoAba) return alert("Bloqueado: Aba de outro Detalhe.");
        if (contextoAba !== "Mestre" && draggedRow.tipo !== "Detalhe") return alert("Bloqueado: Campo Mestre no Detalhe.");

        draggedRow.abaOriginal = abaDestino; 
        draggedRow.nodeRef.setAttribute("nomeAba", abaDestino);
        
        // Recalcula Ordem [cite: 482-484]
        const camposAba = this.state.dadosExtraidos.filter(r => r.tarefaId === draggedRow.tarefaId && r.abaOriginal === abaDestino && r.formulario === draggedRow.formulario);
        let maxOrdem = 0;
        camposAba.forEach(c => { 
            let ord = parseInt(c.ordem); 
            if (!isNaN(ord) && ord > maxOrdem) maxOrdem = ord; 
        });
        
        let novaOrd = (maxOrdem + 1).toString(); 
        draggedRow.ordem = novaOrd; 
        draggedRow.nodeRef.setAttribute("ordem", novaOrd);
        
        if (this.state.table) this.state.table.updateRow(draggedRow.id, draggedRow); 
        if (window.AppForm) window.AppForm.render(false); 
    }

    handleSortableEnd(evt) {
        this.state.draggedId = null; 
        if (evt.oldIndex === evt.newIndex && evt.from === evt.to) return;
        
        const id = evt.item.getAttribute('data-id'); 
        const row = this.state.dadosExtraidos.find(r => r.id === id); 
        if (!row) return;

        const newAba = evt.to.getAttribute('data-aba'); 
        if (newAba && row.abaOriginal !== newAba) { 
            row.abaOriginal = newAba; 
            row.nodeRef.setAttribute("nomeAba", newAba); 
        }

        // Reordenação em massa [cite: 491]
        const allFieldsInDOM = Array.from(evt.to.querySelectorAll('.mock-field')); 
        const fieldIdsInDOM = allFieldsInDOM.map(el => el.getAttribute('data-id'));
        const rowsInDOM = fieldIdsInDOM.map(fid => this.state.dadosExtraidos.find(r => r.id === fid)).filter(Boolean);
        
        let existingOrders = rowsInDOM.map(r => parseInt(r.ordem) || 9999).sort((a,b) => a - b);
        
        rowsInDOM.forEach((r, index) => { 
            r.ordem = existingOrders[index].toString(); 
            r.nodeRef.setAttribute("ordem", r.ordem); 
            if (this.state.table) this.state.table.updateRow(r.id, r); 
        });

        if (window.AppForm) window.AppForm.render(false);
    }
}
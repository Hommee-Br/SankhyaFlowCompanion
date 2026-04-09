// scripts/table/actions/TableUI.js

class TableUI {
    constructor(appState) {
        this.state = appState;
    }

    initGroupButtons() {
        document.querySelectorAll('.btn-group-toggle').forEach(btn => { 
            btn.addEventListener('click', (e) => { 
                const target = e.currentTarget;
                const field = target.getAttribute('data-field'); 
                const label = target.getAttribute('data-label'); 
                
                if (target.classList.contains('active')) { 
                    target.classList.remove('active'); 
                    this.state.activeGroups = this.state.activeGroups.filter(item => item.field !== field); 
                } else { 
                    target.classList.add('active'); 
                    this.state.activeGroups.push({ field: field, label: label }); 
                } 
                this.aplicarAgrupamento(); 
            }); 
        });
    }

    aplicarAgrupamento() { 
        const statusText = document.getElementById('current-grouping-text');
        if (this.state.activeGroups.length === 0) { 
            if (this.state.table) this.state.table.setGroupBy(false); 
        } else { 
            if (this.state.table) this.state.table.setGroupBy(this.state.activeGroups.map(g => g.field));
        } 
    }

    preencherSelectsListas() { 
		if (window.logger) window.logger.group("📋 Operário TableUI: Populando Dropdowns");
		
		const selectPreview = document.getElementById('previewTarefaSelect');
		if (!selectPreview) {
			if (window.logger) window.logger.groupEnd();
			return;
		}

		selectPreview.innerHTML = ''; 
		const tarefas = this.state.ordenacaoTarefas || [];
		
		tarefas.forEach((tarefaObj, index) => { 
			let num = index + 1;
			let opt = new Option(`${num}. ${tarefaObj.name}`, tarefaObj.id);
			opt.setAttribute('data-task-id', tarefaObj.id);
			
			if (index === 0) opt.selected = true; // Força seleção inicial [cite: 846]
			selectPreview.appendChild(opt); 
		});

		if (tarefas.length > 0) {
			selectPreview.value = tarefas[0].id;
			if (window.logger) window.logger.info(`Dropdown pronto. Valor padrão definido: ${selectPreview.value}`);
		}

		if (window.logger) window.logger.groupEnd();
	}
}
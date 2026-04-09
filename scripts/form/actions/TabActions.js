class TabActions {
    constructor(appState) {
        this.state = appState;
    }

    switchRoot(tabId, isDetail = false) {
        document.querySelectorAll('#mockTabsHeader > .mock-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('#mockTabsContentArea > .root-pane').forEach(p => { 
            p.style.display = 'none'; 
            p.classList.remove('active'); 
        });

        const tab = document.querySelector(`#mockTabsHeader > .mock-tab[data-aba="${tabId}"]`); 
        if (tab) tab.classList.add('active');

        const pane = document.getElementById(`mock-pane-${tabId.replace(/\s+/g, '')}`);
        if (pane) { 
            pane.style.display = isDetail ? 'block' : 'grid'; 
            pane.classList.add('active'); 
            if (isDetail) {
                let formName = tabId.replace('detalhe_root_', '');
                let activeNested = document.querySelector(`#nested-header-${formName} > .mock-tab.active`);
                if (!activeNested) { 
                    let firstNested = document.querySelector(`#nested-header-${formName} > .mock-tab:not(.btn-add-tab)`); 
                    if (firstNested) this.switchNested(formName, firstNested.getAttribute('data-det-aba'));
                }
            }
        }
    }

    switchNested(formName, abaName) {
        const headerContainer = document.getElementById(`nested-header-${formName}`); 
        const contentContainer = document.getElementById(`nested-content-${formName}`);
        if (!headerContainer || !contentContainer) return;

        headerContainer.querySelectorAll('.mock-tab').forEach(t => { 
            t.classList.remove('active'); 
            t.style.borderBottomColor = 'transparent'; 
        });
        contentContainer.querySelectorAll('.mock-tab-content').forEach(c => { 
            c.style.display = 'none'; 
            c.classList.remove('active'); 
        });

        const tab = headerContainer.querySelector(`.mock-tab[data-det-aba="${abaName}"]`);
        if (tab) { 
            tab.classList.add('active'); 
            tab.style.borderBottomColor = '#D946EF'; 
        }

        const pane = contentContainer.querySelector(`#pane-${formName}-${abaName.replace(/\s+/g, '')}`); 
        if (pane) { 
            pane.style.display = 'grid'; 
            pane.classList.add('active'); 
        }
    }

    async criarNova(contexto) {
        let nome = await window.AppModal.prompt(`➕ Digite o nome da nova Aba (${contexto === 'Mestre' ? 'Principal' : 'no Detalhe ' + contexto}):`);
        if (nome && nome.trim() !== "") { 
            if (!this.state.abasCustomizadasManuais[contexto]) {
                this.state.abasCustomizadasManuais[contexto] = new Set();
            }
            this.state.abasCustomizadasManuais[contexto].add(nome.trim());
            
            if (contexto === 'Mestre') sessionStorage.setItem('tempAbaRoot', nome.trim()); 
            else sessionStorage.setItem('tempAbaNested_' + contexto, nome.trim());
            
            if (window.AppForm) window.AppForm.render(false); 
        }
    }
}
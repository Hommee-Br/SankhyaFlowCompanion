class HeaderActions {
    constructor(appState) {
        this.state = appState;
    }

    setState(state) {
        const header = document.getElementById('mainPreviewHeader');
        const container = document.getElementById('form-preview-container');
        if (!header || !container) return;
        
        header.classList.remove('compact', 'hidden');
        container.classList.remove('header-hidden');
        header.style.display = 'flex';
        
        if (state === 'compact') {
            header.classList.add('compact');
        } else if (state === 'hidden') {
            header.classList.add('hidden');
            container.classList.add('header-hidden');
        }
    }
}
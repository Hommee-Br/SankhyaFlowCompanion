// scripts/main.js

const appModules = [
    'scripts/state/global-state.js',
    'scripts/xml/utils_xml.js',
    'scripts/xml/metadata_xml.js',
    'scripts/features/code-snippets.js',
    
    'scripts/xml/core-xml.js',   // Maestro XML (Carrega os operários XML)
    'scripts/flow/core-flow.js', // Maestro Flow (Carrega ui-flow, engine, etc)
    'scripts/form/core-form.js', // Maestro Form (Carrega components, ui, actions)
    
    'scripts/table/core-table.js',
    'scripts/modals/core-modals.js',
    'scripts/modals/sys-modals.js',

    'scripts/features/feat-bulk.js',
    'scripts/features/feat-replicate.js',
    'scripts/features/ui-diagrama.js',
    'scripts/features/ui-ribbon.js'
];

async function loadAppModules() {
    console.log('🛠️ [Main] Carregando arquitetura v1.9...');
    
    for (const path of appModules) {
        await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = path; s.async = false;
            s.onload = resolve;
            s.onerror = () => reject(new Error(`Erro: ${path}`));
            document.head.appendChild(s);
        });
    }

    // Ativa os Maestros em paralelo e espera que todos carreguem as suas dependências
    if (window.logger) window.logger.info("Ligando motores principais...");
    
    await Promise.all([
        window.AppModals.init(),
        window.AppFlow.init(),
		window.AppForm.init(),
		window.AppTable.init(),
        window.appParser.init()
    ]);

    if (window.logger) window.logger.info("🚀 Sistema 100% operacional!");
}

window.addEventListener('load', loadAppModules);
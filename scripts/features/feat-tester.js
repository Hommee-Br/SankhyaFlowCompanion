// scripts/features/feat-tester.js

window.runIntegrityCheck = function() {
    if (!window.APP_DEBUG) return; // Só roda se o modo debug estiver on 

    console.group("🧪 [TESTER] Validação de Integridade v1.5");
    
    const funcoesCriticas = [
        "abrirModalEventosSistema",
        "abrirModalEventosSistemaPeloId",
        "salvarModalEventosSistema",
        "switchEditorSistema",
        "injetarSnippetServidor",
        "mudarLinguagemSistema"
    ];

    let erros = 0;

    funcoesCriticas.forEach(fn => {
        if (typeof window[fn] === 'function') {
            console.log(`✅ Função [${fn}]: Carregada.`);
        } else {
            console.error(`❌ ERRO: Função [${fn}] não encontrada ou duplicada com erro!`);
            erros++;
        }
    });

    // Teste de colisão de IDs no DOM [cite: 541-542]
    const idsNecessarios = ["sistemaCodigoTextarea", "sistemaDocTextarea", "avisoLeituraServidor"];
    idsNecessarios.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            console.log(`✅ Elemento HTML [#${id}]: Presente.`);
        } else {
            console.error(`❌ ERRO: Elemento [#${id}] não existe no index.html!`);
            erros++;
        }
    });

    if (erros === 0) {
        console.log("🚀 TUDO OK! O motor de Service Task está pronto para decolar.");
    } else {
        console.warn(`⚠️ ATENÇÃO: Foram encontrados ${erros} problemas de estrutura.`);
    }

    console.groupEnd();
};
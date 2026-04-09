// ==========================================
// 🧠 BANCO DE SNIPPETS (INTELLISENSE / HELPERS)
// ==========================================
window.codeSnippets = {
    frontEnd: [
        {
            label: "1. 📥 Pegar valor de um campo",
			doc: "Recupera o valor atual de um campo da tela para usar em cálculos ou validações.",
            code: `var valor = getCampo('NOME_DO_CAMPO');`
        },
        {
            label: "2. 📤 Setar valor em um campo",
            code: `setCampo('NOME_DO_CAMPO', 'Novo Valor');`
        },
        {
            label: "3. 👻 Ocultar Campo",
            code: `setPropriedade('NOME_DO_CAMPO', 'VISIVEL', false);`
        },
        {
            label: "4. 🔴 Condição de Obrigatoriedade",
            code: `if (getCampo('TIPO') === 'X') {\n    setPropriedade('OUTRO_CAMPO', 'OBRIGATORIO', true);\n}`
        }
    ],
    
    backEnd: [
        {
            label: "1. 🗄️ Select Nativo + Trava",
            code: `var query = getQuery();\nvar registroExiste = false;\n\ntry {\n    query.nativeSelect('SELECT 1 FROM TABELA WHERE ROWNUM = 1');\n    if(query.next()) {\n        registroExiste = true;\n    }\n} finally {\n    query.close();\n}\n\nif(registroExiste) {\n    throw new Error('Registro já existe!');\n}`
        },
        {
            label: "2. 🔄 Lógica de Sair do Loop",
            code: `var query = getQuery();\nvar idProcesso = getIdInstanceProcesso();\n\ntry {\n    query.nativeSelect('SELECT 1 FROM TABELA WHERE IDINSTPRN = ' + idProcesso);\n    if (query.next()) {\n        return true; // 🛑 Para o Loop\n    }\n} finally {\n    query.close();\n}\n\nreturn false; // 🔄 Continua criando tarefas`
        },
        {
            label: "3. 🚫 Lançar Erro Simples",
            code: `var msg = 'Ação não permitida.';\nthrow new Error(msg);`
        },
        {
            label: "4. 📥 Ler/Gravar Var. de Contexto",
            code: `var contextoVal = getVariavel('NOME_VARIAVEL');\nif (contextoVal == null) {\n    setVariavel('NOME_VARIAVEL', 'Valor Padrão');\n}`
        }
    ]
};
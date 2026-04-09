// scripts/flow/rule-translator.js

class RuleTranslator {
    static traduzirRegraSankhya(base64) {
        try {
            const binString = atob(base64);
            const bytes = new Uint8Array(binString.length);
            for (let i = 0; i < binString.length; i++) {
                bytes[i] = binString.charCodeAt(i);
            }
            const jsonStr = new TextDecoder('utf-8').decode(bytes);
            const data = JSON.parse(jsonStr);
            
            if (!data.element || !Array.isArray(data.element)) return "Regra visual vazia.";

            let resumo = [];
            data.element.forEach(container => {
                const tabela = container.title || "Tabela";
                let condicoes = [];
                if (container.elements) {
                    container.elements.forEach(el => {
                        let val = el.dateTimeValue || el.value;
                        if (el.options?.length > 0) {
                            const opt = el.options.find(o => o.value == val);
                            if (opt) val = `${val} (${opt.description})`;
                        }
                        condicoes.push(`[${el.name}] ${el.operand} '${val}'`);
                    });
                }
                if (condicoes.length > 0) resumo.push(`• No formulário <b>${tabela}</b>: ${condicoes.join(' E ')}`);
            });
            return resumo.length > 0 ? resumo.join('<br>') : "Regra sem critérios.";
        } catch (e) {
            return "⚠️ Erro ao interpretar lógica visual.";
        }
    }
}
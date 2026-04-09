window.AppModal = {
    resolvePromise: null,

    _show: function(title, message, type, defaultValue = "") {
        return new Promise((resolve) => {
            this.resolvePromise = resolve;
            
            document.getElementById('sysModalTitle').innerText = title;
            document.getElementById('sysModalMessage').innerHTML = message.replace(/\n/g, '<br>');
            
            const input = document.getElementById('sysModalInput');
            const footer = document.getElementById('sysModalFooter');
            
            input.style.display = type === 'prompt' ? 'block' : 'none';
            if(type === 'prompt') {
                input.value = defaultValue;
                setTimeout(() => input.focus(), 100);
            }

            footer.innerHTML = '';

            if(type === 'alert') {
                footer.innerHTML = `<button class="action-btn large btn-primary" onclick="AppModal._handleResolve(true)">Entendi</button>`;
            } else if(type === 'confirm') {
                footer.innerHTML = `
                    <button class="action-btn large btn-danger" onclick="AppModal._handleResolve(false)">Cancelar</button>
                    <button class="action-btn large btn-success" onclick="AppModal._handleResolve(true)">Confirmar</button>
                `;
            } else if(type === 'prompt') {
                footer.innerHTML = `
                    <button class="action-btn large btn-danger" onclick="AppModal._handleResolve(null)">Cancelar</button>
                    <button class="action-btn large btn-success" onclick="AppModal._handleResolve(document.getElementById('sysModalInput').value)">Salvar</button>
                `;
            }

            document.getElementById('sysModalOverlay').style.display = 'flex';
        });
    },

    _handleResolve: function(value) {
        document.getElementById('sysModalOverlay').style.display = 'none';
        if(this.resolvePromise) {
            this.resolvePromise(value);
            this.resolvePromise = null;
        }
    },

    close: function() { this._handleResolve(null); },

    alert: function(message, title = "Aviso") { return this._show(title, message, 'alert'); },
    confirm: function(message, title = "Atenção") { return this._show(title, message, 'confirm'); },
    prompt: function(message, defaultValue = "", title = "Entrada de Dados") { return this._show(title, message, 'prompt', defaultValue); }
};

window.AppModal.configurarRota = function(dados) {
    return new Promise((resolve) => {
        const modal = document.getElementById('sysModalOverlay');
        const title = document.getElementById('sysModalTitle');
        const body = document.getElementById('sysModalMessage');
        const footer = document.getElementById('sysModalFooter');
        
        title.innerText = "🛤️ Configuração da Rota";
        const displayGateway = dados.isGateway ? 'flex' : 'none';

        // 🟢 Alerta de Regra Visual Detectada
        let alertaSankhya = dados.hasSankhyaRule ? `
    <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid #10B981; color: #A7F3D0; padding: 12px; border-radius: 6px; font-size: 12px; margin-bottom: 15px; line-height: 1.4;">
        <b style="color: #10B981;">✅ Regra Visual Interpretada:</b><br>
        "${dados.sankhyaRuleText}"
        <hr style="border: 0; border-top: 1px dashed #10B981; margin: 8px 0;">
        <i style="font-size: 10px; color: #64748B;">Nota: Esta regra foi criada pelo modelador visual. Para mantê-la, clique em "Cancelar"</i>
    </div>
` : "";

        body.innerHTML = `
            <div style="text-align: left; display: flex; flex-direction: column; gap: 15px;">
                ${alertaSankhya}
                <div class="form-group">
                    <label>Nome da Rota (Texto no Botão):</label>
                    <input type="text" id="route_name" value="${dados.name}" style="width: 100%;">
                </div>
                
                <div id="gateway_controls" style="display: ${displayGateway}; flex-direction: column; gap: 15px;">
                    <div class="toggle-group">
                        <label>É a Rota Padrão (X)?</label>
                        <label class="switch">
                            <input type="checkbox" id="route_default" ${dados.isDefault ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>

                    <div class="form-group">
                        <label id="lbl_route_js">Expressão JavaScript (Lógica de Desvio):</label>
                        <textarea id="route_js" style="width: 100%; height: 80px; font-family: monospace; background: #020617; border: 1px solid #3B82F6; color: #A7F3D0; padding: 10px; transition: 0.3s ease;">${dados.expression}</textarea>
                        <small id="hint_route_js" style="color: #64748B; font-size: 10px;">A rota padrão ignora qualquer script.</small>
                    </div>
                </div>
            </div>
        `;

        // 🟢 Lógica de Bloqueio (Disabled) em Tempo Real
        const chkDefault = document.getElementById('route_default');
        const txtJs = document.getElementById('route_js');
        const lblJs = document.getElementById('lbl_route_js');

        const syncUI = () => {
            if (chkDefault.checked) {
                txtJs.disabled = true;
                txtJs.style.opacity = "0.2";
                txtJs.style.cursor = "not-allowed";
                lblJs.style.color = "#475569";
            } else {
                txtJs.disabled = false;
                txtJs.style.opacity = "1";
                txtJs.style.cursor = "auto";
                lblJs.style.color = "#93C5FD";
            }
        };

        if (dados.isGateway) {
            chkDefault.onchange = syncUI;
            syncUI(); // Validação inicial ao abrir
        }

        footer.innerHTML = `
            <button class="action-btn large btn-danger" onclick="AppModal._handleResolve(null)">Cancelar</button>
            <button class="action-btn large btn-success" id="btnSalvarRota">💾 Aplicar</button>
        `;

        document.getElementById('btnSalvarRota').onclick = () => {
            resolve({
                name: document.getElementById('route_name').value,
                isDefault: dados.isGateway ? chkDefault.checked : false,
                expression: (dados.isGateway && !chkDefault.checked) ? txtJs.value : ""
            });
            modal.style.display = 'none';
        };

        modal.style.display = 'flex';
    });
};

window.AppModal.configurarLabelEValor = function(labelAtual, valorPadraoAtual) {
    return new Promise((resolve) => {
        const modal = document.getElementById('sysModalOverlay');
        document.getElementById('sysModalTitle').innerText = "📝 Edição Rápida";
        
        document.getElementById('sysModalMessage').innerHTML = `
            <div style="text-align: left; display: flex; flex-direction: column; gap: 15px;">
                <div class="form-group">
                    <label style="color: #94A3B8; font-size: 12px;">Descrição (Label do Campo):</label>
                    <input type="text" id="quick_label" value="${labelAtual}" style="width: 100%; padding: 8px; background: #0F172A; border: 1px solid #3B82F6; color: #F8FAFC; border-radius: 4px;">
                </div>
                <div class="form-group">
                    <label style="color: #94A3B8; font-size: 12px;">Valor Padrão (Opcional):</label>
                    <input type="text" id="quick_default" value="${valorPadraoAtual}" placeholder="Ex: TESTE" style="width: 100%; padding: 8px; background: #0F172A; border: 1px solid #3B82F6; color: #F8FAFC; border-radius: 4px;">
                </div>
            </div>
        `;
        document.getElementById('sysModalInput').style.display = 'none';

        document.getElementById('sysModalFooter').innerHTML = `
            <button class="action-btn large btn-danger" onclick="AppModal._handleResolve(null)">Cancelar</button>
            <button class="action-btn large btn-success" id="btnSalvarQuick">💾 Salvar</button>
        `;

        document.getElementById('btnSalvarQuick').onclick = () => {
            resolve({
                label: document.getElementById('quick_label').value,
                valorPadrao: document.getElementById('quick_default').value
            });
            modal.style.display = 'none';
        };

        modal.style.display = 'flex';
        setTimeout(() => document.getElementById('quick_label').focus(), 100);
    });
};
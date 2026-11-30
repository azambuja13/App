/**
 * API CLIENT - Calculadora de Precificação
 *
 * Sistema de integração com backend PostgreSQL para isolamento de dados por cliente.
 * Cada licença possui seus próprios eventos, ingredientes e despesas.
 */

// ============================================================================
// CONFIGURAÇÃO
// ============================================================================

const API_CONFIG = {
    // Usar auto-detecção de ambiente do app-config.js
    get baseURL() {
        return window.APP_CONFIG?.backend?.baseURL || 'https://precificacao-api-production.up.railway.app';
    },
    licenseKey: null,

    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'X-License-Key': this.licenseKey
        };
    }
};

// ============================================================================
// CLASSE DE GERENCIAMENTO DA API
// ============================================================================

class PrecificacaoAPI {
    constructor() {
        // Lê o endereço da API na hora de cada chamada (pode mudar para o domínio próprio depois do teste)
        Object.defineProperty(this, 'baseURL', { get: () => API_CONFIG.baseURL, configurable: true });
        this.licenseKey = API_CONFIG.licenseKey;
    }

    setLicenseKey(key) {
        this.licenseKey = key;
        API_CONFIG.licenseKey = key;
    }

    async refreshAccessToken() {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
            throw Object.assign(new Error('Token inválido ou expirado'), { sessaoEncerrada: true });
        }

        // nov/2026: a renovação pode falhar por três motivos diferentes, e cada um pede uma saída:
        //  - sem internet (o fetch nem respondeu): segue o caminho do modo offline;
        //  - o servidor recusou (401): a sessão acabou (7 dias desde a senha, senha trocada em outro
        //    aparelho, pessoa da equipe desativada) → pedir a senha de novo, sem recarregar a tela;
        //  - servidor com problema (5xx/429): erro passageiro, tentar de novo depois.
        console.log('🔄 Tentando renovar accessToken...');
        let response;
        try {
            response = await fetch(`${this.baseURL}/api/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-License-Key': this.licenseKey
                },
                body: JSON.stringify({ refreshToken })
            });
        } catch (e) {
            console.warn('⚠️ Sem conexão para renovar o acesso:', e && e.message);
            throw Object.assign(new Error('Sem internet: não foi possível renovar o acesso.'), { __network: true });
        }
        let result = null;
        try { result = await response.json(); } catch (e) { /* resposta sem JSON */ }

        if (response.ok && result && result.success && result.data?.accessToken) {
            localStorage.setItem('accessToken', result.data.accessToken);
            if (result.data.refreshToken) {
                localStorage.setItem('refreshToken', result.data.refreshToken);
            }
            // Notificar consumidores que o token foi renovado (ex.: websocket)
            try {
                window.dispatchEvent(new CustomEvent('auth:tokenRefreshed', {
                    detail: { accessToken: result.data.accessToken }
                }));
            } catch (_) {}
            console.log('✅ AccessToken renovado com sucesso');
            return result.data.accessToken;
        }
        console.error('❌ Erro ao renovar token: status', response.status);
        if (response.status === 400 || response.status === 401 || response.status === 403) {
            throw Object.assign(new Error('Token inválido ou expirado'), { sessaoEncerrada: true });
        }
        throw new Error('Não foi possível renovar o acesso agora. Tente de novo em instantes.');
    }

    /** Só pede a senha de novo com o app já aberto (na tela de login quem cuida é o próprio login) */
    _podePedirSenha() {
        // app aberto = as abas já estão na tela (a marca 'authenticated' sozinha também aparece na tela de login)
        try { return typeof document !== 'undefined' && !!document.body && sessionStorage.getItem('authenticated') === 'true' && !!document.querySelector('[data-tab]'); } catch (e) { return false; }
    }

    /** Dados do token guardado (sem conferir assinatura): só para saber de quem é a sessão */
    _donoDoToken(token) {
        try { const p = JSON.parse(atob(String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return { id: p.id || null, mid: p.mid || null, email: p.email || '' }; }
        catch (e) { return { id: null, mid: null, email: '' }; }
    }

    /**
     * Renova o acesso; se a sessão acabou, pede a senha por cima da tela (uma janela só, mesmo com
     * várias chamadas esperando). Resolve quando há um token novo; rejeita se a pessoa preferir sair.
     */
    async _renovarOuEntrar() {
        try { return await this.refreshAccessToken(); }
        catch (e) {
            if (!e || !e.sessaoEncerrada || !this._podePedirSenha()) throw e;
            const entrou = await this._entrarDeNovo();
            if (entrou) return localStorage.getItem('accessToken');
            throw Object.assign(new Error('Sua sessão venceu. Entre de novo para continuar.'), { sessaoEncerrada: true });
        }
    }

    /** Janela "Sua sessão venceu": resolve true depois de entrar, false se a pessoa escolher sair */
    _entrarDeNovo() {
        if (this._pedindoSenha) return this._pedindoSenha;
        const antes = this._donoDoToken(localStorage.getItem('accessToken'));
        // pessoa da equipe entra com o próprio e-mail (o token leva o do dono da conta)
        let emailInicial = antes.email;
        if (antes.mid) { const eu = this.ultimo('/api/team/me'); emailInicial = (eu && eu.data && eu.data.member && eu.data.member.email) || ''; }
        const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        this._pedindoSenha = new Promise(resolve => {
            const ov = document.createElement('div');
            ov.setAttribute('data-testid', 'sessao-vencida');
            // o papel de janela fica no cartão: no celular o CSS do app põe margem e altura máxima em [role="dialog"]
            ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(17,24,39,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
            const campo = 'width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:10px;padding:12px;font-size:16px;margin-top:4px;color:#111827;background:#fff';
            ov.innerHTML = '<form role="dialog" aria-modal="true" aria-labelledby="sv-titulo" style="background:#fff;color:#111827;border-radius:16px;max-width:400px;width:100%;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.35)" novalidate>' +
                '<h2 id="sv-titulo" style="margin:0 0 6px;font-size:20px;font-weight:700">Sua sessão venceu</h2>' +
                '<p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:#4b5563">Digite a senha para continuar. O que está na tela continua aqui e a ação que você pediu é repetida depois de entrar.</p>' +
                '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:10px">E-mail<input data-testid="sv-email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" style="' + campo + '" value="' + esc(emailInicial) + '"></label>' +
                '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:6px">Senha<input data-testid="sv-senha" type="password" autocomplete="current-password" style="' + campo + '"></label>' +
                '<div data-testid="sv-erro" role="alert" style="display:none;margin:8px 0 0;font-size:14px;color:#b91c1c"></div>' +
                '<button data-testid="sv-entrar" type="submit" style="width:100%;margin-top:14px;padding:13px;border:0;border-radius:10px;background:#ea580c;color:#fff;font-size:16px;font-weight:700;cursor:pointer">Entrar</button>' +
                '<button data-testid="sv-sair" type="button" style="width:100%;margin-top:8px;padding:11px;border:1px solid #d1d5db;border-radius:10px;background:#fff;color:#374151;font-size:15px;cursor:pointer">Sair (o que não foi salvo se perde)</button>' +
                '</form>';
            const q = t => ov.querySelector('[data-testid="' + t + '"]');
            const erro = msg => { const e = q('sv-erro'); e.textContent = msg || ''; e.style.display = msg ? 'block' : 'none'; };
            const fim = ok => { try { ov.remove(); } catch (e) {} this._pedindoSenha = null; resolve(ok); };
            q('sv-sair').onclick = () => { fim(false); try { sessionStorage.removeItem('authenticated'); } catch (e) {} try { location.reload(); } catch (e) {} };
            ov.querySelector('form').onsubmit = async ev => {
                ev.preventDefault();
                const email = q('sv-email').value.trim().toLowerCase(), senha = q('sv-senha').value;
                if (!email || !senha) { erro('Digite o e-mail e a senha.'); return; }
                const botao = q('sv-entrar'); botao.disabled = true; botao.textContent = 'Entrando…'; erro('');
                try {
                    const r = await fetch(`${this.baseURL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: senha }) });
                    let j = null; try { j = await r.json(); } catch (e) { /* sem JSON */ }
                    const d = j && j.data;
                    if (r.ok && j && j.success && d && d.accessToken) {
                        const novo = this._donoDoToken(d.accessToken);
                        // Outra conta: os dados na tela são da conta anterior; trocar de conta é pelo "Sair"
                        if (antes.id && (novo.id !== antes.id || (novo.mid || null) !== (antes.mid || null))) {
                            erro('Este e-mail é de outra conta. Para trocar de conta, toque em "Sair".');
                        } else {
                            localStorage.setItem('accessToken', d.accessToken);
                            if (d.refreshToken) localStorage.setItem('refreshToken', d.refreshToken);
                            try { window.dispatchEvent(new CustomEvent('auth:tokenRefreshed', { detail: { accessToken: d.accessToken } })); } catch (_) {}
                            fim(true); return;
                        }
                    } else if (r.status === 429) erro('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
                    else erro((j && j.message) || 'Não foi possível entrar. Confira o e-mail e a senha.');
                } catch (e) { erro('Sem internet. Confira a conexão e tente de novo.'); }
                botao.disabled = false; botao.textContent = 'Entrar';
            };
            document.body.appendChild(ov);
            setTimeout(() => { try { (emailInicial ? q('sv-senha') : q('sv-email')).focus(); } catch (e) {} }, 50);
        });
        return this._pedindoSenha;
    }

    /**
     * fetch "cru" com o login do usuário (para PDF/arquivos que não são JSON).
     * Renova o accessToken sozinho quando vence (401/403) e tenta de novo uma vez —
     * antes, imprimir a proposta no iPhone depois de ~15 min dava erro.
     */
    async authFetch(endpointOrUrl, init = {}) {
        const url = /^https?:\/\//i.test(endpointOrUrl) ? endpointOrUrl : `${this.baseURL}${endpointOrUrl}`;
        const doFetch = () => {
            const token = localStorage.getItem('accessToken');
            return fetch(url, {
                ...init,
                headers: {
                    'X-License-Key': this.licenseKey,
                    ...(init.headers || {}),
                    // sempre o token atual (depois da renovação), mesmo se quem chamou passou um antigo
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                }
            });
        };
        let response = await doFetch();
        if (response.status === 401 || response.status === 403) {
            let premium = false;
            try { const peek = await response.clone().json(); premium = !!(peek && peek.code === 'PREMIUM_REQUIRED'); } catch (e) {}
            if (!premium) {
                await this._renovarOuEntrar();
                response = await doFetch();
            }
        }
        return response;
    }

    /**
     * ⚡ nov/2026: a mesma consulta (GET) pedida por duas telas ao mesmo tempo, ou de novo em
     * menos de 2,5 s, usa uma só requisição. Qualquer gravação (POST/PUT/PATCH/DELETE) zera isso.
     * Também guarda a última resposta de cada consulta (ultimo) para as telas abrirem na hora.
     */
    async request(endpoint, options = {}, isRetry = false) {
        // ⚡ nov/2026: as configurações vêm sem a cópia dos ingredientes (227 de 233 KB na conta medida);
        // os ingredientes já vêm de /api/ingredients. API antiga ignora o parâmetro e responde como antes.
        if (endpoint === '/api/user-settings') endpoint = '/api/user-settings?sem=ingredientsDatabase,emMontagem';
        const method = String(options.method || 'GET').toUpperCase();
        if (!this._gets) { this._gets = new Map(); this._ultimo = new Map(); }
        if (method !== 'GET') { this._gets.clear(); return this._request(endpoint, options, isRetry); }
        if (isRetry || options.body || options.noDedupe) return this._request(endpoint, options, isRetry);
        const chave = (this.licenseKey || '') + '|' + endpoint;
        const hit = this._gets.get(chave);
        const copia = v => { try { return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)); } catch (e) { return v; } };
        if (hit && hit.p) return hit.p.then(copia);
        if (hit && Date.now() - hit.t < 2500) return Promise.resolve(copia(hit.v));
        const p = this._request(endpoint, options, isRetry);
        const reg = { p };
        this._gets.set(chave, reg);
        p.then(v => {
            if (this._gets.get(chave) === reg) this._gets.set(chave, { v, t: Date.now() });
            this._ultimo.set(chave, v);
        }, () => { if (this._gets.get(chave) === reg) this._gets.delete(chave); });
        return p;
    }

    /** Última resposta recebida desta consulta nesta sessão (ou null) — para mostrar na hora e atualizar depois */
    ultimo(endpoint) {
        const v = this._ultimo && this._ultimo.get((this.licenseKey || '') + '|' + endpoint);
        return v === undefined ? null : v;
    }

    async _request(endpoint, options = {}, isRetry = false) {
        const url = `${this.baseURL}${endpoint}`;
        const method = String(options.method || 'GET').toUpperCase();
        const OC = window.OfflineCache;

        // Obter accessToken do localStorage
        const accessToken = localStorage.getItem('accessToken');

        // Tempo limite: consultas 20 s; envios 60 s; operações longas passam options.timeoutMs
        const { timeoutMs: optTimeout, semCopiaOffline, ...fetchOptions } = options;
        const timeoutMs = optTimeout || (method === 'GET' ? 20000 : 60000);

        const config = {
            ...fetchOptions,
            headers: {
                'Content-Type': 'application/json',
                'X-License-Key': this.licenseKey,
                ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
                ...options.headers
            }
        };

        try {
            // Só erro do fetch conta como "sem internet" (GET tenta 2 vezes).
            // Tempo esgotado num envio (POST/PUT/DELETE) NÃO é "sem internet": o servidor
            // pode ter recebido e ainda estar processando — não dá para afirmar que falhou.
            const offlineNow = () => typeof navigator !== 'undefined' && navigator.onLine === false;
            const fetchOnce = async () => {
                const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                let timedOut = false;
                const timer = ctrl ? setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs) : null;
                try { return await fetch(url, ctrl ? { ...config, signal: ctrl.signal } : config); }
                catch (e) {
                    if (timedOut && method !== 'GET' && !offlineNow()) {
                        const t = new Error('O servidor demorou para responder. Confira se a ação foi concluída antes de tentar de novo.');
                        t.__timeout = true;
                        throw t;
                    }
                    e.__network = true; throw e;
                }
                finally { if (timer) clearTimeout(timer); }
            };
            let response;
            try { response = await fetchOnce(); }
            catch (e1) {
                if (method !== 'GET' || !e1.__network || offlineNow()) throw e1;
                await new Promise(r => setTimeout(r, 1200));
                response = await fetchOnce();
            }
            // Respondeu: tem conexão
            if (OC) OC.setOffline(false);

            // Verificar se a resposta é 429 (Rate Limit)
            if (response.status === 429) {
                console.warn('⚠️ Rate limit atingido (429) - aguardando antes de tentar novamente');
                throw new Error('Rate limit atingido. Por favor, aguarde alguns segundos.');
            }

            // Verificar se é 403 (Token inválido/expirado)
            // (402/PREMIUM_REQUIRED não é login vencido; versões antigas da API mandavam 403)
            let premiumBlock = false;
            if (response.status === 403) {
                try { const peek = await response.clone().json(); premiumBlock = !!(peek && peek.code === 'PREMIUM_REQUIRED'); } catch (e) {}
            }
            if (response.status === 403 && !isRetry && !premiumBlock) {
                console.warn('⚠️ Token expirado (403) - tentando renovar...');
                try {
                    await this._renovarOuEntrar();
                } catch (refreshError) {
                    console.error('❌ Falha ao renovar token:', refreshError && refreshError.message);
                    // sem internet e "preferiu sair" seguem com o próprio texto; o resto como antes
                    if (refreshError && (refreshError.__network || refreshError.sessaoEncerrada && this._podePedirSenha())) throw refreshError;
                    throw new Error(refreshError && !refreshError.sessaoEncerrada && refreshError.message ? refreshError.message : 'Token inválido ou expirado');
                }
                // Tentar novamente com novo token
                return this.request(endpoint, options, true);
            }

            // Tentar fazer parse do JSON
            let data;
            try {
                data = await response.json();
            } catch (jsonError) {
                // Conexão caiu no meio da leitura (TypeError/AbortError) = sem internet
                if (jsonError && (jsonError.name === 'TypeError' || jsonError.name === 'AbortError') && method === 'GET') {
                    jsonError.__network = true;
                    throw jsonError;
                }
                // Se falhar o parse, pode ser HTML (erro do servidor)
                console.error('❌ Resposta não é JSON válido:', jsonError);
                throw new Error(`Erro no servidor (status ${response.status})`);
            }

            if (!response.ok) {
                // ✅ Preservar informações adicionais do erro (ex: ingredientes similares)
                const error = new Error(data.message || data.error || 'Erro na requisição');
                error.statusCode = response.status;
                if (data.code) error.code = data.code;
                if (data.similar) {
                    error.similar = data.similar; // Lista de ingredientes similares (409)
                }
                throw error;
            }

            // Modo offline: guarda a última resposta de cada consulta
            if (OC && method === 'GET' && !semCopiaOffline) OC.put(endpoint, data);
            return data;
        } catch (error) {
            // Sem internet: consultas usam a última cópia guardada; salvar avisa
            if (OC && error && error.__network) {
                OC.setOffline(true);
                if (method === 'GET') {
                    const cached = await OC.get(endpoint);
                    if (cached) {
                        console.warn('📴 [Offline] Usando cópia guardada de', endpoint);
                        OC.markServedFromCache(cached.at);
                        return cached.data;
                    }
                }
                const offErr = new Error(method === 'GET'
                    ? 'Sem internet e sem cópia guardada destes dados neste aparelho.'
                    : 'Sem internet: não foi possível salvar. Conecte-se e tente de novo.');
                offErr.offline = true;
                throw offErr;
            }
            // Logar message/statusCode/stack explicitamente: o bridge nativo do Capacitor (app iOS)
            // serializa objetos Error como "{}" no console, escondendo a causa real.
            console.error('❌ Erro na API:', error && error.message ? error.message : String(error), error && error.statusCode ? `(status ${error.statusCode})` : '(sem status - possível erro de rede/CORS/JSON)');
            if (error && error.stack) {
                console.error('❌ Stack:', error.stack);
            }
            throw error;
        }
    }

    // EVENTOS
    async getEvents() {
        // ⚡ Lista leve (nov/2026): sem o estado completo; o evento inteiro vem em getEvent(id)
        return this.request('/api/events?lite=1');
    }

    async getEvent(eventId) {
        return this.request(`/api/events/${eventId}`);
    }

    async createEvent(event) {
        return this.request('/api/events', {
            method: 'POST',
            body: JSON.stringify(event)
        });
    }

    async updateEvent(eventId, event) {
        return this.request(`/api/events/${eventId}`, {
            method: 'PUT',
            body: JSON.stringify(event)
        });
    }

    async deleteEvent(eventId) {
        return this.request(`/api/events/${eventId}`, {
            method: 'DELETE'
        });
    }

    // INGREDIENTES
    async getIngredients() {
        return this.request('/api/ingredients');
    }

    async getDefaultIngredients() {
        // Buscar ingredientes padrão (para modo OFFLINE)
        return this.request('/api/public/default-ingredients');
    }

    async initializeIngredientsFromPublic() {
        return this.request('/api/ingredients/initialize-from-public', {
            method: 'POST'
        });
    }

    async createIngredient(ingredient, force = false) {
        const url = force ? '/api/ingredients?force=true' : '/api/ingredients';
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(ingredient)
        });
    }

    async updateIngredient(ingredientId, ingredient) {
        return this.request(`/api/ingredients/${ingredientId}`, {
            method: 'PUT',
            body: JSON.stringify(ingredient)
        });
    }

    async deleteIngredient(ingredientId) {
        return this.request(`/api/ingredients/${ingredientId}`, {
            method: 'DELETE'
        });
    }

    // PRATOS (DISHES)
    async getDishes() {
        return this.request('/api/dishes');
    }

    // ⚡ OTIMIZADO: Buscar pratos com dados mínimos (sem ingredients/photos)
    // ⚡ nov/2026: as fotos eram 2,6 dos 2,7 MB desta resposta e vinham de novo a cada abertura.
    // Agora a lista vem só com o id da primeira foto (?fotos=ref) e cada foto fica guardada no aparelho
    // pelo id (a foto de um id nunca muda). Só as que faltam são buscadas. Quem chama recebe a lista
    // completa, com photoData, igual a antes. API antiga (ignora o parâmetro) ou aparelho sem a cópia
    // local: tudo como era.
    async getDishSummary() {
        // uma carga por vez: a segunda espera a primeira e já encontra as fotos na memória
        if (this._resumoPratos) { try { await this._resumoPratos; } catch (e) { /* a de agora tenta de novo */ } }
        const p = this._resumoDePratos(); this._resumoPratos = p;
        try { return await p; } finally { if (this._resumoPratos === p) this._resumoPratos = null; }
    }

    async _resumoDePratos() {
        const OC = window.OfflineCache;
        if (!OC || !OC.get || !OC.put) return this.request('/api/dishes/summary');
        const r = await this.request('/api/dishes/summary?fotos=ref');
        const pratos = r && (r.data || r.dishes);
        if (!r || r.fotos !== 'ref' || !Array.isArray(pratos)) return r;
        if (!this._fotosPrato) this._fotosPrato = new Map();
        const mem = this._fotosPrato, chave = id => 'foto-prato|' + id;
        const fotos = []; pratos.forEach(d => (d.photos || []).forEach(f => { if (f && f.id && !f.photoData) fotos.push(f); }));
        // 1) memória desta sessão, 2) cópia guardada no aparelho
        await Promise.all(fotos.filter(f => !mem.has(f.id)).map(async f => {
            const g = await OC.get(chave(f.id)); if (g && typeof g.data === 'string' && g.data) mem.set(f.id, g.data);
        }));
        // 3) o que falta vem do servidor, 20 fotos por chamada, 3 chamadas por vez (sem guardar a resposta inteira)
        const faltam = [...new Set(fotos.filter(f => !mem.has(f.id)).map(f => f.id))];
        const lotes = []; for (let i = 0; i < faltam.length; i += 20) lotes.push(faltam.slice(i, i + 20));
        const buscar = async ids => {
            try {
                const resp = await this._request('/api/dishes/photos?ids=' + ids.join(','), { semCopiaOffline: true });
                ((resp && resp.data) || []).forEach(f => { if (f && f.id && f.photoData) { mem.set(f.id, f.photoData); OC.put(chave(f.id), f.photoData); } });
            } catch (e) { console.warn('⚠️ [Pratos] Não consegui buscar algumas fotos agora:', e && e.message); }
        };
        for (let i = 0; i < lotes.length; i += 3) await Promise.all(lotes.slice(i, i + 3).map(buscar));
        fotos.forEach(f => { const v = mem.get(f.id); if (v) f.photoData = v; });
        // foto que não veio (sem internet, por exemplo): o prato fica sem foto nesta carga, em vez de uma imagem quebrada
        pratos.forEach(d => { if (Array.isArray(d.photos)) d.photos = d.photos.filter(f => !f || f.photoData || !f.id); });
        return r;
    }

    // Buscar prato específico por ID (com ingredients e photos)
    async getDish(dishId) {
        return this.request(`/api/dishes/${dishId}`);
    }

    // Ajustar os pratos ao CMV desejado ({ cmvPct, scope: 'above'|'all', dryRun })
    async applyDishCmv(body) {
        return this.request('/api/dishes/apply-cmv', { method: 'POST', body: JSON.stringify(body), timeoutMs: 90000 });
    }

    async createDish(dish) {
        return this.request('/api/dishes', {
            method: 'POST',
            body: JSON.stringify(dish)
        });
    }

    async initializeDishesFromPublic() {
        return this.request('/api/dishes/initialize-from-public', {
            method: 'POST'
        });
    }

    async updateDish(dishId, dish) {
        return this.request(`/api/dishes/${dishId}`, {
            method: 'PUT',
            body: JSON.stringify(dish)
        });
    }

    async deleteDish(dishId) {
        return this.request(`/api/dishes/${dishId}`, {
            method: 'DELETE'
        });
    }

    async duplicateDish(dishId) {
        return this.request(`/api/dishes/${dishId}/duplicate`, {
            method: 'POST'
        });
    }

    async recalculateDishCosts() {
        return this.request('/api/dishes/recalculate-costs', {
            method: 'POST',
            timeoutMs: 180000
        });
    }

    // CARDÁPIOS (SAVED MENUS)
    async getSavedMenus() {
        return this.request('/api/savedMenus');
    }

    async createSavedMenu(menu) {
        return this.request('/api/savedMenus', {
            method: 'POST',
            body: JSON.stringify(menu)
        });
    }

    async updateSavedMenu(menuId, menu) {
        return this.request(`/api/savedMenus/${menuId}`, {
            method: 'PUT',
            body: JSON.stringify(menu)
        });
    }

    async deleteSavedMenu(menuId) {
        return this.request(`/api/savedMenus/${menuId}`, {
            method: 'DELETE'
        });
    }

    async duplicateSavedMenu(menuId) {
        return this.request(`/api/savedMenus/${menuId}/duplicate`, {
            method: 'POST'
        });
    }

    // CLIENTES
    async getClients() {
        // ⚡ Lista leve: as propostas de cada cliente vêm só com status/etapa (sem fotos)
        return this.request('/api/clients?lite=1');
    }

    async createClient(client) {
        return this.request('/api/clients', {
            method: 'POST',
            body: JSON.stringify(client)
        });
    }

    async updateClient(clientId, client) {
        return this.request(`/api/clients/${clientId}`, {
            method: 'PUT',
            body: JSON.stringify(client)
        });
    }

    // CRM (etapa 1): funil e linha do tempo
    // opts.lite: propostas do cliente só com título, etapa, data e valor (ficha do cliente)
    async getClient(clientId, opts) {
        return this.request(`/api/clients/${clientId}` + (opts && opts.lite ? '?lite=1' : ''));
    }

    async updateClientStage(clientId, stage, lostReason) {
        return this.request(`/api/clients/${clientId}/stage`, {
            method: 'PATCH',
            body: JSON.stringify({ stage, lostReason })
        });
    }

    async updateProposalStage(proposalId, stage, lostReason) {
        return this.request(`/api/proposals/${proposalId}/stage`, {
            method: 'PATCH',
            body: JSON.stringify({ stage, lostReason })
        });
    }

    async getClientActivities(clientId) {
        return this.request(`/api/clients/${clientId}/activities`);
    }

    async addClientActivity(clientId, activity) {
        return this.request(`/api/clients/${clientId}/activities`, {
            method: 'POST',
            body: JSON.stringify(activity)
        });
    }

    async deleteClientActivity(clientId, activityId) {
        return this.request(`/api/clients/${clientId}/activities/${activityId}`, {
            method: 'DELETE'
        });
    }

    // CRM (etapa 2): tarefas e lembretes
    async getTasks(params = {}) {
        const q = new URLSearchParams();
        if (params.status) q.set('status', params.status);
        if (params.clientId) q.set('clientId', params.clientId);
        const qs = q.toString();
        return this.request('/api/tasks' + (qs ? '?' + qs : ''));
    }

    async createTask(task) {
        return this.request('/api/tasks', { method: 'POST', body: JSON.stringify(task) });
    }

    async updateTask(taskId, fields) {
        return this.request(`/api/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(fields) });
    }

    async deleteTask(taskId) {
        return this.request(`/api/tasks/${taskId}`, { method: 'DELETE' });
    }

    // Limpar lembretes: conclui todas as tarefas abertas ({ scope: 'all'|'overdue', clientId? })
    async clearTasks(body = {}) {
        return this.request('/api/tasks/clear', { method: 'POST', body: JSON.stringify(body) });
    }

    // CRM etapa 3 - modelos de mensagem (WhatsApp) e relatórios
    async getMessageTemplates() {
        return this.request('/api/message-templates');
    }

    async saveMessageTemplate(key, data) {
        return this.request(`/api/message-templates/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(data) });
    }

    async deleteMessageTemplate(key) {
        return this.request(`/api/message-templates/${encodeURIComponent(key)}`, { method: 'DELETE' });
    }

    async saveReviewLink(reviewLink) {
        return this.request('/api/message-templates/review-link', { method: 'PUT', body: JSON.stringify({ reviewLink }) });
    }

    async getCrmReports(params = {}) {
        const q = new URLSearchParams();
        if (params.from) q.set('from', params.from);
        if (params.to) q.set('to', params.to);
        const qs = q.toString();
        return this.request('/api/crm/reports' + (qs ? '?' + qs : ''));
    }

    async deleteClient(clientId) {
        return this.request(`/api/clients/${clientId}`, {
            method: 'DELETE'
        });
    }

    // EMPRESA (COMPANY)
    async getCompany() {
        const r = await this.request('/api/company');
        this._lembrarFotosDaEmpresa(r);
        return r;
    }

    // ------------------------------------------------------------------------------------------
    // Fotos da empresa por referência (nov/2026). Cada proposta guardava uma cópia das três fotos
    // da empresa (~650 KB em base64), que ia e voltava a cada abrir e salvar. Com ?v=2 o servidor
    // manda a marca "@empresa" no lugar da foto que é igual à do cadastro; aqui a marca vira a foto
    // de verdade (que o app já carregou com os dados da empresa) antes de entregar a proposta para
    // as telas, e a foto igual à do cadastro volta a ser marca antes de enviar. As telas não mudam.
    // Foto diferente da atual (proposta antiga) vai e volta inteira, como sempre.
    // ------------------------------------------------------------------------------------------
    _lembrarFotosDaEmpresa(resposta) {
        // Só envia a marca quando a API diz que entende; uma API antiga guardaria o texto "@empresa" no lugar da foto.
        if (resposta && resposta.fotosPorReferencia === true) this._servidorEntendeMarca = true;
        const c = resposta && (resposta.data || resposta.company);
        if (c && typeof c === 'object' && ('photo1' in c || 'photo2' in c || 'photo3' in c)) {
            this._fotosEmpresa = { companyPhoto1: c.photo1 || null, companyPhoto2: c.photo2 || null, companyPhoto3: c.photo3 || null };
        }
    }

    _temMarcaDeFoto(p) {
        return !!p && typeof p === 'object' && (p.companyPhoto1 === '@empresa' || p.companyPhoto2 === '@empresa' || p.companyPhoto3 === '@empresa');
    }

    /** Resposta do servidor → proposta com as fotos da empresa de verdade (para as telas) */
    async _comFotosDaEmpresa(resposta) {
        const p = resposta && (resposta.data || resposta.proposal);
        if (!this._temMarcaDeFoto(p)) return resposta;
        if (!this._fotosEmpresa) { try { await this.getCompany(); } catch (e) { /* sem internet e sem cópia: a marca fica e volta intacta ao salvar */ } }
        const f = this._fotosEmpresa;
        if (f) ['companyPhoto1', 'companyPhoto2', 'companyPhoto3'].forEach(k => { if (p[k] === '@empresa') p[k] = f[k] || null; });
        return resposta;
    }

    /** Corpo do envio: foto igual à do cadastro da empresa vira a marca (cópia; não mexe no objeto da tela) */
    _corpoSemFotosDaEmpresa(proposal) {
        const f = this._fotosEmpresa, pd = proposal && proposal.proposalData;
        if (!this._servidorEntendeMarca || !f || !pd || typeof pd !== 'object') return proposal;
        let novo = null;
        ['companyPhoto1', 'companyPhoto2', 'companyPhoto3'].forEach(k => {
            if (typeof pd[k] === 'string' && pd[k].length > 300 && f[k] && pd[k] === f[k]) { novo = novo || { ...pd }; novo[k] = '@empresa'; }
        });
        return novo ? { ...proposal, proposalData: novo } : proposal;
    }

    async updateCompany(companyData) {
        const r = await this._atualizarEmpresa(companyData);
        if (r && r.success) this._lembrarFotosDaEmpresa(r);
        return r;
    }

    async _atualizarEmpresa(companyData) {
        return this.request('/api/company', {
            method: 'PUT',
            body: JSON.stringify(companyData)
        });
    }

    // PROPOSTAS
    async getProposals() {
        // ⚡ Lista leve: sem fotos em base64; a proposta inteira vem em getProposal(id)
        // lite=2 (nov/2026): além das fotos, sem a ficha de ingredientes de cada prato, que vinha três vezes por
        // proposta (70% do tamanho da lista). Editar, duplicar e a compra sugerida buscam a proposta completa.
        return this.request('/api/proposals?lite=2');
    }

    // ⚡ ?v=2 (nov/2026): a resposta vem só com os campos soltos, sem a segunda cópia inteira em
    // "proposalData" (com as fotos, dobrava o tamanho: até 3,2 MB por proposta). API antiga ignora o parâmetro.
    async getProposal(proposalId) {
        return this._comFotosDaEmpresa(await this.request(`/api/proposals/${proposalId}?v=2`));
    }

    async createProposal(proposal) {
        return this._comFotosDaEmpresa(await this.request('/api/proposals?v=2', {
            method: 'POST',
            body: JSON.stringify(this._corpoSemFotosDaEmpresa(proposal))
        }));
    }

    async updateProposal(proposalId, proposal) {
        return this._comFotosDaEmpresa(await this.request(`/api/proposals/${proposalId}?v=2`, {
            method: 'PUT',
            body: JSON.stringify(this._corpoSemFotosDaEmpresa(proposal))
        }));
    }

    async deleteProposal(proposalId) {
        return this.request(`/api/proposals/${proposalId}`, {
            method: 'DELETE'
        });
    }

    async duplicateProposal(proposalId) {
        return this._comFotosDaEmpresa(await this.request(`/api/proposals/${proposalId}/duplicate?v=2`, {
            method: 'POST'
        }));
    }
}

// ============================================================================
// INSTÂNCIA GLOBAL DA API
// ============================================================================

const api = new PrecificacaoAPI();

// ============================================================================
// HELPERS PARA INDEXEDDB
// ============================================================================

/**
 * Abre conexão com IndexedDB
 */
function openIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('precificacao_db', 3);

        request.onerror = () => {
            console.warn('IndexedDB não disponível');
            reject(request.error);
        };

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onupgradeneeded = () => {
            // Não fazer nada - o banco já deve existir
        };

        // Timeout de 2 segundos
        setTimeout(() => reject(new Error('Timeout ao abrir IndexedDB')), 2000);
    });
}

/**
 * Busca todos os registros de uma object store
 */
function getAllFromStore(db, storeName) {
    return new Promise((resolve, reject) => {
        try {
            if (!db.objectStoreNames.contains(storeName)) {
                console.warn(`Object store "${storeName}" não existe`);
                resolve([]);
                return;
            }

            const transaction = db.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onsuccess = () => {
                resolve(request.result || []);
            };

            request.onerror = () => {
                console.warn(`Erro ao ler ${storeName}:`, request.error);
                resolve([]);
            };
        } catch (error) {
            console.warn(`Erro ao acessar ${storeName}:`, error);
            resolve([]);
        }
    });
}

// ============================================================================
// MIGRAÇÃO DE DADOS DO LOCALSTORAGE PARA O BACKEND
// ============================================================================

async function migrateLocalStorageToBackend() {
    // ✅ nov/2026: utils/offline-migration.js. Lê também o IndexedDB do plano Offline (que o bloqueador
    // escondia), não duplica, remapeia os ingredientes dos pratos, NUNCA apaga os dados do aparelho
    // e só marca como migrado quando tudo subiu (com falha, tenta de novo no próximo login).
    if (!window.OfflineMigration) {
        console.warn('⚠️ OfflineMigration não carregado - dados locais ficam no aparelho');
        return;
    }
    try {
        const r = await window.OfflineMigration.automatico();
        if (r && r.ok === true) localStorage.setItem('migrated_to_backend', 'true');
        console.log('💾 [Dados deste computador]', r);
        return r;
    } catch (error) {
        console.warn('⚠️ Envio dos dados deste computador falhou (fica no aparelho; tenta de novo no próximo login):', error);
    }
}

// ============================================================================
// GERENCIADOR DE EVENTOS
// ============================================================================

class EventManager {
    constructor(api) {
        this.api = api;
        this.events = [];
        this.loading = false;
        this.cacheTime = null;
        this.cacheTTL = 5 * 60 * 1000; // 5 minutos
    }

    async loadEvents() {
        this.loading = true;
        try {
            const result = await this.api.getEvents();
            // API retorna { success: true, data: [...], count: N }
            const events = result.data || result.events || [];
            this.events = events;
            this.cacheTime = Date.now();
            console.log(`☁️ ${this.events.length} eventos carregados do backend`);
            return this.events;
        } finally {
            this.loading = false;
        }
    }

    // Método compatível com SavedEventsManager local
    async getAll(forceReload = false) {
        const now = Date.now();
        const cacheValid = this.cacheTime && (now - this.cacheTime < this.cacheTTL);

        // Se cache válido e não forçar reload, retornar do cache
        if (!forceReload && cacheValid && this.events.length >= 0) {
            console.log('📦 [EventManager] Cache hit - retornando do cache');
            return this.events;
        }

        // Cache inválido ou forçando reload
        console.log('🔄 [EventManager] Cache miss - carregando do backend...');
        await this.loadEvents();
        return this.events;
    }

    // Invalida cache manualmente
    invalidateCache() {
        this.cacheTime = null;
        console.log('🗑️ [EventManager] Cache invalidado');
    }

    async saveEvent(eventData) {
        // Mapear para estrutura esperada pela API
        const event = {
            id: eventData.id || undefined,
            name: eventData.name || eventData.nomeEvento || 'Novo Evento',
            eventDate: eventData.date || eventData.dataEvento || eventData.eventDate || null,
            location: eventData.location || eventData.local || eventData.eventLocation || '',
            guests: parseInt(eventData.numeroConvidados || eventData.guests || eventData.data?.guests || 0),
            monthsUntilEvent: parseInt(eventData.mesesAteEvento || eventData.monthsUntilEvent || eventData.data?.monthsUntilEvent || 0),
            totalWithInflation: eventData.results?.totalWithInflation || 0,
            totalWithMargin: eventData.results?.totalWithMargin || 0,
            pricePerPerson: eventData.results?.pricePerPerson || 0,
            stateData: eventData // Salvar estado completo (inclui support, labor, transport)
        };

        // Se tem ID, atualizar evento existente; senão, criar novo
        // ✅ FIX: updateEvent lança exceção (404) quando o evento ainda não existe no backend
        // (ex: evento NOVO, cujo ID já vem pré-gerado pelo CloudStorageAdapter) — por isso o
        // fallback para createEvent precisa estar num catch, não só num "if (!result.success)".
        let result;
        if (event.id) {
            try {
                result = await this.api.updateEvent(event.id, event);
            } catch (updateError) {
                console.log('ℹ️ updateEvent falhou (provavelmente evento novo, ainda não existe no backend) - criando:', updateError.message);
                result = { success: false };
            }
            if (!result.success) {
                // Evento não existe no backend ainda — criar com o mesmo ID
                result = await this.api.createEvent(event);
            }
        } else {
            result = await this.api.createEvent(event);
        }
        if (result.success) {
            // API retorna { success: true, data: event }
            // Verificar se evento já existe no cache
            const existingIndex = this.events.findIndex(e => e.id === result.data.id);
            if (existingIndex !== -1) {
                // Atualizar evento existente
                this.events[existingIndex] = result.data;
                window.dispatchEvent(new CustomEvent('events-updated', { detail: { action: 'update', event: result.data } }));
            } else {
                // Adicionar novo evento
                this.events.push(result.data);
                window.dispatchEvent(new CustomEvent('events-updated', { detail: { action: 'create', event: result.data } }));
            }
            this.cacheTime = Date.now(); // Atualizar cache time
        }
        return result;
    }

    async updateEvent(eventId, eventData) {
        // Mapear para estrutura esperada pela API
        const update = {
            name: eventData.name || eventData.nomeEvento,
            eventDate: eventData.date || eventData.dataEvento || eventData.eventDate || null,
            location: eventData.location || eventData.local || eventData.eventLocation || '',
            guests: parseInt(eventData.numeroConvidados || eventData.guests || eventData.data?.guests || 0),
            monthsUntilEvent: parseInt(eventData.mesesAteEvento || eventData.monthsUntilEvent || eventData.data?.monthsUntilEvent || 0),
            // Adicionar valores calculados no nível raiz para fácil acesso na listagem
            totalWithInflation: eventData.results?.totalWithInflation || 0,
            pricePerPerson: eventData.results?.pricePerPerson || 0,
            stateData: eventData
        };

        const result = await this.api.updateEvent(eventId, update);
        if (result.success) {
            const index = this.events.findIndex(e => e.id === eventId);
            if (index !== -1) {
                this.events[index] = result.data;
            }
        }
        return result;
    }

    async deleteEvent(eventId) {
        const result = await this.api.deleteEvent(eventId);
        if (result.success) {
            this.events = this.events.filter(e => e.id !== eventId);
        }
        return result;
    }

    getEventById(eventId) {
        // Procurar primeiro no cache em memória
        const cachedEvent = this.events.find(e => e.id === eventId);
        if (cachedEvent) {
            console.log('📦 Evento encontrado no cache:', eventId);
            return cachedEvent;
        }

        // Se não encontrou no cache, retornar null
        // (o CloudStorageAdapter vai criar novo)
        console.log('❌ Evento NÃO encontrado no cache:', eventId);
        return null;
    }

    async getEventByIdAsync(eventId, forceRefresh = false) {
        // Versão assíncrona que busca do backend se necessário
        // ✅ FIX: forceRefresh=true ignora o cache em memória e busca a versão atual
        // no backend. Sem isso, abrir um evento editado em OUTRO aparelho (ex: iOS → web)
        // devolvia a cópia antiga carregada junto com a lista.
        const cachedEvent = this.events.find(e => e.id === eventId);
        if (cachedEvent && !forceRefresh && !cachedEvent._lite) {
            return cachedEvent;
        }

        // Buscar do backend
        try {
            const result = await this.api.getEvent(eventId);
            if (result.success && result.data) {
                const index = this.events.findIndex(e => e.id === eventId);
                if (index !== -1) {
                    this.events[index] = result.data; // Atualizar cache com a versão do backend
                }
                return result.data;
            }
        } catch (error) {
            console.warn('⚠️ Erro ao buscar evento do backend:', error.message);
        }

        // Fallback: se o backend falhou, usar o cache (se houver; a cópia leve da lista não serve para carregar)
        return cachedEvent && !cachedEvent._lite ? cachedEvent : null;
    }
}

// ============================================================================
// GERENCIADOR DE INGREDIENTES
// ============================================================================

class IngredientManager {
    constructor(api) {
        this.api = api;
        this.ingredients = [];
        this.loading = false;
        this.initialized = false;
    }

    async loadIngredients() {
        // ⚡ Cache: Se já carregou, retorna sem fazer nova requisição
        if (this.ingredients.length > 0) {
            return this.ingredients;
        }

        this.loading = true;
        try {
            // ⚡ OTIMIZAÇÃO: Carregar ingredientes primeiro para verificar se usuário já tem
            const result = await this.api.getIngredients();
            const rawIngredients = result.data || result.ingredients || [];

            // ✅ Se usuário não tem ingredientes, carregar padrão diretamente
            if (rawIngredients.length === 0 && !this.initialized) {
                console.log('🔄 Primeira carga sem ingredientes - carregando base pública...');
                try {
                    // Carregar ingredientes padrão diretamente do endpoint público
                    const defaultResult = await this.api.getDefaultIngredients();
                    if (defaultResult.success && defaultResult.data) {
                        console.log(`✅ ${defaultResult.count} ingredientes padrão carregados`);
                        rawIngredients.length = 0;
                        rawIngredients.push(...defaultResult.data);
                    } else {
                        console.warn('⚠️ Nenhum ingrediente padrão encontrado');
                    }
                    this.initialized = true;
                } catch (error) {
                    console.error('❌ Erro ao carregar ingredientes padrão:', error.message);
                    this.initialized = true;
                }
            } else if (!this.initialized) {
                console.log(`⚡ Usuário já possui ${rawIngredients.length} ingredientes - pulando inicialização`);
                this.initialized = true;
            }

            // Mapear campos do PostgreSQL para frontend
            // Backend → Frontend:
            // - cost_per_unit (65.00) → costPerUnit (Custo/Un - valor da embalagem)
            // - unit_cost (0.07) → unitCost (Custo Unit. - valor por grama)
            // - loss_percentage (0.20) → loss/lossPercentage (Perda %)
            // - unit_size (1000) → unitSize (Tam. Un.)
            this.ingredients = rawIngredients.map(ing => ({
                ...ing,
                // PRIORIDADE CORRETA: costPerUnit (embalagem) → unitCost (por grama) → 0
                costPerUnit: parseFloat(ing.costPerUnit || ing.unitCost || 0),
                price: parseFloat(ing.costPerUnit || ing.unitCost || ing.price || 0),
                preco: parseFloat(ing.costPerUnit || ing.unitCost || ing.preco || 0),
                unitCost: parseFloat(ing.unitCost || 0), // Custo por grama
                unitSize: ing.unitSize ? parseFloat(ing.unitSize) : 0,
                loss: ing.lossPercentage ? parseFloat(ing.lossPercentage) : 0,
                lossPercentage: ing.lossPercentage ? parseFloat(ing.lossPercentage) : 0
            }));

            // Expor ingredientes em window.PrecificacaoAPI para compatibilidade
            if (window.PrecificacaoAPI) {
                window.PrecificacaoAPI.ingredientes = this.ingredients;
            }

            console.log(`✅ ${this.ingredients.length} ingredientes carregados`);
            return this.ingredients;
        } finally {
            this.loading = false;
        }
    }

    async addIngredient(ingredientData, force = false) {
        // Mapear para estrutura esperada pela API
        const ingredient = {
            name: ingredientData.name || ingredientData.nome || 'Ingrediente',
            unitCost: parseFloat(ingredientData.unitCost || ingredientData.costPerUnit || ingredientData.price || ingredientData.preco || 0),
            lossPercentage: parseFloat(ingredientData.lossPercentage || ingredientData.loss || ingredientData.perdaPercentual || 0),
            // Rendimento (x): antes não era enviado na criação e voltava para 1
            yieldMultiplier: parseFloat(ingredientData.yieldMultiplier ?? ingredientData.rendimento ?? 1) || 1,
            unit: ingredientData.unit || ingredientData.unidade || 'g',
            unitType: ingredientData.unitType || ingredientData.tipoUnidade || 'weight',
            category: ingredientData.category || ingredientData.categoria || 'Outros',
            costPerUnit: ingredientData.costPerUnit ? parseFloat(ingredientData.costPerUnit) : null,
            unitSize: ingredientData.unitSize ? parseFloat(ingredientData.unitSize) : null
        };

        const result = await this.api.createIngredient(ingredient, force);
        if (result.success) {
            // API retorna { success: true, data: ingredient }
            // Mapear resposta do backend (unitCost Decimal/string) para frontend (costPerUnit number)
            const mappedIngredient = {
                ...result.data,
                costPerUnit: parseFloat(result.data.costPerUnit || result.data.unitCost || 0),
                price: parseFloat(result.data.unitCost || result.data.price || 0),
                preco: parseFloat(result.data.unitCost || result.data.preco || 0),
                unitSize: result.data.unitSize ? parseFloat(result.data.unitSize) : 0,
                loss: result.data.lossPercentage ? parseFloat(result.data.lossPercentage) : 0,
                lossPercentage: result.data.lossPercentage ? parseFloat(result.data.lossPercentage) : 0,
                yieldMultiplier: result.data.yieldMultiplier ? parseFloat(result.data.yieldMultiplier) : 1
            };
            this.ingredients.push(mappedIngredient);
        }
        return result;
    }

    async updateIngredient(ingredientId, ingredientData) {
        // Mapear para estrutura esperada pela API
        // Usar ?? em vez de || para preservar valores 0 (zero é válido para perda)
        const update = {
            name: ingredientData.name || ingredientData.nome,
            unitCost: parseFloat(ingredientData.unitCost || ingredientData.costPerUnit || ingredientData.price || ingredientData.preco || 0),
            lossPercentage: parseFloat(ingredientData.lossPercentage ?? ingredientData.loss ?? ingredientData.perdaPercentual ?? 0),
            yieldMultiplier: parseFloat(ingredientData.yieldMultiplier ?? 1),
            unit: ingredientData.unit || ingredientData.unidade || 'g',
            unitType: ingredientData.unitType || ingredientData.tipoUnidade || 'weight',
            category: ingredientData.category || ingredientData.categoria || 'Outros',
            costPerUnit: ingredientData.costPerUnit ? parseFloat(ingredientData.costPerUnit) : undefined,
            unitSize: ingredientData.unitSize ? parseFloat(ingredientData.unitSize) : undefined
        };

        const result = await this.api.updateIngredient(ingredientId, update);
        if (result.success) {
            // Mapear resposta do backend (unitCost Decimal/string) para frontend (costPerUnit number)
            const mappedIngredient = {
                ...result.data,
                costPerUnit: parseFloat(result.data.costPerUnit || result.data.unitCost || 0),
                price: parseFloat(result.data.unitCost || result.data.price || 0),
                preco: parseFloat(result.data.unitCost || result.data.preco || 0),
                unitSize: result.data.unitSize ? parseFloat(result.data.unitSize) : 0,
                loss: result.data.lossPercentage ? parseFloat(result.data.lossPercentage) : 0,
                lossPercentage: result.data.lossPercentage ? parseFloat(result.data.lossPercentage) : 0
            };

            const index = this.ingredients.findIndex(i => i.id === ingredientId);
            if (index !== -1) {
                this.ingredients[index] = mappedIngredient;
            }
        }
        return result;
    }

    async deleteIngredient(ingredientId) {
        const result = await this.api.deleteIngredient(ingredientId);
        if (result.success) {
            this.ingredients = this.ingredients.filter(i => i.id !== ingredientId);
        }
        return result;
    }

    /**
     * Importar ingredientes em lote (para migração do localStorage)
     */
    async importBulk(ingredientsData) {
        try {
            const response = await fetch(`${this.api.baseURL}/ingredients/import-bulk`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.api.licenseKey}`
                },
                body: JSON.stringify({ ingredients: ingredientsData })
            });

            const result = await response.json();

            if (result.success) {
                // Atualizar cache local com ingredientes importados
                this.ingredients = [...this.ingredients, ...(result.data || [])];
                console.log(`✅ ${result.count} ingredientes importados para PostgreSQL`);
                if (result.skipped > 0) {
                    console.log(`⏭️  ${result.skipped} ingredientes pulados (duplicados)`);
                }
            }

            return result;
        } catch (error) {
            console.error('Erro ao importar ingredientes:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }
}

// ============================================================================
// GERENCIADOR DE PRATOS (DISHES)
// ============================================================================

class DishManager {
    constructor(api) {
        this.api = api;
        this.dishes = [];
        this.activeDishes = null; // ✅ Cache para pratos ativos
        this.loading = false;
        this.cacheTime = null;  // Timestamp do último carregamento
        this.CACHE_DURATION = 5 * 60 * 1000; // ⚡ 5 minutos de cache (aumentado de 2min)
    }

    async loadDishes(forceReload = false) {
        // Se já está carregando, aguardar
        if (this.loading) {
            console.log('⏳ [DishManager] Já carregando pratos, aguardando...');
            while (this.loading) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            return this.dishes;
        }

        this.loading = true;
        try {
            // ⚡ OTIMIZADO: Usar getDishSummary() para listagem (75% mais rápido)
            // Carrega apenas dados essenciais sem ingredients/photos (elimina N+1 queries)
            const result = await this.api.getDishSummary();
            this.dishes = result.data || result.dishes || [];
            this.activeDishes = null; // ✅ Invalidar cache de ativos ao recarregar
            this.cacheTime = Date.now(); // Atualizar tempo do cache
            console.log(`⚡ [DishManager] ${this.dishes.length} pratos carregados (modo otimizado)`);
            return this.dishes;
        } finally {
            this.loading = false;
        }
    }

    async saveDish(dishData) {
        const result = await this.api.createDish(dishData);
        if (result.success && result.data) {
            this.dishes.push(result.data);
            this.activeDishes = null; // ✅ Invalidar cache de ativos
            this.cacheTime = Date.now(); // Atualizar cache após criar
        }
        return result;
    }

    async updateDish(dishId, dishData) {
        const result = await this.api.updateDish(dishId, dishData);
        if (result.success && result.data) {
            const index = this.dishes.findIndex(d => d.id === dishId);
            if (index !== -1) {
                this.dishes[index] = result.data;
            }
            this.activeDishes = null; // ✅ Invalidar cache de ativos
            this.cacheTime = Date.now(); // Atualizar cache após editar
        }
        return result;
    }

    async deleteDish(dishId) {
        const result = await this.api.deleteDish(dishId);
        if (result.success) {
            this.dishes = this.dishes.filter(d => d.id !== dishId);
            this.activeDishes = null; // ✅ Invalidar cache de ativos
            this.cacheTime = Date.now(); // Atualizar cache após deletar
        }
        return result;
    }

    // Métodos de compatibilidade com DishManager local
    async saveItem(dishData) {
        // Se tem ID, é update; senão é create
        if (dishData.id) {
            return this.updateDish(dishData.id, dishData);
        } else {
            return this.saveDish(dishData);
        }
    }

    async getAll(forceReload = false) {
        // Verificar se cache é válido
        const now = Date.now();
        const cacheValid = this.cacheTime && (now - this.cacheTime < this.CACHE_DURATION);

        if (forceReload || !cacheValid || this.dishes.length === 0) {
            console.log(`🔄 [DishManager] Cache ${forceReload ? 'forçado' : !cacheValid ? 'expirado' : 'vazio'} - recarregando...`);
            await this.loadDishes();
        } else {
            console.log(`📦 [DishManager] Usando cache (${this.dishes.length} pratos)`);
        }
        return this.dishes;
    }

    async getActive() {
        // ✅ Usar cache de pratos ativos se disponível
        if (this.activeDishes && this.cacheTime) {
            const now = Date.now();
            const cacheValid = (now - this.cacheTime < this.CACHE_DURATION);
            if (cacheValid) {
                console.log(`⚡ [DishManager] Usando cache de pratos ativos (${this.activeDishes.length} pratos)`);
                return this.activeDishes;
            }
        }

        // ⚡ OTIMIZADO: Backend já filtra isActive=true, não precisa filtrar no frontend
        // Eliminado: all.filter(d => !d.isDeleted) - reduz 400-800ms
        console.log('🔄 [DishManager] Buscando pratos ativos...');
        const all = await this.getAll();
        this.activeDishes = all;  // Backend já retorna apenas ativos
        console.log(`✅ [DishManager] ${this.activeDishes.length} pratos ativos`);
        return this.activeDishes;
    }

    async getById(dishId) {
        if (this.dishes.length === 0) {
            await this.loadDishes();
        }
        return this.dishes.find(d => d.id === dishId) || null;
    }

    async duplicateDish(dishId) {
        // ✅ FIX: Usar endpoint de duplicação da API que busca o prato completo
        // (com ingredientes e fotos) ao invés de usar cache local que não tem ingredientes
        console.log(`📋 [DishManager] Duplicando via API endpoint: /api/dishes/${dishId}/duplicate`);
        const result = await this.api.duplicateDish(dishId);
        console.log(`📋 [DishManager] Resultado da duplicação via API:`, result);
        if (result.success && result.data) {
            console.log(`📋 [DishManager] Prato duplicado com ${result.data.ingredients?.length || 0} ingredientes`);
            this.dishes.push(result.data);
            this.activeDishes = null; // Invalidar cache de ativos
            this.cacheTime = Date.now();
        }
        return result;
    }

    async recalculateCosts() {
        const result = await this.api.recalculateDishCosts();
        if (result.success) {
            this.dishes = [];
            this.activeDishes = null;
            this.cacheTime = null;
            console.log('🔄 [DishManager] Cache invalidado após recalcular custos');
        }
        return result;
    }

    async toggleFavorite(dishId) {
        const dish = await this.getById(dishId);
        if (!dish) {
            return { success: false, message: 'Prato não encontrado' };
        }

        return this.updateDish(dishId, {
            ...dish,
            isFavorite: !dish.isFavorite
        });
    }

    async deleteItem(dishId, hardDelete = false) {
        // Backend sempre faz soft delete por padrão
        return this.deleteDish(dishId);
    }

    async getDetailedStatistics() {
        const dishes = await this.getActive();

        // ⚡ OTIMIZADO: Single-pass reduce (elimina 4 iterações separadas)
        const stats = dishes.reduce((acc, dish) => {
            // Contar por categoria
            const cat = dish.category || 'outro';
            acc.byCategory[cat] = (acc.byCategory[cat] || 0) + 1;

            // Somar custos
            acc.totalCost += (dish.totalCost || 0);
            acc.totalCostPerServing += (dish.costPerServing || 0);

            // Contar favoritos
            if (dish.isFavorite) {
                acc.favorites++;
            }

            return acc;
        }, {
            byCategory: {},
            totalCost: 0,
            totalCostPerServing: 0,
            favorites: 0
        });

        return {
            total: dishes.length,
            active: dishes.length,
            byCategory: stats.byCategory,
            avgCostPerServing: dishes.length > 0 ? stats.totalCostPerServing / dishes.length : 0,
            favorites: stats.favorites
        };
    }

    exportToJSON() {
        return JSON.stringify(this.dishes, null, 2);
    }
}

// ============================================================================
// GERENCIADOR DE CARDÁPIOS (SAVED MENUS)
// ============================================================================

class SavedMenuManager {
    constructor(api) {
        this.api = api;
        this.menus = [];
        this.loading = false;
    }

    async loadMenus() {
        // ⚡ Cache: Se já carregou, retorna sem fazer nova requisição
        if (this.menus.length > 0) {
            return this.menus;
        }

        this.loading = true;
        try {
            const result = await this.api.getSavedMenus();
            this.menus = (result.data || result.menus || []).map(m => this._normalizeMenu(m));
            // ⚡ Performance: Log removido (executava após carregar cardápios)
            return this.menus;
        } finally {
            this.loading = false;
        }
    }

    // "Favorito" não tem coluna própria no banco: fica dentro de menuData (JSON)
    _normalizeMenu(m) {
        if (!m || typeof m !== 'object') return m;
        const fav = m.menuData && typeof m.menuData === 'object' ? !!m.menuData.isFavorite : !!m.isFavorite;
        return { ...m, isFavorite: fav };
    }

    async saveMenu(menuData) {
        const result = await this.api.createSavedMenu(menuData);
        if (result.success && result.data) {
            this.menus.push(this._normalizeMenu(result.data));
        }
        return result;
    }

    async updateMenu(menuId, menuData) {
        const result = await this.api.updateSavedMenu(menuId, menuData);
        if (result.success && result.data) {
            const index = this.menus.findIndex(m => m.id === menuId);
            const atualizado = this._normalizeMenu(result.data);
            if (index !== -1) {
                this.menus[index] = atualizado;
            } else {
                this.menus.push(atualizado);
            }
        }
        return result;
    }

    async deleteMenu(menuId) {
        const result = await this.api.deleteSavedMenu(menuId);
        if (result.success) {
            this.menus = this.menus.filter(m => m.id !== menuId);
        }
        return result;
    }

    // Métodos compatíveis com SavedMenusManager local
    async saveItem(menuData) {
        // "Sobrescrever" manda o id do cardápio existente → atualizar em vez de criar uma cópia
        if (menuData && menuData.id) {
            const { id, ...dados } = menuData;
            const atual = this.menus.find(m => m.id === id);
            const fav = !!(atual && atual.isFavorite);
            const body = dados.dishes
                ? { name: dados.name, description: dados.description, menuData: { eventType: dados.eventType, dishes: dados.dishes, ...(fav && { isFavorite: true }) } }
                : dados;
            return this.updateMenu(id, body);
        }
        return this.saveMenu(menuData);
    }

    async getAll() {
        if (this.menus.length === 0) {
            await this.loadMenus();
        }

        // ✅ FIX: Recalcular stats se não existir
        return this.menus.map(menu => {
            if (!menu.stats && menu.dishes) {
                console.log('📊 [SavedMenuManager.getAll] Recalculando stats para:', menu.name);
                menu.stats = this.calculateMenuStats(menu.dishes);
            }
            return menu;
        });
    }

    /**
     * Calcula estatísticas do cardápio
     * @param {Array} dishes - Array de pratos do cardápio
     * @returns {Object} Estatísticas
     */
    calculateMenuStats(dishes) {
        if (!dishes || dishes.length === 0) {
            return {
                totalDishes: 0,
                totalCost: 0,
                totalPrice: 0, // ✅ Preço com margem
                totalWeight: 0,
                byCategory: {}
            };
        }

        const stats = {
            totalDishes: dishes.length,
            totalCost: 0,
            totalPrice: 0, // ✅ Preço com margem
            totalWeight: 0,
            byCategory: {}
        };

        dishes.forEach(dish => {
            // Calcular custo proporcional baseado em porções
            const totalWeight = dish.totalWeight || 0;
            const baseCost = dish.dishCost || dish.totalCost || 0;
            const portionsPerPerson = dish.portionsPerPerson || 1;
            const servings = dish.servings || 0;

            console.log(`📊 [calculateMenuStats] Prato: ${dish.dishName}`, {
                totalWeight,
                baseCost,
                portionsPerPerson,
                servings
            });

            // ✅ Considerar useWeightCalculation OU totalWeight === 0
            const isPortionBased = dish.useWeightCalculation || (servings > 0 && totalWeight === 0);
            let dishCost = 0;

            if (isPortionBased) {
                // Por porção do prato: totalCost / servings × porções por pessoa
                const costPerDishPortion = servings > 0 ? baseCost / servings : baseCost;
                dishCost = costPerDishPortion * portionsPerPerson;
                console.log(`  📊 Calculando por PORÇÃO: ${baseCost} / ${servings} × ${portionsPerPerson} = R$ ${dishCost.toFixed(2)}`);
            } else {
                // Por peso (100g por porção)
                const gramsPerPerson = portionsPerPerson * 100;
                if (totalWeight > 0) {
                    const costPerGram = baseCost / totalWeight;
                    dishCost = costPerGram * gramsPerPerson;
                    console.log(`  📊 Calculando por PESO: ${baseCost} / ${totalWeight}g × ${gramsPerPerson}g = R$ ${dishCost.toFixed(2)}`);
                } else {
                    console.warn(`⚠️ Prato "${dish.dishName}" sem peso e sem servings, usando custo base direto`);
                    dishCost = baseCost;
                }
            }

            stats.totalCost += dishCost;

            // ✅ Calcular preço com margem por pessoa
            let dishPrice = 0;

            console.log(`🔍 [${dish.dishName}] DEBUG MARGIN (api-client):`)
            console.log(`   - dishCost: R$ ${dishCost.toFixed(2)}`);
            console.log(`   - profitMargin: ${dish.profitMargin}%`);
            console.log(`   - suggestedPrice: R$ ${dish.suggestedPrice}`);

            // ✅ Prioridade 1: Calcular com profitMargin (sempre atualizado)
            if (dish.profitMargin && dish.profitMargin > 0) {
                dishPrice = dishCost * (1 + dish.profitMargin / 100);
                console.log(`   ✅ Usando profitMargin: ${dishCost.toFixed(2)} × (1 + ${dish.profitMargin}/100) = R$ ${dishPrice.toFixed(2)}`);
            }
            // Prioridade 2: Usar suggestedPrice se profitMargin não disponível
            else if (dish.suggestedPrice && dish.suggestedPrice > 0) {
                // suggestedPrice é o preço da PORÇÃO (prato por porção) ou de 100 g (prato por peso):
                // nos dois casos, preço por pessoa = suggestedPrice × porções por pessoa
                dishPrice = Number(dish.suggestedPrice) * portionsPerPerson;
            }
            // Fallback: Usar apenas o custo (sem margem)
            else {
                dishPrice = dishCost;
                console.log(`   ⚠️ Sem margem, usando apenas custo: R$ ${dishPrice.toFixed(2)}`);
            }

            stats.totalPrice += dishPrice;

            // Peso por pessoa em gramas (100g por porção)
            const dishWeight = portionsPerPerson * 100;
            stats.totalWeight += dishWeight;

            // Por categoria
            const category = dish.dishCategory || dish.category || 'Sem categoria';
            if (!stats.byCategory[category]) {
                stats.byCategory[category] = {
                    count: 0,
                    cost: 0,
                    price: 0, // ✅ Preço com margem por categoria
                    weight: 0
                };
            }
            stats.byCategory[category].count++;
            stats.byCategory[category].cost += dishCost;
            stats.byCategory[category].price += dishPrice; // ✅ Adicionar preço com margem
            stats.byCategory[category].weight += dishWeight;
        });

        console.log('✅ [calculateMenuStats] Estatísticas calculadas:', stats);

        return stats;
    }

    async duplicateMenu(menuId) {
        const menu = this.menus.find(m => m.id === menuId);
        if (!menu) {
            return { success: false, message: 'Cardápio não encontrado' };
        }

        const duplicated = {
            ...menu,
            name: `${menu.name} (Cópia)`,
            id: undefined // Será gerado novo ID pelo backend
        };

        return this.saveMenu(duplicated);
    }

    async toggleFavorite(menuId) {
        let menu = this.menus.find(m => m.id === menuId);
        if (!menu) {
            return { success: false, message: 'Cardápio não encontrado' };
        }
        // Busca a versão atual no servidor (o cache pode estar velho — editado em outro aparelho)
        try {
            const fresh = await this.api.request(`/api/savedMenus/${menuId}`);
            if (fresh && fresh.success && fresh.data) menu = this._normalizeMenu(fresh.data);
        } catch (e) {
            console.warn('[SavedMenuManager] toggleFavorite: usando cache', e && e.message);
        }
        const base = menu.menuData && typeof menu.menuData === 'object'
            ? menu.menuData
            : { eventType: menu.eventType || null, dishes: menu.dishes || [] };
        return this.updateMenu(menuId, {
            name: menu.name,
            description: menu.description,
            menuData: { ...base, isFavorite: !menu.isFavorite }
        });
    }

    async loadMenuToEvent(menuId) {
        try {
            const menu = this.menus.find(m => m.id === menuId);

            if (!menu) {
                return { success: false, message: 'Cardápio não encontrado' };
            }

            // Extrair dishes do menuData (formato novo) ou do menu diretamente (formato legado)
            let dishes = [];
            if (menu.menuData && menu.menuData.dishes) {
                dishes = menu.menuData.dishes;
            } else if (menu.dishes) {
                dishes = menu.dishes;
            } else {
                return { success: false, message: 'Cardápio está vazio' };
            }

            if (dishes.length === 0) {
                return { success: false, message: 'Cardápio está vazio' };
            }

            return {
                success: true,
                message: `Cardápio "${menu.name}" carregado`,
                data: {
                    dishes: dishes,
                    menu: menu
                }
            };
        } catch (error) {
            console.error('Erro ao carregar cardápio:', error);
            return { success: false, message: 'Erro ao carregar cardápio: ' + error.message };
        }
    }

    async getById(menuId) {
        if (this.menus.length === 0) {
            await this.loadMenus();
        }
        return this.menus.find(m => m.id === menuId) || null;
    }
}

// Listas de clientes/propostas: cache curto + marcar como velho quando o app volta ao primeiro plano
const CACHE_LISTAS_MS = 60 * 1000;
function __marcarVelhoAoVoltar(manager) {
    try {
        if (typeof document === 'undefined') return;
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') manager.loadedAt = 0;
        });
    } catch (e) { /* ignore */ }
}

// ============================================================================
// GERENCIADOR DE CLIENTES
// ============================================================================

class ClientManager {
    constructor(api) {
        this.api = api;
        this.clients = [];
        this.loading = false;
        this.loadedAt = 0;
        this._loadPromise = null;
        __marcarVelhoAoVoltar(this);
    }

    async loadClients(force = false) {
        console.log(`🔄 [ClientManager.loadClients] CHAMADO! Cache: ${this.clients.length} clientes`);

        // ⚡ Cache por pouco tempo: leads novos (WhatsApp/site) e clientes de outro aparelho aparecem sem recarregar a página
        if (!force && this.clients.length > 0 && (Date.now() - this.loadedAt) < CACHE_LISTAS_MS) {
            console.log(`💾 [ClientManager.loadClients] Usando CACHE - retornando ${this.clients.length} clientes`);
            return this.clients;
        }
        if (this._loadPromise) return this._loadPromise;
        this._loadPromise = this._fetchClients().finally(() => { this._loadPromise = null; });
        return this._loadPromise;
    }

    async _fetchClients() {

        console.log('🌐 [ClientManager.loadClients] Cache vazio - fazendo requisição HTTP...');
        this.loading = true;
        try {
            const result = await this.api.getClients();
            this.clients = result.data || result.clients || [];
            this.loadedAt = Date.now();
            console.log(`📦 [ClientManager.loadClients] ${this.clients.length} clientes carregados da API`);
            if (this.clients.length > 0) {
                console.log('📋 [ClientManager.loadClients] Primeiro cliente da API:', this.clients[0]);
            }
            return this.clients;
        } finally {
            this.loading = false;
        }
    }

    // Método compatível com ClientManager local
    async getAllClients() {
        console.log(`🔄 [ClientManager.getAllClients] CHAMADO! Cache atual: ${this.clients.length} clientes`);

        await this.loadClients(); // usa o cache se for recente

        console.log(`📤 [ClientManager.getAllClients] Retornando ${this.clients.length} clientes`);
        return this.clients;
    }

    // Método compatível com ClientManager local
    async searchClients(query) {
        const clients = await this.getAllClients();
        const normalizedQuery = query.toLowerCase().trim();

        if (!normalizedQuery) {
            return clients;
        }

        return clients.filter(client => {
            return (
                client.name?.toLowerCase().includes(normalizedQuery) ||
                client.phone?.toLowerCase().includes(normalizedQuery) ||
                client.email?.toLowerCase().includes(normalizedQuery)
            );
        });
    }

    // Método compatível com ClientManager local
    async getStatistics() {
        const clients = await this.getAllClients();

        return {
            total: clients.length,
            withPhone: clients.filter(c => c.phone && c.phone.trim()).length,
            withEmail: clients.filter(c => c.email && c.email.trim()).length,
            withAddress: clients.filter(c => c.address && c.address.trim()).length
        };
    }

    // Método para buscar cliente por ID
    async getById(clientId) {
        // Carregar clientes se o cache estiver vazio
        if (this.clients.length === 0) {
            await this.loadClients();
        }

        // Buscar no cache
        const client = this.clients.find(c => c.id === clientId);

        if (client) {
            return client;
        }

        // Se não encontrou no cache, tentar buscar da API diretamente
        // (caso o cliente tenha sido criado recentemente por outro processo)
        console.log(`⚠️ [ClientManager] Cliente ${clientId} não encontrado no cache, recarregando...`);
        await this.loadClients(true);
        return this.clients.find(c => c.id === clientId) || null;
    }

    async saveClient(clientData) {
        // Verificar se é atualização (tem ID) ou criação (sem ID)
        const isUpdate = clientData.id && clientData.id !== null;

        console.log(`📤 [ClientManager.saveClient] ${isUpdate ? 'Atualizando' : 'Criando'} cliente:`, {
            id: clientData.id,
            name: clientData.name
        });

        let result;
        if (isUpdate) {
            // ATUALIZAR cliente existente (PUT /api/clients/:id)
            result = await this.updateClient(clientData.id, clientData);
        } else {
            // CRIAR novo cliente (POST /api/clients)
            result = await this.api.createClient(clientData);
            if (result.success && result.data) {
                this.clients.push(result.data);
            }
        }

        return result;
    }

    async updateClient(clientId, clientData) {
        const result = await this.api.updateClient(clientId, clientData);
        if (result.success && result.data) {
            const index = this.clients.findIndex(c => c.id === clientId);
            if (index !== -1) {
                this.clients[index] = result.data;
            }
        }
        return result;
    }

    async deleteClient(clientId) {
        const result = await this.api.deleteClient(clientId);
        if (result.success) {
            this.clients = this.clients.filter(c => c.id !== clientId);
        }
        return result;
    }
}

// ============================================================================
// GERENCIADOR DE EMPRESA (COMPANY)
// ============================================================================

class CompanyManager {
    constructor(api) {
        this.api = api;
        this.companyData = null;
        this.loading = false;
    }

    async loadCompany() {
        this.loading = true;
        try {
            const result = await this.api.getCompany();
            const backendData = result.data || result.company || null;

            // Mapear campos do backend (name, phone, email) para frontend (companyName, companyPhone, companyEmail)
            if (backendData) {
                this.companyData = {
                    companyName: backendData.name || '',
                    companyPhone: backendData.phone || '',
                    companyEmail: backendData.email || '',
                    companyAddress: backendData.address || '',
                    companyHistory: backendData.history || '',
                    companyMission: backendData.mission || '',
                    companyVision: backendData.vision || '',
                    companyValues: backendData.values || '',
                    companyMotivation: backendData.motivation || '',
                    // ✅ FIX: a logo nunca era lida do backend (campo "logo" no banco), só do
                    // localStorage do navegador onde foi enviada - por isso não aparecia no iOS
                    companyLogo: backendData.logo || null,
                    companyPhoto1: backendData.photo1 || null,
                    companyPhoto2: backendData.photo2 || null,
                    companyPhoto3: backendData.photo3 || null
                };
            } else {
                this.companyData = null;
            }

            console.log(`☁️ Dados da empresa carregados do backend`);
            return this.companyData;
        } finally {
            this.loading = false;
        }
    }

    async updateCompany(companyData) {
        // Mapear campos do frontend (companyName, companyPhone, companyEmail) para backend (name, phone, email)
        const backendData = {
            name: companyData.companyName || '',
            phone: companyData.companyPhone || '',
            email: companyData.companyEmail || '',
            address: companyData.companyAddress || '',
            history: companyData.companyHistory || '',
            mission: companyData.companyMission || '',
            vision: companyData.companyVision || '',
            values: companyData.companyValues || '',
            motivation: companyData.companyMotivation || '',
            // ✅ FIX: a logo nunca era enviada ao backend (o PDF gerado no servidor também usa company.logo)
            logo: companyData.companyLogo || null,
            photo1: companyData.companyPhoto1 || null,
            photo2: companyData.companyPhoto2 || null,
            photo3: companyData.companyPhoto3 || null
        };

        const result = await this.api.updateCompany(backendData);
        if (result.success && result.data) {
            // Mapear resposta do backend de volta para formato do frontend
            this.companyData = {
                companyName: result.data.name || '',
                companyPhone: result.data.phone || '',
                companyEmail: result.data.email || '',
                companyAddress: result.data.address || '',
                companyHistory: result.data.history || '',
                companyMission: result.data.mission || '',
                companyVision: result.data.vision || '',
                companyValues: result.data.values || '',
                companyMotivation: result.data.motivation || '',
                companyLogo: result.data.logo || null,
                companyPhoto1: result.data.photo1 || null,
                companyPhoto2: result.data.photo2 || null,
                companyPhoto3: result.data.photo3 || null
            };
        }
        return result;
    }

    // Método compatível com CompanyManager local
    async saveCompanyData(companyData) {
        return this.updateCompany(companyData);
    }
}

// ============================================================================
// GERENCIADOR DE PROPOSTAS
// ============================================================================

class ProposalManager {
    constructor(api) {
        this.api = api;
        this.proposals = [];
        this.loading = false;
        this.loadedAt = 0;
        this._loadPromise = null;
        __marcarVelhoAoVoltar(this);
    }

    /**
     * Gera UUID v4
     * @returns {string} UUID
     */
    generateUUID() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        // Fallback para navegadores antigos
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    async loadProposals(force = false) {
        console.log('🚀 [ProposalManager.loadProposals] CHAMADO! Cache:', this.proposals.length, 'propostas');

        // ⚡ Cache por pouco tempo (propostas criadas/alteradas em outro aparelho aparecem)
        if (!force && this.proposals.length > 0 && (Date.now() - this.loadedAt) < CACHE_LISTAS_MS) {
            console.log('💾 [ProposalManager.loadProposals] Usando CACHE - retornando', this.proposals.length, 'propostas');
            return this.proposals;
        }
        if (this._loadPromise) return this._loadPromise;
        this._loadPromise = this._fetchProposals().finally(() => { this._loadPromise = null; });
        return this._loadPromise;
    }

    async _fetchProposals() {

        console.log('🌐 [ProposalManager.loadProposals] Cache vazio - fazendo requisição HTTP...');
        this.loading = true;
        try {
            const result = await this.api.getProposals();
            let proposals = result.data || result.proposals || [];

            // ✅ FIX: Filtrar propostas com ID inválido (null/undefined/empty)
            const invalidProposals = proposals.filter(p => !p.id || p.id === null || p.id === '');
            if (invalidProposals.length > 0) {
                console.warn(`⚠️ [ProposalManager] ${invalidProposals.length} propostas com ID inválido foram IGNORADAS:`);
                invalidProposals.forEach(p => {
                    console.warn(`  - title: "${p.title}", id: ${p.id}`);
                });
            }

            proposals = proposals.filter(p => p.id && p.id !== null && p.id !== '');
            this.proposals = proposals;
            this.loadedAt = Date.now();

            console.log(`📦 [ProposalManager.loadProposals] ${this.proposals.length} propostas VÁLIDAS carregadas da API`);
            if (this.proposals.length > 0) {
                console.log('📋 [ProposalManager.loadProposals] Primeira proposta da API:', this.proposals[0]);
            }
            return this.proposals;
        } finally {
            this.loading = false;
        }
    }

    async saveProposal(proposalData) {
        // Verificar se é atualização (tem ID) ou criação (sem ID)
        const isUpdate = proposalData.id && proposalData.id !== null;

        // ✅ FIX: Se for criação e não tem ID, gerar UUID ANTES de enviar
        if (!isUpdate && (!proposalData.id || proposalData.id === null)) {
            proposalData.id = this.generateUUID();
            console.log('🆔 [ProposalManager] UUID gerado para nova proposta:', proposalData.id);
        }

        console.log(`📤 [ProposalManager.saveProposal] ${isUpdate ? 'Atualizando' : 'Criando'} proposta:`, {
            id: proposalData.id,
            title: proposalData.proposalName || proposalData.title
        });

        let result;
        if (isUpdate) {
            // ATUALIZAR proposta existente
            result = await this.updateProposal(proposalData.id, proposalData);
        } else {
            const backendData = this.corpoDaProposta(proposalData, false);
            // CRIAR nova proposta (já com UUID gerado)
            result = await this.api.createProposal(backendData);
            if (result.success && result.data) {
                // ✅ Garantir que o ID gerado está na resposta
                if (!result.data.id || result.data.id === null) {
                    result.data.id = proposalData.id; // Usar o UUID que geramos
                    console.warn('⚠️ Backend não retornou ID - usando UUID gerado no frontend:', result.data.id);
                }
                this.proposals.push(result.data);
            }
        }

        return result;
    }

    /**
     * Corpo do salvamento (nov/2026). O servidor só lê id, clientId, title, description, status e
     * proposalData. Antes a proposta inteira ia três vezes no mesmo envio (solta, dentro de proposalData e
     * de novo dentro dela): com fotos, mais de 2 MB por salvamento. Agora vai uma vez. O que fica guardado
     * no servidor é igual ao de antes.
     */
    corpoDaProposta(proposalData, atualizando) {
        const { proposalData: _copiaAninhada, ...dados } = proposalData || {};
        const title = dados.proposalName || dados.title; // Backend espera 'title'
        if (atualizando) dados.title = title;
        return { id: dados.id, clientId: dados.clientId, title, description: dados.description, status: dados.status, proposalData: dados };
    }

    async updateProposal(proposalId, proposalData) {
        const backendData = this.corpoDaProposta(proposalData, true);

        console.log('📤 [ProposalManager] Atualizando no backend:', {
            id: proposalId,
            title: backendData.title,
            dishes: backendData.proposalData.dishes?.length || 0
        });

        const result = await this.api.updateProposal(proposalId, backendData);
        if (result.success && result.data) {
            const index = this.proposals.findIndex(p => p.id === proposalId);
            if (index !== -1) {
                this.proposals[index] = result.data;
            }
        }
        return result;
    }

    async updateStatus(proposalId, newStatus) {
        console.log(`📤 [ProposalManager] Atualizando status da proposta ${proposalId} para "${newStatus}"`);

        // Só o status (PATCH /api/proposals/:id/status). Antes fazia PUT da proposta
        // inteira que estava no cache — se ela tinha sido editada em outro aparelho,
        // aprovar/enviar aqui voltava preço, convidados etc. para os valores antigos.
        const result = await this.api._comFotosDaEmpresa(await this.api.request(`/api/proposals/${proposalId}/status?v=2`, {
            method: 'PATCH',
            body: JSON.stringify({ status: newStatus })
        }));
        if (result && result.success) {
            const index = this.proposals.findIndex(p => p.id === proposalId);
            if (index !== -1) {
                const d = result.data || {};
                this.proposals[index] = {
                    ...this.proposals[index],
                    status: newStatus,
                    ...(d.sentAt !== undefined && { sentAt: d.sentAt }),
                    ...(d.stage !== undefined && { stage: d.stage }),
                    ...(d.updatedAt !== undefined && { updatedAt: d.updatedAt })
                };
            }
        }

        console.log(`✅ [ProposalManager] Status atualizado com sucesso`);
        return result;
    }

    async deleteProposal(proposalId) {
        const result = await this.api.deleteProposal(proposalId);
        if (result.success) {
            this.proposals = this.proposals.filter(p => p.id !== proposalId);
        }
        return result;
    }

    async duplicateProposal(proposalId) {
        console.log(`📋 [ProposalManager] Duplicando proposta ${proposalId}`);

        // Buscar a versão atual no servidor (o cache pode estar velho — editada em outro aparelho)
        await this.loadProposals(true);
        let original = this.proposals.find(p => p.id === proposalId);
        if (original && original._lite) original = await this.getFull(proposalId, original);
        if (original && original._lite) throw new Error('Não foi possível abrir a proposta completa para duplicar. Confira a internet e tente de novo.');
        if (!original) {
            throw new Error(`Proposta ${proposalId} não encontrada`);
        }

        // Criar cópia com novo título e status "draft" (sem dados de envio/funil da original)
        const { sentAt, acceptedAt, rejectedAt, stage, stageChangedAt, lostReason, proposalNumber, updatedAt, ...base } = original;
        const duplicate = {
            ...base,
            id: undefined, // Remover ID para criar nova proposta
            title: `${original.title || original.proposalName} (Cópia)`,
            proposalName: `${original.title || original.proposalName} (Cópia)`,
            status: 'draft',
            createdAt: new Date().toISOString()
        };

        // Salvar como nova proposta
        const result = await this.saveProposal(duplicate);

        console.log(`✅ [ProposalManager] Proposta duplicada com sucesso`);
        return result;
    }

    // Métodos de compatibilidade com ProposalList-v2
    async getAll(useCache = true) {
        console.log(`🔄 [ProposalManager.getAll] useCache=${useCache}, cache.length=${this.proposals.length}`);

        await this.loadProposals(!useCache);

        console.log(`📤 [ProposalManager.getAll] Retornando ${this.proposals.length} propostas`);
        if (this.proposals.length > 0) {
            console.log('📋 [ProposalManager.getAll] Primeira proposta:', this.proposals[0]);
        }

        return this.proposals;
    }

    async getByFilter(filterFn) {
        await this.loadProposals();
        return this.proposals.filter(filterFn);
    }

    clearCache() {
        console.log('🧹 [ProposalManager] Limpando cache de propostas');
        this.proposals = [];
        this.loadedAt = 0;
    }

    /** Busca uma proposta pelo id; se não estiver no cache, recarrega do servidor.
     *  A lista é leve (sem fotos): aqui sempre volta a proposta completa. */
    async getById(proposalId) {
        await this.loadProposals();
        let p = this.proposals.find(x => x.id === proposalId);
        if (!p) {
            await this.loadProposals(true);
            p = this.proposals.find(x => x.id === proposalId);
        }
        if (p && p._lite) p = await this.getFull(proposalId, p);
        return p || null;
    }

    /** Proposta completa (com fotos) do servidor; guarda no lugar da cópia leve.
     *  Sem internet devolve a cópia leve (dá para ver; editar/duplicar pedem a completa). */
    async getFull(proposalId, leve = null) {
        try {
            const r = await this.api.getProposal(proposalId);
            const full = r && (r.data || r.proposal);
            if (full && full.id) {
                const i = this.proposals.findIndex(x => x.id === proposalId);
                if (i !== -1) this.proposals[i] = full;
                return full;
            }
        } catch (e) {
            console.warn('⚠️ [ProposalManager] Não consegui abrir a proposta completa:', e && e.message);
        }
        return leve || null;
    }

    async getDetailedStatistics() {
        await this.loadProposals();

        const proposals = this.proposals;

        // Contar por status
        const byStatus = {
            draft: proposals.filter(p => p.status === 'draft').length,
            sent: proposals.filter(p => p.status === 'sent').length,
            accepted: proposals.filter(p => p.status === 'accepted').length,
            rejected: proposals.filter(p => p.status === 'rejected').length,
            cancelled: proposals.filter(p => p.status === 'cancelled').length,
            paid: proposals.filter(p => p.status === 'paid').length
        };

        // Receita total (apenas propostas aprovadas/pagas)
        const acceptedProposals = proposals.filter(p => p.status === 'accepted' || p.status === 'paid');
        const totalRevenue = acceptedProposals.reduce((sum, p) => {
            const proposalData = p.proposalData || p;
            return sum + (proposalData.finalTotal || 0);
        }, 0);

        // Ticket médio (apenas propostas aprovadas/pagas)
        const avgTicket = acceptedProposals.length > 0 ? totalRevenue / acceptedProposals.length : 0;

        return {
            total: proposals.length,
            active: proposals.filter(p => !p.isDeleted).length,
            deleted: proposals.filter(p => p.isDeleted).length,
            favorites: proposals.filter(p => p.isFavorite).length,
            byStatus,
            totalRevenue,
            avgTicket
        };
    }
}

// ============================================================================
// INICIALIZAÇÃO DA APLICAÇÃO
// ============================================================================

// Guard para evitar múltiplas inicializações simultâneas
let isInitializing = false;
let initializationPromise = null;

async function initializeApp(licenseKey) {
    // Se já está inicializando, retorna a promise existente
    if (isInitializing) {
        console.log('⏸️ Inicialização já em andamento, aguardando...');
        return initializationPromise;
    }

    // Se já foi inicializado, retorna os managers existentes
    if (window.appBackend) {
        console.log('✅ Backend já inicializado, reutilizando...');
        return window.appBackend;
    }

    console.log('🚀 Inicializando aplicação com backend...');
    isInitializing = true;

    // Armazenar a promise para que outras chamadas possam await
    initializationPromise = (async () => {
        try {
            api.setLicenseKey(licenseKey);

            try {
                await migrateLocalStorageToBackend();
            } catch (error) {
                console.warn('Aviso: Migração falhou, mas app continuará funcionando:', error);
            }

            // Criar todos os managers
            const eventManager = new EventManager(api);
            const ingredientManager = new IngredientManager(api);
            const dishManager = new DishManager(api);
            const savedMenusManager = new SavedMenuManager(api);
            const clientManager = new ClientManager(api);
            const companyManager = new CompanyManager(api);
            const proposalManager = new ProposalManager(api);

            // OTIMIZAÇÃO: Carregamento em 2 fases
            // Fase 1 (CRÍTICA): Dados essenciais para app funcionar
            // ⚡ Performance: Log removido (executava na inicialização)
            const startTime = performance.now();

            await Promise.all([
                eventManager.loadEvents(),      // CRÍTICO: eventos do usuário
                companyManager.loadCompany()    // CRÍTICO: dados da empresa
            ]);

            const phase1Time = performance.now() - startTime;
            // ⚡ Performance: Log removido (executava após Phase 1)
            // ⚡ Performance: Logs removidos (executavam na inicialização)

            // CRITICAL FIX: Atribuir managers ao window.PrecificacaoAPI ANTES da Fase 2
            // Isso permite que o app já funcione enquanto o resto carrega
            const managers = {
                api,
                eventManager,
                ingredientManager,
                dishManager,
                savedMenusManager,
                clientManager,
                companyManager,
                proposalManager
            };

            Object.assign(window.PrecificacaoAPI, managers);
            // ⚡ Performance: Log removido (executava na inicialização)

            // Notificar componentes React IMEDIATAMENTE que o backend está pronto
            // Fase 2 roda em background sem bloquear
            window.dispatchEvent(new Event('backend-initialized'));
            // ⚡ Performance: Log removido (executava na inicialização)

            // ⚡ Performance: Log removido (executava na inicialização)

            // Fase 2 (LAZY): Carregar resto em background de forma assíncrona
            // Isso NÃO bloqueia o retorno da função initializeApp()
            // ⚡ Performance: Log removido (executava na inicialização)

            // Usar setTimeout para garantir que isso roda totalmente em background
            setTimeout(() => {
                const phase2Start = performance.now();
                console.log('🔄 Phase 2: Iniciando carregamento de dados...');

                // 🐛 nov/2026: uma leitura recusada (pessoa da equipe sem acesso a clientes, por exemplo) fazia o
                // aviso "terminou" sair antes de os ingredientes chegarem, e a tela ficava sem ingrediente
                // nenhum até recarregar. Agora cada leitura falha sozinha e o aviso espera todas.
                const semAcesso = aba => { try { return !!(window.Equipe && window.Equipe.podeVer && !window.Equipe.podeVer(aba)); } catch (e) { return false; } };
                const tolerar = lista => lista.map(pr => Promise.resolve(pr).catch(e => { console.warn('⚠️ Phase 2: uma das leituras falhou (não crítico):', e && e.message); }));
                Promise.all(tolerar([
                    ingredientManager.loadIngredients().then(() => console.log(`✅ Phase 2: Ingredientes carregados em ${(performance.now() - phase2Start).toFixed(0)}ms`)),
                    dishManager.loadDishes().then(() => console.log(`✅ Phase 2: Pratos carregados em ${(performance.now() - phase2Start).toFixed(0)}ms`)),
                    savedMenusManager.loadMenus().then(() => console.log(`✅ Phase 2: Cardápios carregados em ${(performance.now() - phase2Start).toFixed(0)}ms`)),
                    semAcesso('clients') ? null : clientManager.loadClients().then(() => console.log(`✅ Phase 2: Clientes carregados em ${(performance.now() - phase2Start).toFixed(0)}ms`)),
                    proposalManager.loadProposals().then(() => console.log(`✅ Phase 2: Propostas carregadas em ${(performance.now() - phase2Start).toFixed(0)}ms`)),
                    api.request('/api/company/whatsapp').then(data => {
                        if (data.success && data.data) {
                            window.whatsappSettings = data.data;
                            console.log(`✅ Phase 2: WhatsApp carregado em ${(performance.now() - phase2Start).toFixed(0)}ms`);
                        }
                    }).catch(() => {
                        window.whatsappSettings = null;
                        console.log(`⚠️ Phase 2: WhatsApp não disponível`);
                    }),
                    api.request('/api/user-settings').then(result => {
                        if (result.success && result.data?.settingsData) {
                            window.userSettings = result.data.settingsData;
                            console.log(`✅ Phase 2: Configurações carregadas em ${(performance.now() - phase2Start).toFixed(0)}ms`);
                        }
                    }).catch(() => {
                        window.userSettings = null;
                        console.log(`⚠️ Phase 2: Configurações não disponíveis`);
                    })
                ])).then(() => {
                    const phase2Time = performance.now() - phase2Start;
                    console.log(`🎯 Phase 2: COMPLETA em ${phase2Time.toFixed(0)}ms`);

                    // Disparar evento quando Fase 2 completar (para componentes que precisam desses dados)
                    window.dispatchEvent(new Event('backend-phase2-complete'));
                }).catch(error => {
                    console.warn('⚠️ Erro ao carregar dados secundários (não crítico):', error);
                    // IMPORTANTE: Disparar evento mesmo em caso de erro para não bloquear UI
                    window.dispatchEvent(new Event('backend-phase2-complete'));
                });
            }, 100); // 100ms de delay para não bloquear thread principal

            return managers;
        } finally {
            isInitializing = false;
        }
    })();

    return initializationPromise;
}

// ============================================================================
// EXPORTAR PARA USO NO FRONTEND
// ============================================================================

window.PrecificacaoAPI = {
    api,
    PrecificacaoAPI,
    EventManager,
    IngredientManager,
    DishManager,
    SavedMenuManager,
    ClientManager,
    CompanyManager,
    ProposalManager,
    initializeApp
};

console.log('📦 API de Precificação carregada e pronta para uso!');

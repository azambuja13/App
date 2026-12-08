/**
 * CONFIGURAÇÃO CENTRAL DA APLICAÇÃO
 *
 * Este arquivo controla o comportamento da aplicação através de feature flags.
 * Existem 2 builds diferentes:
 * - 'OFFLINE': Versão standalone com IndexedDB (sem backend, máquina única)
 * - 'ONLINE': Versão com backend PostgreSQL + IndexedDB, multi-dispositivo e proposta em PDF
 *
 * PREMIUM não é um build separado - é controlado por licença/subscription
 * dentro da versão ONLINE através do sistema de autenticação.
 */

// ============================================================================
// ENDEREÇO DA API DE PRODUÇÃO (out/2026)
// Domínio próprio api.chefazambuja.com (aponta para o Railway). Assim, se um dia
// a API mudar de nuvem, basta trocar o DNS: o app do iPhone continua funcionando.
// Segurança: só usa o domínio novo depois de confirmar que ele responde (/health).
// Enquanto não responder, continua no endereço do Railway, que segue valendo.
// ============================================================================
const API_PROD_RAILWAY = 'https://precificacao-api-production.up.railway.app';
const API_PROD_CUSTOM = 'https://api.chefazambuja.com';
const API_HOST_KEY = 'precificacao_api_host';
let apiCustomOkThisSession = false; // só usa o domínio próprio depois de testar nesta abertura do app
function prodApiURL() {
    return apiCustomOkThisSession ? API_PROD_CUSTOM : API_PROD_RAILWAY;
}
function probeCustomApi() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    const save = v => { try { localStorage.setItem(API_HOST_KEY, v); } catch (e) {} };
    let ctrl = null;
    try { ctrl = new AbortController(); setTimeout(() => ctrl.abort(), 5000); } catch (e) {}
    fetch(API_PROD_CUSTOM + '/health', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then(r => r.ok ? r.json() : null)
        .then(j => { apiCustomOkThisSession = !!(j && j.success); save(apiCustomOkThisSession ? 'custom' : 'railway'); })
        .catch(() => { apiCustomOkThisSession = false; save('railway'); });
}

// ============================================================================
// CONFIGURAÇÃO PRINCIPAL
// ============================================================================

const APP_CONFIG = {
    // Modo da aplicação: 'OFFLINE' ou 'ONLINE'
    // Este valor é substituído automaticamente durante o build
    mode: 'ONLINE', // Será: 'OFFLINE' ou 'ONLINE'

    // Versão da aplicação: a mesma da App Store. No app do iPhone, o publicar-ios-1.2.sh grava aqui a
    // versão que está sendo publicada; na web, troque este valor junto com cada versão nova da loja.
    version: '2.10.0',

    // Features disponíveis baseadas no modo
    features: {
        // Backend API (PostgreSQL + Render)
        backend: true,

        // Sistema de licenças e autenticação
        license: true,

        // Auto-refresh periódico (sincronização multi-device)
        autoRefresh: true,

        // Suporte multi-dispositivo
        multiDevice: true,

        // Fallback para localStorage quando offline
        offlineFallback: true,

        // Geração de proposta comercial em PDF
        proposalGeneration: true,

        // Restrição de máquina única
        singleMachine: false,

        // Features premium (controladas por licença/subscription no código)
        // Habilitadas no build ONLINE, mas restritas por verificação de licença
        premiumFeatures: true,
    },

    // Configurações específicas do backend (apenas para CLOUD)
    backend: {
        // Auto-detectar ambiente baseado na URL do frontend
        get baseURL() {
            if (typeof window === 'undefined') {
                return API_PROD_RAILWAY;
            }

            // App nativo (Capacitor - iOS/Android): window.location.hostname
            // é sempre "localhost" dentro do WebView nativo, então a detecção
            // por hostname não serve aqui - forçaria sempre staging.
            if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
                return prodApiURL();
            }

            const hostname = window.location.hostname;

            // STAGING: Se URL contém "staging" ou é localhost (ambiente web/navegador)
            if (hostname.includes('staging') || hostname.includes('localhost')) {
                return 'https://precificacao-api-staging.up.railway.app';
            }

            // PRODUCTION: Padrão
            return prodApiURL();
        },
        timeout: 30000,
        retryAttempts: 3
    },

    // Detectar se é ambiente de produção
    get isProduction() {
        if (typeof window === 'undefined') return true;
        if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
            return true;
        }
        const hostname = window.location.hostname;
        return !hostname.includes('staging') && !hostname.includes('localhost');
    },

    // Configurações de armazenamento local
    storage: {
        eventStorageKey: 'eventos-salvos',
        ingredientStorageKey: 'ingredientes-database',
        expenseStorageKey: 'despesas-fixas',
        backupSuffix: '-backup' // Para cache offline na versão CLOUD
    },

    // Configurações de UI
    ui: {
        autoRefreshInterval: 5000, // ms - apenas para versão CLOUD
        showDebugLogs: false, // true para desenvolvimento
        showModeIndicator: true // Mostra badge "OFFLINE" ou "CLOUD"
    }
};

// ============================================================================
// HELPERS
// ============================================================================

const ConfigHelper = {
    /**
     * Verifica se é versão offline
     */
    isOfflineMode() {
        return APP_CONFIG.mode === 'OFFLINE';
    },

    /**
     * Verifica se é versão online (standard)
     */
    isOnlineMode() {
        if (APP_CONFIG.mode === 'ONLINE') {
            if (typeof window !== 'undefined' && window.location.hostname.includes('railway.app')) {
                return true;
            }
            return true;
        }
        return false;
    },

    /**
     * Verifica se é versão premium
     */
    isPremiumMode() {
        // WORKAROUND: Detectar premium pela licença do usuário
        if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
            const licenseKey = localStorage.getItem('appLicenseKey');
            if (licenseKey && licenseKey.includes('-PRM-')) {
                return true;
            }
        }
        return APP_CONFIG.mode === 'PREMIUM';
    },

    /**
     * Verifica se é qualquer versão online (ONLINE ou PREMIUM)
     */
    isCloudMode() {
        // WORKAROUND: Se estiver em railway.app OU tiver licença PRM/STD, é cloud mode
        if (typeof window !== 'undefined') {
            if (window.location.hostname.includes('railway.app')) {
                return true;
            }
            if (typeof localStorage !== 'undefined') {
                const licenseKey = localStorage.getItem('appLicenseKey');
                if (licenseKey && (licenseKey.includes('-PRM-') || licenseKey.includes('-STD-'))) {
                    return true;
                }
            }
        }
        return this.isOnlineMode() || this.isPremiumMode();
    },

    /**
     * Verifica se uma feature está habilitada
     */
    hasFeature(featureName) {
        return APP_CONFIG.features[featureName] === true;
    },

    /**
     * Verifica se pode gerar proposta
     */
    canGenerateProposal() {
        return this.hasFeature('proposalGeneration');
    },

    /**
     * Verifica se é restrito a uma máquina
     * IMPORTANTE: Apenas licença OFF (offline) é restrita a uma máquina
     * STD e PRM são multi-dispositivo
     */
    isSingleMachine() {
        const currentPlan = this.getCurrentPlan();
        return currentPlan === 'offline';
    },

    /**
     * Retorna configuração do backend
     */
    getBackendConfig() {
        if (!this.isCloudMode()) {
            throw new Error('Backend config only available in ONLINE/PREMIUM mode');
        }
        return APP_CONFIG.backend;
    },

    /**
     * Retorna configuração de storage
     */
    getStorageConfig() {
        return APP_CONFIG.storage;
    },

    /**
     * Retorna texto de modo para exibição
     * PREMIUM é detectado por licença/subscription, não por modo de build
     */
    getModeLabel() {
        const plan = this.getCurrentPlan();

        const labels = {
            'offline': '💾 Offline',
            'standard': '☁️ Standard',
            'premium': '⭐ Premium'
        };

        return labels[plan] || '💾 Offline';
    },

    /**
     * Retorna descrição completa da versão
     */
    getModeDescription() {
        const plan = this.getCurrentPlan();

        const descriptions = {
            'offline': 'Versão Offline - Armazenamento local + Máquina única',
            'standard': 'Versão Standard - Banco de dados + Multi-dispositivo + Proposta em PDF',
            'premium': 'Versão Premium - Todas as features + Analytics + Relatórios Financeiros'
        };

        return descriptions[plan] || descriptions['offline'];
    },

    /**
     * Verifica se usuário tem acesso premium (por licença/subscription)
     * TODO: Implementar verificação real de licença/subscription
     */
    hasPremiumAccess() {
        // Por enquanto, retorna true se tiver premiumFeatures habilitadas
        // No futuro, verificar licença do usuário no backend
        return this.hasFeature('premiumFeatures');
    },

    /**
     * Retorna o plano atual do usuário
     * @returns {string} 'offline', 'standard', ou 'premium'
     */
    getCurrentPlan() {
        // Cache para evitar múltiplas leituras do localStorage
        if (this._cachedPlan && this._cacheTime && (Date.now() - this._cacheTime < 5000)) {
            return this._cachedPlan;
        }

        let plan = 'offline';

        // SEMPRE verificar localStorage primeiro (para testes e uso real)
        try {
            // 1. Verificar licenseType salvo pelo LicenseValidator
            const licenseType = localStorage.getItem('licenseType');

            if (licenseType) {
                // Converter código de licença para nome do plano
                const typeMap = {
                    'OFF': 'offline',
                    'STD': 'standard',
                    'PRM': 'premium'
                };
                plan = typeMap[licenseType] || 'offline';
                console.log('📊 [Config] Plano detectado da licença:', plan, '(' + licenseType + ')');
            } else {
                // 2. Fallback: verificar formato antigo (user_license)
                const licenseData = localStorage.getItem('user_license');

                if (licenseData) {
                    const license = JSON.parse(licenseData);
                    plan = license.type ? license.type.toLowerCase() : 'offline';
                    console.log('📊 [Config] Plano detectado (formato antigo):', plan);
                }
            }
        } catch (error) {
            console.error('Erro ao verificar licença:', error);
        }

        // Fallback: Apenas se NÃO detectou plano da licença
        // IMPORTANTE: NÃO sobrescrever plano detectado da licença!
        if (!plan) {
            if (this.isOfflineMode()) {
                plan = 'offline';
            } else if (this.isOnlineMode()) {
                plan = 'standard';
            }
        }

        // Cachear resultado por 5 segundos
        this._cachedPlan = plan;
        this._cacheTime = Date.now();

        return plan;
    },

    /**
     * Verifica se o usuário tem acesso a uma feature específica
     * @param {string} featureName - Nome da feature a verificar
     * @returns {boolean} true se tem acesso, false caso contrário
     */
    hasFeatureAccess(featureName) {
        const currentPlan = this.getCurrentPlan();

        // Mapa de features por plano
        const featureAccess = {
            // Features do OFFLINE (R$ 19.90/mês)
            offline: [
                'basicCalculation',
                'indexedDB', // IndexedDB local (melhor que localStorage)
                'singleEvent',
                'basicIngredients',
                'pdfExport', // liberado pra todos os planos (antes só STANDARD/PREMIUM)
                'dishes' // Cadastro de pratos liberado para todos
            ],

            // Features do STANDARD (R$ 49.90/mês)
            standard: [
                'basicCalculation',
                'indexedDB', // IndexedDB + PostgreSQL
                'singleEvent',
                'basicIngredients',
                'cloudStorage',
                'multiDevice',
                'pdfExport', // 1 PDF por evento
                'cloudSync',
                'dishes' // Cadastro de pratos liberado para todos
            ],

            // Features do PREMIUM (R$ 69.90/mês)
            premium: [
                'basicCalculation',
                'indexedDB', // IndexedDB + PostgreSQL
                'singleEvent',
                'basicIngredients',
                'cloudStorage',
                'multiDevice',
                'pdfExport',
                'cloudSync',
                'dishes', // Cadastro de pratos liberado para todos
                'multipleProposals', // Múltiplas propostas por evento - EXCLUSIVO PREMIUM
                'analytics', // Dashboard com analytics - EXCLUSIVO PREMIUM
                'financialReports', // Relatórios financeiros - EXCLUSIVO PREMIUM
                'advancedIngredients', // Ingredientes personalizados - EXCLUSIVO PREMIUM
                'proposalComparison', // Comparação de propostas - EXCLUSIVO PREMIUM
                'prioritySupport', // Suporte prioritário - EXCLUSIVO PREMIUM
                'whatsapp', // Integração WhatsApp - EXCLUSIVO PREMIUM
                'crm', // CRM: funil de vendas e ficha do cliente - EXCLUSIVO PREMIUM
                'stock', // Estoque de insumos - EXCLUSIVO PREMIUM
                'sales', // Vendas: PDV, pedidos e impressão - EXCLUSIVO PREMIUM
                'finance', // Financeiro: contas a pagar/receber, fluxo de caixa e DRE - EXCLUSIVO PREMIUM
                'reports', // Relatórios: visão geral, propostas × financeiro, eventos, clientes, compras - EXCLUSIVO PREMIUM
                'proposalLink', // Link rastreado da proposta (avisa quando o cliente abre) - EXCLUSIVO PREMIUM
                'contracts', // Contrato com assinatura eletrônica - EXCLUSIVO PREMIUM
                'team', // Equipe: outras pessoas na mesma conta, com perfil - EXCLUSIVO PREMIUM
                'checklist', // Checklist do evento: separar, carregar e conferir na volta - EXCLUSIVO PREMIUM
                'excedente' // Convidados a mais no dia do evento: contagem, assinatura e PIX - EXCLUSIVO PREMIUM
            ]
        };

        // Verificar se a feature está no plano atual
        const planFeatures = featureAccess[currentPlan] || [];
        return planFeatures.includes(featureName);
    },

    /**
     * Retorna lista de features bloqueadas para o plano atual
     * @returns {Array} Array de features bloqueadas
     */
    getBlockedFeatures() {
        const currentPlan = this.getCurrentPlan();
        const allPremiumFeatures = [
            'dishes',
            'multipleProposals',
            'analytics',
            'financialReports',
            'advancedIngredients',
            'proposalComparison',
            'prioritySupport',
            'whatsapp',
            'crm',
            'stock',
            'sales',
            'finance',
            'reports',
            'proposalLink',
            'contracts',
            'team',
            'checklist',
            'excedente'
        ];

        return allPremiumFeatures.filter(feature => !this.hasFeatureAccess(feature));
    },

    /**
     * Retorna o próximo plano sugerido para upgrade
     * @returns {string|null} 'standard' ou 'premium', ou null se já está no premium
     */
    getSuggestedUpgradePlan() {
        const currentPlan = this.getCurrentPlan();

        if (currentPlan === 'offline') return 'standard';
        if (currentPlan === 'standard') return 'premium';
        return null; // Já está no premium
    },

    /**
     * Dispara evento de mudança de plano
     * @param {string} newPlan - Novo plano ativado
     */
    setPlan(newPlan) {
        // Atualizar no localStorage
        try {
            const licenseData = {
                type: newPlan.toUpperCase(),
                activatedAt: new Date().toISOString(),
                status: 'active'
            };
            localStorage.setItem('user_license', JSON.stringify(licenseData));

            // Disparar evento customizado
            const event = new CustomEvent('plan-changed', {
                detail: { plan: newPlan }
            });
            window.dispatchEvent(event);

            this.log('Plano alterado para:', newPlan);
        } catch (error) {
            console.error('Erro ao atualizar plano:', error);
        }
    },

    /**
     * Retorna informações sobre uma feature específica
     * @param {string} featureName - Nome da feature
     * @returns {Object} Informações da feature
     */
    getFeatureInfo(featureName) {
        const featureDetails = {
            dishes: {
                name: 'Cadastro de Pratos',
                description: 'Crie e gerencie pratos reutilizáveis com ingredientes',
                icon: '🍽️',
                requiredPlan: 'premium'
            },
            multipleProposals: {
                name: 'Múltiplas Propostas',
                description: 'Crie várias propostas para o mesmo evento',
                icon: '📋',
                requiredPlan: 'premium'
            },
            analytics: {
                name: 'Analytics',
                description: 'Dashboard com métricas e análises avançadas',
                icon: '📈',
                requiredPlan: 'premium'
            },
            crm: {
                name: 'CRM - Funil de Vendas',
                description: 'Funil de vendas, ficha do cliente e histórico de contatos',
                icon: '🎯',
                requiredPlan: 'premium'
            },
            pdfExport: {
                name: 'Exportação PDF',
                description: 'Gere propostas profissionais em PDF',
                icon: '📄',
                requiredPlan: 'standard'
            },
            cloudSync: {
                name: 'Sincronização na Nuvem',
                description: 'Acesse seus dados de qualquer dispositivo',
                icon: '☁️',
                requiredPlan: 'standard'
            }
        };

        return featureDetails[featureName] || {
            name: featureName,
            description: 'Feature description not available',
            icon: '🔧',
            requiredPlan: 'premium'
        };
    },

    /**
     * Log condicional (apenas se debug habilitado)
     */
    log(...args) {
        if (APP_CONFIG.ui.showDebugLogs) {
            console.log('[APP_CONFIG]', ...args);
        }
    }
};

// Exportar para uso global
if (typeof window !== 'undefined') {
    window.APP_CONFIG = APP_CONFIG;
    // Testa o domínio próprio da API (só em produção: app nativo ou web fora do staging)
    try {
        const h = window.location.hostname || '';
        const nativo = window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform();
        if (nativo || !(h.includes('staging') || h.includes('localhost'))) probeCustomApi();
    } catch (e) {}
    window.ConfigHelper = ConfigHelper;
    // Flag global de debug
    window.__DEBUG__ = APP_CONFIG.ui && APP_CONFIG.ui.showDebugLogs === true;
}

// Log de inicialização
console.log(`🚀 Aplicação inicializada em modo: ${APP_CONFIG.mode}`);
console.log(`📦 Versão: ${APP_CONFIG.version}`);
console.log(`⚙️  Features:`, APP_CONFIG.features);

// ============================================================================
// COMPATIBILIDADE: Expor getCurrentPlan globalmente para imports dinâmicos
// ============================================================================
// Nota: Não podemos usar ES6 export porque o arquivo é carregado via <script>
// Solução: Expor via window para módulos que usam import dinâmico

if (typeof window !== 'undefined') {
    // Criar namespace para exports simulados
    window.__APP_CONFIG_EXPORTS__ = {
        getCurrentPlan: () => ConfigHelper.getCurrentPlan()
    };
}

// ============================================================================
// APP NATIVO (Capacitor iOS/Android)
// No app da App Store não pode haver botão, preço nem link de compra fora da
// loja (regra 3.1.1/3.1.3(b) da Apple). Estes helpers escondem isso só no app.
// ============================================================================
window.isNativeApp = function () {
    try {
        return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    } catch (e) {
        return false;
    }
};
window.premiumOnlyMessage = function () {
    return window.isNativeApp()
        ? '🔒 Recurso disponível apenas no plano PREMIUM'
        : '🔒 Recurso disponível apenas no plano PREMIUM\n\nAtualize seu plano em: https://www.chefazambuja.com/precificacao/';
};

// ============================================================================
// TROCA DE CONTA NO MESMO APARELHO
// Os dados locais (rascunho do evento, dados da empresa, logo, caches) eram do
// aparelho e não do usuário: ao entrar com outra conta, o app mostrava os dados
// da conta anterior (e podia até gravá-los na conta nova). Aqui guardamos de quem
// são os dados locais e, se a conta mudar, limpamos tudo antes de recarregar.
// Retorna true quando a conta mudou (o chamador deve recarregar a página).
// ============================================================================
window.resetLocalDataIfAccountChanged = async function (newEmail, newLicenseKey) {
    const norm = function (v) { return (v || '').toString().trim().toLowerCase(); };
    const newId = norm(newEmail) || norm(newLicenseKey);
    if (!newId) return false;

    let oldId = norm(localStorage.getItem('local_data_owner'));
    if (!oldId) {
        // Aparelhos que já usavam o app antes deste controle: deduzir pela licença salva
        try {
            const idb = window.indexedDBStorage;
            const oldEmail = idb ? await idb.get('licensedEmail', null) : localStorage.getItem('licensedEmail');
            const oldKey = idb ? await idb.get('appLicenseKey', null) : localStorage.getItem('appLicenseKey');
            oldId = norm(oldEmail) || norm(oldKey);
        } catch (e) { /* sem licença anterior */ }
    }

    // ✅ nov/2026: mesma pessoa identificada de jeitos diferentes (e-mail x chave de licença, ex.: Offline → Vitalício)
    // NÃO é troca de conta. Compara pelos e-mails (a chave traz o e-mail em base64).
    const emailsDe = (window.OfflineMigration && window.OfflineMigration.emailsDe) || function (l) { return l.filter(function (v) { return v && String(v).indexOf('@') > 0; }).map(norm); };
    const oldIds = [oldId];
    try {
        const idb = window.indexedDBStorage;
        if (idb) oldIds.push(await idb.get('licensedEmail', null), await idb.get('appLicenseKey', null));
    } catch (e) { }
    const oldEmails = emailsDe(oldIds);
    const newEmails = emailsDe([newEmail, newLicenseKey]);
    const mesmaPessoa = oldEmails.some(function (e) { return newEmails.indexOf(e) >= 0; });
    const changed = !!oldId && oldId !== newId && !mesmaPessoa;
    if (changed) {
        console.log('🔄 [Conta] Troca de conta detectada - limpando dados locais da conta anterior');
        // Antes de limpar: cópia de resguardo (só a conta dona vê depois, em "Dados deste computador")
        try { if (window.OfflineMigration) await window.OfflineMigration.guardarResguardo('troca de conta', oldIds); } catch (e) { }
        const lsKeys = [
            'precificacao_event_data', 'eventPricingData', 'precificacao_company_data', 'temp_precificacao_company_data', 'precificacao_company_data_timestamp',
            'company_name', 'company_phone', 'company_email', 'company_address', 'company_history',
            'company_logo', 'company_mission', 'company_vision', 'company_values', 'company_motivation',
            'company_photo1', 'company_photo2', 'company_photo3',
            'saved_events', 'ingredients_database', 'precificacao_pratos', 'precificacao_saved_menus', 'precificacao_menu',
            'precificacao_pricing_settings',
            'precificacao_support_kits', 'precificacao_equipamentos',
            'precificacao_clients', 'precificacao_propostas', 'custom_templates', 'backup_before_migration'
            // (as chaves da licença não são apagadas aqui: o salvamento da licença nova as sobrescreve,
            // e o armazenamento usado depende de 'licenseType' estar presente)
        ];
        lsKeys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } });
        // Dados de outra conta nunca devem ser "migrados" para a conta nova
        localStorage.setItem('migrated_to_backend', 'true');
        localStorage.setItem('dataMigrationDone', 'true');
        try {
            if (window.indexedDBStorage) {
                await window.indexedDBStorage.remove('precificacao_event_data');
                await window.indexedDBStorage.remove('precificacao_company_data');
            }
        } catch (e) { console.warn('⚠️ [Conta] Erro ao limpar IndexedDB (keyValue):', e); }
        try {
            if (typeof IndexedDBAdapter !== 'undefined') {
                const adapter = new IndexedDBAdapter();
                await adapter.clearAll();
            }
        } catch (e) { console.warn('⚠️ [Conta] Erro ao limpar IndexedDB (appData):', e); }
        window.userSettings = null;
        // Cópia offline e acesso offline da conta anterior
        try { if (window.OfflineCache) window.OfflineCache.clearCache(); } catch (e) { }
        try {
            const cred = JSON.parse(localStorage.getItem('offline_credential') || 'null');
            const novo = String(newEmail || '').toLowerCase().trim();
            if (cred && !((cred.ids || []).includes(novo) || (cred.user && cred.user.licenseKey === newLicenseKey))) localStorage.removeItem('offline_credential');
        } catch (e) { }
        try { if (window.companyManager && typeof window.companyManager.clearCompanyData === 'function') await window.companyManager.clearCompanyData(); } catch (e) { }
    }
    localStorage.setItem('local_data_owner', newId);
    return changed;
};

// ============================================================================
// SUPORTE - e-mail mostrado na tela de login e dentro do app
// ============================================================================
window.SUPPORT_EMAIL = 'rafael.oliveira.azambuja@gmail.com';
window.supportMailto = function (assunto) {
    return 'mailto:' + window.SUPPORT_EMAIL + '?subject=' + encodeURIComponent(assunto || 'Precificador.app - Suporte');
};

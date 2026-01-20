/**
 * Configurações Globais da Aplicação
 * Centralize todas as configurações aqui
 */

export const Config = {
    // API
    api: {
        baseURL: 'https://localhost:7193',
        timeout: 30000,
        retryAttempts: 3,
        retryDelay: 1000
    },

    // Autenticação
    auth: {
        cookieName: '__Host-RHSENSO_AT',
        refreshCookieName: '__Host-RHSENSO_RT',
        loginUrl: '/login.html',
        logoutUrl: '/api/identity/auth/logout',
        refreshUrl: '/api/identity/auth/refresh-token',
        permissionsUrl: '/api/identity/permissoes',
        meUrl: '/api/identity/auth/me',
        validateUrl: '/api/identity/auth/validate',
        
        // Renovação automática
        autoRefresh: true,
        refreshBeforeExpiry: 5 * 60 * 1000, // 5 minutos antes
    },

    // Storage
    storage: {
        prefix: 'rhsenso_',
        useSessionStorage: true, // Mais seguro que localStorage
    },

    // Segurança
    security: {
        maxLoginAttempts: 5,
        lockoutDuration: 15 * 60 * 1000, // 15 minutos
        csrfEnabled: true,
        xssProtection: true,
    },

    // UI
    ui: {
        toastDuration: 5000,
        loaderDelay: 200,
        fadeTransition: 300,
    },

    // Desenvolvimento
    dev: {
        enableMock: false, // ⚠️ SEMPRE false em produção
        enableDebugLogs: false,
    }
};

// Detectar ambiente
Config.isProduction = window.location.hostname !== 'localhost' && 
                      !window.location.hostname.includes('127.0.0.1');

// Ajustar configurações para produção
if (Config.isProduction) {
    Config.dev.enableMock = false;
    Config.dev.enableDebugLogs = false;
    Config.security.csrfEnabled = true;
}

// Freeze para prevenir modificações acidentais
Object.freeze(Config);
Object.freeze(Config.api);
Object.freeze(Config.auth);
Object.freeze(Config.storage);
Object.freeze(Config.security);
Object.freeze(Config.ui);
Object.freeze(Config.dev);

export default Config;
/**
 * 🔐 AuthService - Gerenciamento de Autenticação
 * - Login/Logout
 * - Refresh Token Automático
 * - Controle de Sessão
 * - Validação de Estado
 * 
 * @author Carlos - Senior .NET Developer
 */
import Config from './config.js';

class AuthService {
    #refreshTimer = null;
    #isRefreshing = false;
    #refreshPromise = null;

    constructor() {
        this.init();
    }

    /**
     * Inicialização do serviço
     */
    init() {
        // Configurar refresh automático se já estiver autenticado
        if (this.isAuthenticated()) {
            this.#scheduleTokenRefresh();
        }

        // Listener para logout em outras abas
        window.addEventListener('storage', (e) => {
            if (e.key === Config.storage.authStateKey && !e.newValue) {
                this.#handleLogoutFromOtherTab();
            }
        });

        // Cleanup ao fechar a janela
        window.addEventListener('beforeunload', () => {
            this.#clearRefreshTimer();
        });
    }

    /**
     * Login do usuário
     * @param {string} cdUsuario 
     * @param {string} senha 
     * @returns {Promise<{success: boolean, message?: string, user?: object}>}
     */
    async login(cdUsuario, senha) {
        try {
            // Validações básicas
            if (!cdUsuario?.trim() || !senha?.trim()) {
                return {
                    success: false,
                    message: 'Usuário e senha são obrigatórios'
                };
            }

            // Chamar API de login
            const response = await fetch(`${Config.api.baseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': this.#getCsrfToken()
                },
                credentials: 'include', // ⚠️ CRÍTICO: Enviar cookies
                body: JSON.stringify({
                    cdUsuario: cdUsuario.trim(),
                    senha: senha
                })
            });

            const data = await response.json();

            if (!response.ok) {
                return {
                    success: false,
                    message: data.message || 'Erro ao realizar login'
                };
            }

            // Salvar estado de autenticação
            this.#saveAuthState(data.user);

            // Iniciar refresh automático
            this.#scheduleTokenRefresh();

            // Disparar evento de login
            this.#dispatchAuthEvent('login', data.user);

            return {
                success: true,
                user: data.user
            };

        } catch (error) {
            console.error('❌ Erro no login:', error);
            return {
                success: false,
                message: 'Erro ao conectar com o servidor. Tente novamente.'
            };
        }
    }

    /**
     * Logout do usuário
     * @param {boolean} redirectToLogin 
     */
    async logout(redirectToLogin = true) {
        try {
            // Chamar API de logout
            await fetch(`${Config.api.baseUrl}/auth/logout`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'X-CSRF-Token': this.#getCsrfToken()
                }
            });
        } catch (error) {
            console.error('❌ Erro ao fazer logout:', error);
        } finally {
            // Limpar estado local SEMPRE
            this.#clearAuthState();
            this.#clearRefreshTimer();

            // Disparar evento de logout
            this.#dispatchAuthEvent('logout');

            // Redirecionar para login
            if (redirectToLogin) {
                window.location.href = '/login.html';
            }
        }
    }

    /**
     * Refresh do token (automático)
     * @returns {Promise<boolean>}
     */
    async refreshToken() {
        // Evitar múltiplas chamadas simultâneas
        if (this.#isRefreshing) {
            return this.#refreshPromise;
        }

        this.#isRefreshing = true;
        this.#refreshPromise = this.#performRefresh();

        try {
            const result = await this.#refreshPromise;
            return result;
        } finally {
            this.#isRefreshing = false;
            this.#refreshPromise = null;
        }
    }

    /**
     * Executa o refresh do token
     * @private
     */
    async #performRefresh() {
        try {
            const response = await fetch(`${Config.api.baseUrl}/auth/refresh`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'X-CSRF-Token': this.#getCsrfToken()
                }
            });

            if (!response.ok) {
                // Token inválido ou expirado - forçar logout
                this.logout();
                return false;
            }

            const data = await response.json();

            // Atualizar dados do usuário se necessário
            if (data.user) {
                this.#saveAuthState(data.user);
            }

            // Reagendar próximo refresh
            this.#scheduleTokenRefresh();

            return true;

        } catch (error) {
            console.error('❌ Erro ao renovar token:', error);
            this.logout();
            return false;
        }
    }

    /**
     * Agendar próximo refresh do token
     * @private
     */
    #scheduleTokenRefresh() {
        this.#clearRefreshTimer();

        // Renovar token 5 minutos antes de expirar
        const refreshInterval = (Config.auth.tokenExpiration - (5 * 60)) * 1000;

        this.#refreshTimer = setTimeout(() => {
            this.refreshToken();
        }, refreshInterval);
    }

    /**
     * Limpar timer de refresh
     * @private
     */
    #clearRefreshTimer() {
        if (this.#refreshTimer) {
            clearTimeout(this.#refreshTimer);
            this.#refreshTimer = null;
        }
    }

    /**
     * Verificar se usuário está autenticado
     * @returns {boolean}
     */
    isAuthenticated() {
        const authState = sessionStorage.getItem(Config.storage.authStateKey);
        return !!authState;
    }

    /**
     * Obter dados do usuário atual
     * @returns {object|null}
     */
    getCurrentUser() {
        const authState = sessionStorage.getItem(Config.storage.authStateKey);
        if (!authState) return null;

        try {
            return JSON.parse(authState);
        } catch {
            return null;
        }
    }

    /**
     * Obter ID do usuário
     * @returns {string|null}
     */
    getUserId() {
        const user = this.getCurrentUser();
        return user?.cdUsuario || null;
    }

    /**
     * Salvar estado de autenticação
     * @private
     */
    #saveAuthState(user) {
        sessionStorage.setItem(Config.storage.authStateKey, JSON.stringify(user));
        sessionStorage.setItem(Config.storage.lastActivityKey, Date.now().toString());
    }

    /**
     * Limpar estado de autenticação
     * @private
     */
    #clearAuthState() {
        sessionStorage.removeItem(Config.storage.authStateKey);
        sessionStorage.removeItem(Config.storage.lastActivityKey);
        sessionStorage.removeItem(Config.storage.permissionsKey);
    }

    /**
     * Obter CSRF Token
     * @private
     */
    #getCsrfToken() {
        // O token CSRF virá em um cookie ou meta tag
        const metaTag = document.querySelector('meta[name="csrf-token"]');
        return metaTag?.content || '';
    }

    /**
     * Disparar evento de autenticação
     * @private
     */
    #dispatchAuthEvent(type, detail = null) {
        window.dispatchEvent(new CustomEvent(`auth:${type}`, { detail }));
    }

    /**
     * Handler para logout em outra aba
     * @private
     */
    #handleLogoutFromOtherTab() {
        this.#clearRefreshTimer();
        window.location.href = '/login.html';
    }

    /**
     * Verificar inatividade do usuário
     */
    checkInactivity() {
        if (!this.isAuthenticated()) return;

        const lastActivity = parseInt(sessionStorage.getItem(Config.storage.lastActivityKey) || '0');
        const now = Date.now();
        const inactiveTime = now - lastActivity;

        if (inactiveTime > Config.auth.sessionTimeout) {
            this.logout();
        }
    }

    /**
     * Atualizar última atividade
     */
    updateActivity() {
        if (this.isAuthenticated()) {
            sessionStorage.setItem(Config.storage.lastActivityKey, Date.now().toString());
        }
    }
}

// Exportar instância singleton
export default new AuthService();
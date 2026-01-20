/**
 * 🧭 Router - Sistema de Roteamento com Guards
 * - History API
 * - Route Guards (autenticação e permissões)
 * - Lazy Loading de páginas
 * - Cache de rotas
 * 
 * @author Carlos - Senior .NET Developer
 */
import Config from './config.js';
import AuthService from './auth-service.js';
import PermissionService from './permission-service.js';

class Router {
    #routes = new Map();
    #guards = [];
    #currentRoute = null;
    #pageCache = new Map();

    constructor() {
        this.init();
    }

    /**
     * Inicialização
     */
    init() {
        // Listener para navegação do browser
        window.addEventListener('popstate', (e) => {
            this.#handlePopState(e);
        });

        // Listener para cliques em links
        document.addEventListener('click', (e) => {
            this.#handleLinkClick(e);
        });

        // Registrar guards padrão
        this.#registerDefaultGuards();
    }

    /**
     * Registrar guards padrão
     * @private
     */
    #registerDefaultGuards() {
        // Guard de autenticação
        this.addGuard(async (to, from) => {
            // Rotas públicas
            const publicRoutes = ['/login', '/login.html'];
            if (publicRoutes.includes(to.path)) {
                return true;
            }

            // Verificar autenticação
            if (!AuthService.isAuthenticated()) {
                this.navigate('/login.html');
                return false;
            }

            return true;
        });

        // Guard de permissões
        this.addGuard(async (to, from) => {
            // Se rota não requer permissão, permitir
            if (!to.meta?.requiresPermission) {
                return true;
            }

            const canAccess = await PermissionService.canAccessRoute(to.path);
            
            if (!canAccess) {
                this.#showUnauthorizedPage();
                return false;
            }

            return true;
        });
    }

    /**
     * Registrar rota
     * @param {string} path 
     * @param {object} config 
     */
    register(path, config) {
        this.#routes.set(path, {
            path,
            page: config.page,
            title: config.title || 'RhSensoERP',
            meta: config.meta || {},
            onBeforeEnter: config.onBeforeEnter,
            onAfterEnter: config.onAfterEnter
        });
    }

    /**
     * Navegar para rota
     * @param {string} path 
     * @param {object} state 
     */
    async navigate(path, state = {}) {
        // Normalizar path
        const normalizedPath = path.startsWith('/') ? path : `/${path}`;

        // Buscar configuração da rota
        const route = this.#routes.get(normalizedPath) || {
            path: normalizedPath,
            page: normalizedPath,
            title: 'RhSensoERP',
            meta: {}
        };

        // Executar guards
        const canNavigate = await this.#executeGuards(route, this.#currentRoute);
        
        if (!canNavigate) {
            return;
        }

        // Callback antes de entrar
        if (route.onBeforeEnter) {
            const result = await route.onBeforeEnter(route, this.#currentRoute);
            if (result === false) {
                return;
            }
        }

        // Carregar página
        await this.#loadPage(route);

        // Atualizar histórico do browser
        window.history.pushState(
            { ...state, route: route.path },
            route.title,
            route.path
        );

        // Atualizar título
        document.title = route.title;

        // Atualizar rota atual
        this.#currentRoute = route;

        // Callback após entrar
        if (route.onAfterEnter) {
            await route.onAfterEnter(route);
        }

        // Disparar evento
        window.dispatchEvent(new CustomEvent('route:changed', {
            detail: { to: route, from: this.#currentRoute }
        }));
    }

    /**
     * Carregar página
     * @private
     */
    async #loadPage(route) {
        try {
            // Verificar cache
            let pageHtml = this.#pageCache.get(route.page);

            if (!pageHtml) {
                // Buscar página
                const response = await fetch(route.page);
                
                if (!response.ok) {
                    throw new Error(`Erro ao carregar página: ${response.status}`);
                }

                pageHtml = await response.text();

                // Salvar no cache
                this.#pageCache.set(route.page, pageHtml);
            }

            // Injetar no container
            const container = document.getElementById('page-content');
            if (container) {
                container.innerHTML = pageHtml;

                // Executar scripts da página
                this.#executePageScripts(container);
            }

        } catch (error) {
            console.error('❌ Erro ao carregar página:', error);
            this.#showErrorPage(route.page, error);
        }
    }

    /**
     * Executar scripts da página carregada
     * @private
     */
    #executePageScripts(container) {
        const scripts = container.querySelectorAll('script');
        
        scripts.forEach(oldScript => {
            const newScript = document.createElement('script');
            
            // Copiar atributos
            Array.from(oldScript.attributes).forEach(attr => {
                newScript.setAttribute(attr.name, attr.value);
            });

            // Copiar conteúdo
            newScript.textContent = oldScript.textContent;

            // Substituir
            oldScript.parentNode.replaceChild(newScript, oldScript);
        });
    }

    /**
     * Executar guards
     * @private
     */
    async #executeGuards(to, from) {
        for (const guard of this.#guards) {
            const result = await guard(to, from);
            if (result === false) {
                return false;
            }
        }
        return true;
    }

    /**
     * Adicionar guard
     */
    addGuard(guardFn) {
        this.#guards.push(guardFn);
    }

    /**
     * Handler para popstate (botões voltar/avançar)
     * @private
     */
    #handlePopState(e) {
        const route = e.state?.route || window.location.pathname;
        this.navigate(route, { skipHistory: true });
    }

    /**
     * Handler para cliques em links
     * @private
     */
    #handleLinkClick(e) {
        // Buscar link mais próximo
        const link = e.target.closest('a[data-route]');
        
        if (!link) {
            return;
        }

        e.preventDefault();

        const route = link.getAttribute('data-route') || link.getAttribute('href');
        this.navigate(route);
    }

    /**
     * Mostrar página de erro
     * @private
     */
    #showErrorPage(url, error) {
        const container = document.getElementById('page-content');
        if (container) {
            container.innerHTML = `
                <div class="error-page">
                    <div class="error-content">
                        <h1>Erro ao Carregar Página</h1>
                        <p>Não foi possível carregar: <code>${url}</code></p>
                        <p class="error-message">${error.message}</p>
                        <button onclick="window.location.reload()" class="btn btn-primary">
                            Recarregar Página
                        </button>
                    </div>
                </div>
            `;
        }
    }

    /**
     * Mostrar página não autorizada
     * @private
     */
    #showUnauthorizedPage() {
        const container = document.getElementById('page-content');
        if (container) {
            container.innerHTML = `
                <div class="error-page">
                    <div class="error-content">
                        <h1><i class="fas fa-lock"></i> Acesso Negado</h1>
                        <p>Você não tem permissão para acessar esta página.</p>
                        <button onclick="history.back()" class="btn btn-secondary">
                            Voltar
                        </button>
                    </div>
                </div>
            `;
        }
    }

    /**
     * Voltar para página anterior
     */
    back() {
        window.history.back();
    }

    /**
     * Avançar para próxima página
     */
    forward() {
        window.history.forward();
    }

    /**
     * Obter rota atual
     */
    getCurrentRoute() {
        return this.#currentRoute;
    }

    /**
     * Limpar cache de páginas
     */
    clearCache() {
        this.#pageCache.clear();
    }
}

// Exportar instância singleton
export default new Router();
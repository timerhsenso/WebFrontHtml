/**
 * 🔒 PermissionService - Controle de Permissões
 * - Carregamento de permissões do usuário
 * - Cache de permissões
 * - Validação de acesso
 * - Controle de visibilidade de elementos
 * 
 * @author Carlos - Senior .NET Developer
 */
import Config from './config.js';
import AuthService from './auth-service.js';
import HttpClient from './http-client.js';

class PermissionService {
    #permissions = null;
    #permissionsLoaded = false;
    #loadPromise = null;

    constructor() {
        this.init();
    }

    /**
     * Inicialização
     */
    init() {
        // Listener para logout - limpar permissões
        window.addEventListener('auth:logout', () => {
            this.#clearPermissions();
        });

        // Listener para login - carregar permissões
        window.addEventListener('auth:login', () => {
            this.loadPermissions();
        });
    }

    /**
     * Carregar permissões do usuário
     * @returns {Promise<Array>}
     */
    async loadPermissions() {
        // Evitar múltiplas chamadas simultâneas
        if (this.#loadPromise) {
            return this.#loadPromise;
        }

        // Se já carregou, retornar do cache
        if (this.#permissionsLoaded && this.#permissions) {
            return this.#permissions;
        }

        this.#loadPromise = this.#fetchPermissions();

        try {
            this.#permissions = await this.#loadPromise;
            this.#permissionsLoaded = true;
            
            // Salvar no sessionStorage
            this.#savePermissionsCache();

            return this.#permissions;
        } finally {
            this.#loadPromise = null;
        }
    }

    /**
     * Buscar permissões da API
     * @private
     */
    async #fetchPermissions() {
        try {
            const userId = AuthService.getUserId();
            
            if (!userId) {
                return [];
            }

            const response = await HttpClient.get(`/api/permissions/${userId}`);
            return response.permissions || [];

        } catch (error) {
            console.error('❌ Erro ao carregar permissões:', error);
            
            // Tentar carregar do cache em caso de erro
            return this.#loadPermissionsFromCache() || [];
        }
    }

    /**
     * Verificar se usuário tem permissão
     * @param {string} cdFuncao - Código da função
     * @param {string} action - 'inserir', 'alterar', 'excluir', 'visualizar'
     * @returns {Promise<boolean>}
     */
    async hasPermission(cdFuncao, action = 'visualizar') {
        const permissions = await this.loadPermissions();
        
        if (!permissions || permissions.length === 0) {
            return false;
        }

        const permission = permissions.find(p => p.cdFuncao === cdFuncao);
        
        if (!permission) {
            return false;
        }

        // Mapear ações para propriedades
        const actionMap = {
            'visualizar': 'flVisualizar',
            'inserir': 'flInserir',
            'alterar': 'flAlterar',
            'excluir': 'flExcluir'
        };

        const field = actionMap[action.toLowerCase()];
        
        if (!field) {
            return false;
        }

        return permission[field] === true || permission[field] === 'S';
    }

    /**
     * Verificar múltiplas permissões
     * @param {Array<{cdFuncao: string, action: string}>} checks 
     * @returns {Promise<boolean>}
     */
    async hasAllPermissions(checks) {
        const results = await Promise.all(
            checks.map(check => this.hasPermission(check.cdFuncao, check.action))
        );
        return results.every(result => result === true);
    }

    /**
     * Verificar se tem pelo menos uma permissão
     * @param {Array<{cdFuncao: string, action: string}>} checks 
     * @returns {Promise<boolean>}
     */
    async hasAnyPermission(checks) {
        const results = await Promise.all(
            checks.map(check => this.hasPermission(check.cdFuncao, check.action))
        );
        return results.some(result => result === true);
    }

    /**
     * Obter permissões de uma função específica
     * @param {string} cdFuncao 
     * @returns {Promise<object|null>}
     */
    async getFunctionPermissions(cdFuncao) {
        const permissions = await this.loadPermissions();
        return permissions.find(p => p.cdFuncao === cdFuncao) || null;
    }

    /**
     * Obter todas as funções que o usuário tem acesso
     * @returns {Promise<Array<string>>}
     */
    async getAllowedFunctions() {
        const permissions = await this.loadPermissions();
        return permissions
            .filter(p => p.flVisualizar === true || p.flVisualizar === 'S')
            .map(p => p.cdFuncao);
    }

    /**
     * Verificar se pode acessar uma rota
     * @param {string} route 
     * @returns {Promise<boolean>}
     */
    async canAccessRoute(route) {
        // Mapeamento de rotas para códigos de função
        const routePermissionMap = {
            '/fornecedor': 'FRN001',
            '/dashboard': null, // Sem restrição
            // Adicionar mais mapeamentos conforme necessário
        };

        const cdFuncao = routePermissionMap[route];

        // Se rota não requer permissão, permitir
        if (!cdFuncao) {
            return true;
        }

        return this.hasPermission(cdFuncao, 'visualizar');
    }

    /**
     * Aplicar permissões em elementos do DOM
     * @param {string} cdFuncao 
     */
    async applyPermissionsToUI(cdFuncao) {
        const permissions = await this.getFunctionPermissions(cdFuncao);

        if (!permissions) {
            console.warn(`⚠️ Sem permissões para função: ${cdFuncao}`);
            return;
        }

        // Ocultar/mostrar botões baseado em permissões
        this.#toggleElementsByPermission('[data-permission="inserir"]', permissions.flInserir);
        this.#toggleElementsByPermission('[data-permission="alterar"]', permissions.flAlterar);
        this.#toggleElementsByPermission('[data-permission="excluir"]', permissions.flExcluir);
        this.#toggleElementsByPermission('[data-permission="visualizar"]', permissions.flVisualizar);

        // Disparar evento
        window.dispatchEvent(new CustomEvent('permissions:applied', { 
            detail: { cdFuncao, permissions } 
        }));
    }

    /**
     * Toggle de elementos baseado em permissão
     * @private
     */
    #toggleElementsByPermission(selector, hasPermission) {
        const elements = document.querySelectorAll(selector);
        const allowed = hasPermission === true || hasPermission === 'S';

        elements.forEach(el => {
            if (allowed) {
                el.removeAttribute('disabled');
                el.style.display = '';
            } else {
                el.setAttribute('disabled', 'disabled');
                el.style.display = 'none';
            }
        });
    }

    /**
     * Salvar permissões no cache
     * @private
     */
    #savePermissionsCache() {
        if (this.#permissions) {
            sessionStorage.setItem(
                Config.storage.permissionsKey,
                JSON.stringify(this.#permissions)
            );
        }
    }

    /**
     * Carregar permissões do cache
     * @private
     */
    #loadPermissionsFromCache() {
        const cached = sessionStorage.getItem(Config.storage.permissionsKey);
        if (cached) {
            try {
                return JSON.parse(cached);
            } catch {
                return null;
            }
        }
        return null;
    }

    /**
     * Limpar permissões
     * @private
     */
    #clearPermissions() {
        this.#permissions = null;
        this.#permissionsLoaded = false;
        sessionStorage.removeItem(Config.storage.permissionsKey);
    }

    /**
     * Força recarregamento de permissões
     */
    async refresh() {
        this.#clearPermissions();
        return this.loadPermissions();
    }
}

// Exportar instância singleton
export default new PermissionService();
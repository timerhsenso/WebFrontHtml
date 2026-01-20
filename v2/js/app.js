/**
 * RhSensoERP - Aplicação Principal
 * 
 * Responsabilidades:
 * - Inicializar infraestrutura (Router, HttpClient)
 * - Registrar Services
 * - Instanciar Controllers
 * - Configurar rotas
 * - Configurar interceptors HTTP
 * 
 * @author Carlos - RhSensoERP
 * @version 1.0.0
 */

import { Router } from './core/router.js';
import { HttpClient } from './core/http-client.js';
import { FornecedoresController } from './controllers/fornecedores.controller.js';
import { FornecedoresApiService } from './services/fornecedores-api.service.js';

class Application {
    constructor() {
        console.log('🚀 Inicializando RhSensoERP...');

        // Configurar infraestrutura
        this.setupInfrastructure();

        // Configurar services
        this.setupServices();

        // Configurar controllers
        this.setupControllers();

        // Configurar rotas
        this.setupRoutes();

        console.log('✅ RhSensoERP inicializado com sucesso!');
    }

    /**
     * Configura infraestrutura base (Router, HTTP)
     */
    setupInfrastructure() {
        // HTTP Client
        this.http = new HttpClient({
            baseURL: '', // Vazio porque as rotas já têm /api
            timeout: 30000
        });

        // Adicionar interceptor de request (adicionar token)
        this.http.addRequestInterceptor(async (config) => {
            console.log(`📤 Request: ${config.method} ${config.url}`);
            return config;
        });

        // Adicionar interceptor de response (tratar erros globais)
        this.http.addResponseInterceptor(async (response) => {
            console.log(`📥 Response: ${response.status}`);

            // Redirecionar para login se 401
            if (response.status === 401) {
                console.warn('⚠️ Usuário não autenticado, redirecionando...');
                // window.location.href = '/login';
            }

            return response;
        });

        // Router
        this.router = new Router();

        console.log('✅ Infraestrutura configurada');
    }

    /**
     * Configura services da aplicação
     */
    setupServices() {
        this.services = {
            fornecedores: new FornecedoresApiService(this.http)
            // Adicione outros services aqui:
            // clientes: new ClientesApiService(this.http),
            // produtos: new ProdutosApiService(this.http),
            // usuarios: new UsuariosApiService(this.http),
        };

        console.log('✅ Services configurados:', Object.keys(this.services));
    }

    /**
     * Instancia controllers (auto-registram listeners)
     */
    setupControllers() {
        this.controllers = {
            fornecedores: new FornecedoresController(this.services.fornecedores)
            // Adicione outros controllers aqui:
            // clientes: new ClientesController(this.services.clientes),
            // produtos: new ProdutosController(this.services.produtos),
        };

        console.log('✅ Controllers instanciados:', Object.keys(this.controllers));
    }

    /**
     * Configura rotas da aplicação
     */
    setupRoutes() {
        this.router
            .register('dashboard', {
                path: 'pages/dashboard.html',
                meta: {
                    title: 'Dashboard',
                    requiresAuth: true
                }
            })
            .register('fornecedores', {
                path: 'pages/fornecedor.htm',
                meta: {
                    title: 'Fornecedores',
                    requiresAuth: true
                }
            })
            .register('clientes', {
                path: 'pages/clientes.htm',
                meta: {
                    title: 'Clientes',
                    requiresAuth: true
                }
            })
            .register('produtos', {
                path: 'pages/produtos.htm',
                meta: {
                    title: 'Produtos',
                    requiresAuth: true
                }
            })
            .register('usuarios', {
                path: 'pages/usuarios.htm',
                meta: {
                    title: 'Usuários',
                    requiresAuth: true
                }
            });

        console.log('✅ Rotas configuradas');
    }

    /**
     * Inicia a aplicação
     */
    start() {
        console.log('▶️ Iniciando aplicação...');

        // Navegar para rota inicial
        const initialRoute = this.getInitialRoute();
        this.router.navigate(initialRoute);

        console.log(`✅ Aplicação iniciada na rota: ${initialRoute}`);
    }

    /**
     * Determina rota inicial baseada na URL
     * @returns {string} - Nome da rota inicial
     */
    getInitialRoute() {
        // Verificar URL atual
        const path = window.location.pathname;

        // Extrair rota do path
        // Ex: /fornecedores -> 'fornecedores'
        const segments = path.split('/').filter(s => s);
        const route = segments.length > 0 ? segments[segments.length - 1] : 'dashboard';

        // Verificar se rota existe
        if (this.router.routes.has(route)) {
            return route;
        }

        // Fallback para dashboard
        return 'dashboard';
    }

    /**
     * Navega para uma rota
     * @param {string} routeName - Nome da rota
     */
    navigate(routeName) {
        this.router.navigate(routeName);
    }
}

// ============================================================
// INICIALIZAÇÃO
// ============================================================

let app = null;

/**
 * Inicializa a aplicação quando DOM estiver pronto
 */
function initApp() {
    app = new Application();
    app.start();

    // Expor globalmente para uso em onclick dos templates
    window.app = app;

    console.log('🎉 RhSensoERP pronto para uso!');
}

// Aguardar DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

export default Application;

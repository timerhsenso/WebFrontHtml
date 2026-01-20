/**
 * 🌐 HttpClient - Cliente HTTP Seguro
 * - Interceptors de Request/Response
 * - Retry automático com backoff
 * - CSRF Protection
 * - Cookie-based Authentication
 * - Timeout configurável
 * 
 * @author Carlos - Senior .NET Developer
 */
import Config from './config.js';
import AuthService from './auth-service.js';

class HttpClient {
    #requestInterceptors = [];
    #responseInterceptors = [];
    #pendingRequests = new Map();

    constructor() {
        this.#setupDefaultInterceptors();
    }

    /**
     * Configurar interceptors padrão
     * @private
     */
    #setupDefaultInterceptors() {
        // Request Interceptor: Adicionar headers padrão
        this.#requestInterceptors.push(async (config) => {
            config.headers = {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...config.headers
            };

            // CSRF Token
            if (Config.security.csrfEnabled) {
                const csrfToken = this.#getCsrfToken();
                if (csrfToken) {
                    config.headers['X-CSRF-Token'] = csrfToken;
                }
            }

            // Atualizar atividade do usuário
            AuthService.updateActivity();

            return config;
        });

        // Response Interceptor: Tratar erros de autenticação
        this.#responseInterceptors.push(async (response) => {
            // Token expirado ou inválido
            if (response.status === 401) {
                // Tentar refresh do token
                const refreshed = await AuthService.refreshToken();
                
                if (!refreshed) {
                    // Refresh falhou - redirecionar para login
                    AuthService.logout();
                    throw new Error('Sessão expirada. Faça login novamente.');
                }

                // Retry da requisição original
                return this.#retryRequest(response.config);
            }

            // Forbidden - sem permissão
            if (response.status === 403) {
                throw new Error('Você não tem permissão para acessar este recurso.');
            }

            return response;
        });
    }

    /**
     * GET Request
     * @param {string} url 
     * @param {object} options 
     */
    async get(url, options = {}) {
        return this.request(url, { ...options, method: 'GET' });
    }

    /**
     * POST Request
     * @param {string} url 
     * @param {object} data 
     * @param {object} options 
     */
    async post(url, data, options = {}) {
        return this.request(url, {
            ...options,
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    /**
     * PUT Request
     * @param {string} url 
     * @param {object} data 
     * @param {object} options 
     */
    async put(url, data, options = {}) {
        return this.request(url, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    /**
     * DELETE Request
     * @param {string} url 
     * @param {object} options 
     */
    async delete(url, options = {}) {
        return this.request(url, { ...options, method: 'DELETE' });
    }

    /**
     * Request genérico
     * @param {string} url 
     * @param {object} options 
     */
    async request(url, options = {}) {
        // Construir URL completa
        const fullUrl = url.startsWith('http') ? url : `${Config.api.baseUrl}${url}`;

        // Configuração padrão
        const config = {
            method: 'GET',
            headers: {},
            credentials: 'include', // ⚠️ CRÍTICO: Incluir cookies
            timeout: Config.api.timeout,
            retry: options.retry !== false, // Retry habilitado por padrão
            retryCount: 0,
            maxRetries: Config.api.retryAttempts,
            ...options,
            url: fullUrl
        };

        // Aplicar interceptors de request
        for (const interceptor of this.#requestInterceptors) {
            config = await interceptor(config);
        }

        // Verificar requisições duplicadas
        const requestKey = this.#getRequestKey(config);
        if (this.#pendingRequests.has(requestKey)) {
            return this.#pendingRequests.get(requestKey);
        }

        // Executar request
        const promise = this.#executeRequest(config);
        this.#pendingRequests.set(requestKey, promise);

        try {
            return await promise;
        } finally {
            this.#pendingRequests.delete(requestKey);
        }
    }

    /**
     * Executar request com timeout e retry
     * @private
     */
    async #executeRequest(config) {
        try {
            // Criar controller para timeout
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), config.timeout);

            try {
                // Executar fetch
                const response = await fetch(config.url, {
                    method: config.method,
                    headers: config.headers,
                    body: config.body,
                    credentials: config.credentials,
                    signal: controller.signal
                });

                clearTimeout(timeoutId);

                // Aplicar interceptors de response
                let processedResponse = {
                    ...response,
                    config,
                    status: response.status,
                    statusText: response.statusText
                };

                for (const interceptor of this.#responseInterceptors) {
                    processedResponse = await interceptor(processedResponse);
                }

                // Parse response
                return await this.#parseResponse(processedResponse);

            } catch (error) {
                clearTimeout(timeoutId);

                // Retry em caso de erro de rede (se habilitado)
                if (config.retry && config.retryCount < config.maxRetries) {
                    if (this.#shouldRetry(error)) {
                        return this.#retryWithBackoff(config);
                    }
                }

                throw error;
            }

        } catch (error) {
            throw this.#handleError(error);
        }
    }

    /**
     * Fazer retry com exponential backoff
     * @private
     */
    async #retryWithBackoff(config) {
        const delay = Math.min(1000 * Math.pow(2, config.retryCount), 10000);
        
        await new Promise(resolve => setTimeout(resolve, delay));

        config.retryCount++;
        return this.#executeRequest(config);
    }

    /**
     * Retry de uma requisição
     * @private
     */
    async #retryRequest(originalConfig) {
        const newConfig = { ...originalConfig, retryCount: 0 };
        return this.#executeRequest(newConfig);
    }

    /**
     * Verificar se deve fazer retry
     * @private
     */
    #shouldRetry(error) {
        // Retry em erros de rede ou timeout
        return error.name === 'AbortError' || 
               error.name === 'TypeError' ||
               (error.response && error.response.status >= 500);
    }

    /**
     * Parse da response
     * @private
     */
    async #parseResponse(response) {
        // No content
        if (response.status === 204) {
            return null;
        }

        const contentType = response.headers.get('content-type');

        // JSON
        if (contentType?.includes('application/json')) {
            const data = await response.json();

            if (!response.ok) {
                throw {
                    status: response.status,
                    message: data.message || 'Erro na requisição',
                    errors: data.errors || {},
                    data
                };
            }

            return data;
        }

        // Text
        if (contentType?.includes('text/')) {
            return response.text();
        }

        // Blob (downloads)
        return response.blob();
    }

    /**
     * Tratar erros
     * @private
     */
    #handleError(error) {
        if (error.name === 'AbortError') {
            return {
                status: 408,
                message: 'Tempo limite de requisição excedido',
                isTimeout: true
            };
        }

        if (error.message === 'Failed to fetch') {
            return {
                status: 0,
                message: 'Erro de conexão. Verifique sua internet.',
                isNetworkError: true
            };
        }

        return error;
    }

    /**
     * Gerar chave única para request
     * @private
     */
    #getRequestKey(config) {
        return `${config.method}:${config.url}:${config.body || ''}`;
    }

    /**
     * Obter CSRF Token
     * @private
     */
    #getCsrfToken() {
        const metaTag = document.querySelector('meta[name="csrf-token"]');
        return metaTag?.content || '';
    }

    /**
     * Adicionar interceptor de request
     */
    addRequestInterceptor(fn) {
        this.#requestInterceptors.push(fn);
    }

    /**
     * Adicionar interceptor de response
     */
    addResponseInterceptor(fn) {
        this.#responseInterceptors.push(fn);
    }

    /**
     * Upload de arquivo
     */
    async upload(url, formData, options = {}) {
        const config = {
            ...options,
            method: 'POST',
            body: formData,
            headers: {
                ...options.headers
                // NÃO definir Content-Type - o browser faz isso automaticamente
            }
        };

        // Remover Content-Type se existir
        delete config.headers['Content-Type'];

        return this.request(url, config);
    }

    /**
     * Download de arquivo
     */
    async download(url, filename, options = {}) {
        const blob = await this.request(url, {
            ...options,
            headers: {
                'Accept': 'application/octet-stream',
                ...options.headers
            }
        });

        // Criar link temporário para download
        const urlBlob = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = urlBlob;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(urlBlob);
    }
}

// Exportar instância singleton
export default new HttpClient();
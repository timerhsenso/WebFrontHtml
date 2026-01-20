/**
 * Mock API - Para desenvolvimento e testes
 * 
 * Simula backend retornando dados fake
 * Use enquanto o backend não estiver pronto
 * 
 * Como usar:
 * 1. Importe este arquivo ANTES do app.js
 * 2. Mock interceptará todas as requisições fetch
 * 
 * @author Carlos - RhSensoERP
 */

(function () {
    'use strict';

    // ============================================================
    // DADOS FAKE
    // ============================================================

    const mockData = {
        fornecedores: [
            {
                id: 1,
                razaoSocial: 'Tech Solutions Ltda',
                fantasia: 'Tech Solutions',
                cnpj: '12.345.678/0001-90',
                cidade: 'São Paulo',
                uf: 'SP',
                status: 'ativo',
                favorito: true
            },
            {
                id: 2,
                razaoSocial: 'Informática Brasil S.A.',
                fantasia: 'InfoBrasil',
                cnpj: '98.765.432/0001-10',
                cidade: 'Rio de Janeiro',
                uf: 'RJ',
                status: 'ativo',
                favorito: false
            },
            {
                id: 3,
                razaoSocial: 'Distribuidora Nacional',
                fantasia: 'Distri Nacional',
                cnpj: '11.222.333/0001-44',
                cidade: 'Belo Horizonte',
                uf: 'MG',
                status: 'inativo',
                favorito: false
            },
            {
                id: 4,
                razaoSocial: 'Comércio e Serviços Nordeste',
                fantasia: 'CS Nordeste',
                cnpj: '55.666.777/0001-88',
                cidade: 'Salvador',
                uf: 'BA',
                status: 'ativo',
                favorito: true
            },
            {
                id: 5,
                razaoSocial: 'Importadora Sul Ltda',
                fantasia: 'Import Sul',
                cnpj: '99.888.777/0001-66',
                cidade: 'Porto Alegre',
                uf: 'RS',
                status: 'pendente',
                favorito: false
            }
        ],

        clientes: [
            {
                id: 1,
                nome: 'João Silva',
                email: 'joao@email.com',
                telefone: '(11) 98765-4321',
                cidade: 'São Paulo',
                uf: 'SP'
            },
            {
                id: 2,
                nome: 'Maria Santos',
                email: 'maria@email.com',
                telefone: '(21) 98765-4321',
                cidade: 'Rio de Janeiro',
                uf: 'RJ'
            }
        ],

        produtos: [
            {
                id: 1,
                nome: 'Notebook Dell',
                codigo: 'PROD-001',
                preco: 3500.00,
                estoque: 50
            },
            {
                id: 2,
                nome: 'Mouse Logitech',
                codigo: 'PROD-002',
                preco: 89.90,
                estoque: 200
            }
        ]
    };

    // ============================================================
    // MOCK FETCH
    // ============================================================

    const originalFetch = window.fetch;

    window.fetch = function (url, options = {}) {
        console.log('🔶 MOCK API:', options.method || 'GET', url);

        // Se não for uma chamada de API, usar fetch original
        if (!url.includes('/api/')) {
            return originalFetch(url, options);
        }

        // Simular delay de rede (200ms)
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve(handleMockRequest(url, options));
            }, 200);
        });
    };

    // ============================================================
    // HANDLERS
    // ============================================================

    function handleMockRequest(url, options) {
        const method = options.method || 'GET';

        // Extrair rota
        const route = extractRoute(url);

        // Router
        if (route.startsWith('fornecedores')) {
            return handleFornecedores(route, method, options);
        }

        if (route.startsWith('clientes')) {
            return handleClientes(route, method, options);
        }

        if (route.startsWith('produtos')) {
            return handleProdutos(route, method, options);
        }

        // Rota não encontrada
        return createMockResponse(404, { message: 'Rota não encontrada' });
    }

    // ============================================================
    // FORNECEDORES
    // ============================================================

    function handleFornecedores(route, method, options) {
        const parts = route.split('/');

        switch (method) {
            case 'GET':
                if (parts.length === 1) {
                    // GET /api/fornecedores
                    return createMockResponse(200, mockData.fornecedores);
                } else {
                    // GET /api/fornecedores/:id
                    const id = parseInt(parts[1]);
                    const item = mockData.fornecedores.find(f => f.id === id);

                    if (item) {
                        return createMockResponse(200, item);
                    } else {
                        return createMockResponse(404, { message: 'Fornecedor não encontrado' });
                    }
                }

            case 'POST':
                // POST /api/fornecedores
                const newItem = JSON.parse(options.body);
                newItem.id = Math.max(...mockData.fornecedores.map(f => f.id)) + 1;
                mockData.fornecedores.push(newItem);
                return createMockResponse(201, newItem);

            case 'PUT':
                // PUT /api/fornecedores/:id
                const updateId = parseInt(parts[1]);
                const updateData = JSON.parse(options.body);
                const index = mockData.fornecedores.findIndex(f => f.id === updateId);

                if (index !== -1) {
                    mockData.fornecedores[index] = { ...mockData.fornecedores[index], ...updateData };
                    return createMockResponse(200, mockData.fornecedores[index]);
                } else {
                    return createMockResponse(404, { message: 'Fornecedor não encontrado' });
                }

            case 'DELETE':
                // DELETE /api/fornecedores/:id
                const deleteId = parseInt(parts[1]);
                const deleteIndex = mockData.fornecedores.findIndex(f => f.id === deleteId);

                if (deleteIndex !== -1) {
                    mockData.fornecedores.splice(deleteIndex, 1);
                    return createMockResponse(204, null);
                } else {
                    return createMockResponse(404, { message: 'Fornecedor não encontrado' });
                }

            default:
                return createMockResponse(405, { message: 'Método não permitido' });
        }
    }

    // ============================================================
    // CLIENTES
    // ============================================================

    function handleClientes(route, method, options) {
        const parts = route.split('/');

        switch (method) {
            case 'GET':
                if (parts.length === 1) {
                    return createMockResponse(200, mockData.clientes);
                } else {
                    const id = parseInt(parts[1]);
                    const item = mockData.clientes.find(c => c.id === id);
                    return item
                        ? createMockResponse(200, item)
                        : createMockResponse(404, { message: 'Cliente não encontrado' });
                }

            case 'POST':
                const newItem = JSON.parse(options.body);
                newItem.id = Math.max(...mockData.clientes.map(c => c.id)) + 1;
                mockData.clientes.push(newItem);
                return createMockResponse(201, newItem);

            default:
                return createMockResponse(405, { message: 'Método não permitido' });
        }
    }

    // ============================================================
    // PRODUTOS
    // ============================================================

    function handleProdutos(route, method, options) {
        const parts = route.split('/');

        switch (method) {
            case 'GET':
                if (parts.length === 1) {
                    return createMockResponse(200, mockData.produtos);
                } else {
                    const id = parseInt(parts[1]);
                    const item = mockData.produtos.find(p => p.id === id);
                    return item
                        ? createMockResponse(200, item)
                        : createMockResponse(404, { message: 'Produto não encontrado' });
                }

            default:
                return createMockResponse(405, { message: 'Método não permitido' });
        }
    }

    // ============================================================
    // HELPERS
    // ============================================================

    function extractRoute(url) {
        // Extrai rota de /api/fornecedores -> fornecedores
        const match = url.match(/\/api\/(.+)/);
        return match ? match[1] : '';
    }

    function createMockResponse(status, data) {
        return Promise.resolve({
            ok: status >= 200 && status < 300,
            status: status,
            statusText: getStatusText(status),
            headers: new Headers({
                'Content-Type': 'application/json'
            }),
            json: () => Promise.resolve(data),
            text: () => Promise.resolve(JSON.stringify(data))
        });
    }

    function getStatusText(status) {
        const texts = {
            200: 'OK',
            201: 'Created',
            204: 'No Content',
            400: 'Bad Request',
            401: 'Unauthorized',
            404: 'Not Found',
            405: 'Method Not Allowed',
            500: 'Internal Server Error'
        };

        return texts[status] || 'Unknown';
    }

    // ============================================================
    // INIT
    // ============================================================

    console.log('✅ Mock API carregado');
    console.log('📦 Dados disponíveis:', Object.keys(mockData));

})();

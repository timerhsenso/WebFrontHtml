/**
 * Fornecedores Controller
 * 
 * Responsabilidades:
 * - Gerenciar a UI da página de fornecedores
 * - Inicializar DataTables
 * - Lidar com eventos de UI (criar, editar, excluir)
 * - Comunicar com o API Service
 * 
 * @author Carlos - RhSensoERP
 * @version 1.0.0
 */

export class FornecedoresController {
    constructor(apiService) {
        this.api = apiService;
        this.grid = null;
        this.currentView = 'all'; // all, active, inactive, pending, starred
        this.listen();
    }

    /**
     * Escuta evento de página carregada
     */
    listen() {
        document.addEventListener('page:loaded', (e) => {
            if (e.detail.route === 'fornecedores') {
                this.init();
            }
        });
    }

    /**
     * Inicializa o controller quando a página é carregada
     */
    async init() {
        console.log('🔄 Inicializando FornecedoresController...');

        try {
            this.showLoader();

            // Carregar dados da API
            const data = await this.api.getAll();
            console.log(`✅ ${data.length} fornecedores carregados`);

            // Renderizar grid
            this.renderGrid(data);

            // Configurar event listeners
            this.attachEvents();

            console.log('✅ FornecedoresController inicializado');

        } catch (error) {
            console.error('❌ Erro ao inicializar controller:', error);
            this.showError(error.message);
        } finally {
            this.hideLoader();
        }
    }

    /**
     * Renderiza DataTables com os dados
     * @param {Array} data - Lista de fornecedores
     */
    renderGrid(data) {
        const gridElement = $('#gridFornecedores');

        if (gridElement.length === 0) {
            console.error('❌ Elemento #gridFornecedores não encontrado');
            return;
        }

        // Destruir instância anterior (se existir)
        if (this.grid) {
            this.grid.destroy();
        }

        // Inicializar DataTables
        this.grid = gridElement.DataTable({
            data: data,
            columns: [
                {
                    data: 'id',
                    title: 'ID',
                    width: '60px',
                    className: 'text-center'
                },
                {
                    data: 'razaoSocial',
                    title: 'Razão Social',
                    render: (data, type, row) => {
                        return `<strong>${data || '-'}</strong>`;
                    }
                },
                {
                    data: 'fantasia',
                    title: 'Nome Fantasia'
                },
                {
                    data: 'cnpj',
                    title: 'CNPJ',
                    width: '150px',
                    render: (data) => {
                        return this.formatCNPJ(data);
                    }
                },
                {
                    data: 'cidade',
                    title: 'Cidade'
                },
                {
                    data: 'uf',
                    title: 'UF',
                    width: '60px',
                    className: 'text-center'
                },
                {
                    data: 'status',
                    title: 'Status',
                    width: '100px',
                    className: 'text-center',
                    render: (data) => {
                        return this.renderStatusBadge(data);
                    }
                },
                {
                    data: null,
                    title: 'Ações',
                    width: '120px',
                    orderable: false,
                    className: 'text-center',
                    render: (data, type, row) => {
                        return `
                            <button class="btn btn-sm btn-primary" 
                                    onclick="app.controllers.fornecedores.edit(${row.id})"
                                    title="Editar">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger" 
                                    onclick="app.controllers.fornecedores.delete(${row.id})"
                                    title="Excluir">
                                <i class="fas fa-trash"></i>
                            </button>
                        `;
                    }
                }
            ],
            language: {
                url: '//cdn.datatables.net/plug-ins/1.13.7/i18n/pt-BR.json'
            },
            responsive: true,
            pageLength: 25,
            lengthMenu: [[10, 25, 50, 100, -1], [10, 25, 50, 100, "Todos"]],
            order: [[0, 'desc']], // Ordenar por ID DESC
            dom: '<"row"<"col-sm-12 col-md-6"l><"col-sm-12 col-md-6"f>>' +
                 '<"row"<"col-sm-12"tr>>' +
                 '<"row"<"col-sm-12 col-md-5"i><"col-sm-12 col-md-7"p>>',
            drawCallback: () => {
                console.log('📊 Grid atualizado');
            }
        });
    }

    /**
     * Configura event listeners da página
     */
    attachEvents() {
        // Botão Novo
        const btnNovo = document.getElementById('btnNovo');
        if (btnNovo) {
            btnNovo.onclick = () => this.create();
        }

        // Tabs de visualização (Todos, Ativos, Inativos, etc)
        document.querySelectorAll('.view-tab').forEach(tab => {
            tab.onclick = (e) => this.changeView(e.target.dataset.view);
        });

        console.log('✅ Event listeners configurados');
    }

    /**
     * Abre modal/drawer para criar novo fornecedor
     */
    async create() {
        console.log('➕ Criar novo fornecedor');

        // TODO: Implementar modal/drawer
        alert('Funcionalidade de criação será implementada com modal/drawer');

        // Exemplo de como seria:
        // const modal = new FornecedorModal('create');
        // const result = await modal.show();
        // 
        // if (result) {
        //     await this.api.create(result);
        //     this.refresh();
        //     this.showSuccess('Fornecedor criado com sucesso!');
        // }
    }

    /**
     * Edita fornecedor existente
     * @param {number} id - ID do fornecedor
     */
    async edit(id) {
        console.log(`✏️ Editar fornecedor ${id}`);

        try {
            this.showLoader();

            // Buscar dados do fornecedor
            const data = await this.api.getById(id);

            // TODO: Abrir modal/drawer com dados
            alert(`Editar fornecedor: ${data.razaoSocial}`);

            // Exemplo de como seria:
            // const modal = new FornecedorModal('edit', data);
            // const result = await modal.show();
            // 
            // if (result) {
            //     await this.api.update(id, result);
            //     this.refresh();
            //     this.showSuccess('Fornecedor atualizado com sucesso!');
            // }

        } catch (error) {
            console.error('❌ Erro ao editar:', error);
            this.showError(error.message);
        } finally {
            this.hideLoader();
        }
    }

    /**
     * Exclui fornecedor
     * @param {number} id - ID do fornecedor
     */
    async delete(id) {
        console.log(`🗑️ Excluir fornecedor ${id}`);

        if (!confirm('Tem certeza que deseja excluir este fornecedor?')) {
            return;
        }

        try {
            this.showLoader();

            await this.api.delete(id);

            // Refresh grid
            this.refresh();

            this.showSuccess('Fornecedor excluído com sucesso!');

        } catch (error) {
            console.error('❌ Erro ao excluir:', error);
            this.showError(error.message);
        } finally {
            this.hideLoader();
        }
    }

    /**
     * Atualiza o grid com novos dados
     */
    async refresh() {
        console.log('🔄 Atualizando grid...');

        try {
            const data = await this.api.getAll();
            
            if (this.grid) {
                this.grid.clear();
                this.grid.rows.add(data);
                this.grid.draw();
            }

            console.log('✅ Grid atualizado');

        } catch (error) {
            console.error('❌ Erro ao atualizar grid:', error);
        }
    }

    /**
     * Muda a visualização (todos, ativos, inativos, etc)
     * @param {string} view - Nome da view
     */
    async changeView(view) {
        console.log(`👁️ Mudando view para: ${view}`);

        this.currentView = view;

        // Atualizar tabs visuais
        document.querySelectorAll('.view-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.view === view);
        });

        // Aplicar filtro no grid
        let searchTerm = '';
        
        switch(view) {
            case 'active':
                searchTerm = 'ativo';
                break;
            case 'inactive':
                searchTerm = 'inativo';
                break;
            case 'pending':
                searchTerm = 'pendente';
                break;
            case 'starred':
                // TODO: Implementar lógica de favoritos
                searchTerm = '';
                break;
            default:
                searchTerm = '';
        }

        if (this.grid) {
            this.grid.search(searchTerm).draw();
        }
    }

    /**
     * Formata CNPJ
     * @param {string} cnpj - CNPJ sem formatação
     * @returns {string} - CNPJ formatado
     */
    formatCNPJ(cnpj) {
        if (!cnpj) return '-';

        // Remove não-numéricos
        cnpj = cnpj.replace(/\D/g, '');

        // Aplica máscara XX.XXX.XXX/XXXX-XX
        return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
    }

    /**
     * Renderiza badge de status
     * @param {string} status - Status do fornecedor
     * @returns {string} - HTML do badge
     */
    renderStatusBadge(status) {
        const badges = {
            'ativo': '<span class="badge badge-success">Ativo</span>',
            'inativo': '<span class="badge badge-secondary">Inativo</span>',
            'pendente': '<span class="badge badge-warning">Pendente</span>',
            'bloqueado': '<span class="badge badge-danger">Bloqueado</span>'
        };

        return badges[status] || `<span class="badge badge-secondary">${status}</span>`;
    }

    /**
     * Mostra loader
     */
    showLoader() {
        const loader = document.getElementById('contentLoader');
        if (loader) {
            loader.style.display = 'block';
        }
    }

    /**
     * Esconde loader
     */
    hideLoader() {
        const loader = document.getElementById('contentLoader');
        if (loader) {
            loader.style.display = 'none';
        }
    }

    /**
     * Mostra mensagem de erro
     * @param {string} message - Mensagem de erro
     */
    showError(message) {
        // TODO: Implementar toast/notification
        console.error('❌', message);
        alert(`Erro: ${message}`);
    }

    /**
     * Mostra mensagem de sucesso
     * @param {string} message - Mensagem de sucesso
     */
    showSuccess(message) {
        // TODO: Implementar toast/notification
        console.log('✅', message);
        alert(message);
    }
}

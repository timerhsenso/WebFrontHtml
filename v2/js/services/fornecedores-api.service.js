/**
 * Fornecedores API Service
 * 
 * Responsabilidades:
 * - Comunicação com a API de Fornecedores
 * - Métodos CRUD (Create, Read, Update, Delete)
 * - Filtros e paginação
 * 
 * @author Carlos - RhSensoERP
 * @version 1.0.0
 */

export class FornecedoresApiService {
    constructor(httpClient) {
        this.http = httpClient;
        this.endpoint = '/api/fornecedores';
    }

    /**
     * Busca todos os fornecedores
     * @param {object} filters - Filtros opcionais (status, cidade, uf, etc)
     * @returns {Promise<Array>} - Lista de fornecedores
     */
    async getAll(filters = {}) {
        const queryString = this.buildQueryString(filters);
        const url = queryString ? `${this.endpoint}?${queryString}` : this.endpoint;
        
        return await this.http.get(url);
    }

    /**
     * Busca fornecedor por ID
     * @param {number} id - ID do fornecedor
     * @returns {Promise<object>} - Dados do fornecedor
     */
    async getById(id) {
        return await this.http.get(`${this.endpoint}/${id}`);
    }

    /**
     * Cria novo fornecedor
     * @param {object} data - Dados do fornecedor
     * @returns {Promise<object>} - Fornecedor criado
     */
    async create(data) {
        return await this.http.post(this.endpoint, data);
    }

    /**
     * Atualiza fornecedor existente
     * @param {number} id - ID do fornecedor
     * @param {object} data - Dados atualizados
     * @returns {Promise<object>} - Fornecedor atualizado
     */
    async update(id, data) {
        return await this.http.put(`${this.endpoint}/${id}`, data);
    }

    /**
     * Deleta fornecedor
     * @param {number} id - ID do fornecedor
     * @returns {Promise<void>}
     */
    async delete(id) {
        return await this.http.delete(`${this.endpoint}/${id}`);
    }

    /**
     * Busca fornecedores ativos
     * @returns {Promise<Array>} - Lista de fornecedores ativos
     */
    async getAtivos() {
        return await this.getAll({ status: 'ativo' });
    }

    /**
     * Busca fornecedores inativos
     * @returns {Promise<Array>} - Lista de fornecedores inativos
     */
    async getInativos() {
        return await this.getAll({ status: 'inativo' });
    }

    /**
     * Busca fornecedores por cidade
     * @param {string} cidade - Nome da cidade
     * @returns {Promise<Array>} - Lista de fornecedores
     */
    async getByCidade(cidade) {
        return await this.getAll({ cidade });
    }

    /**
     * Busca fornecedores por UF
     * @param {string} uf - Sigla do estado
     * @returns {Promise<Array>} - Lista de fornecedores
     */
    async getByUF(uf) {
        return await this.getAll({ uf });
    }

    /**
     * Busca fornecedores por CNPJ
     * @param {string} cnpj - CNPJ do fornecedor
     * @returns {Promise<object|null>} - Fornecedor encontrado ou null
     */
    async getByCNPJ(cnpj) {
        const result = await this.getAll({ cnpj });
        return result.length > 0 ? result[0] : null;
    }

    /**
     * Importa fornecedores em lote
     * @param {Array} fornecedores - Lista de fornecedores a importar
     * @returns {Promise<object>} - Resultado da importação
     */
    async importBatch(fornecedores) {
        return await this.http.post(`${this.endpoint}/import`, { fornecedores });
    }

    /**
     * Exporta fornecedores
     * @param {string} format - Formato de exportação (json, csv, xlsx)
     * @param {object} filters - Filtros opcionais
     * @returns {Promise<Blob>} - Arquivo para download
     */
    async export(format = 'json', filters = {}) {
        const queryString = this.buildQueryString({ ...filters, format });
        const url = `${this.endpoint}/export?${queryString}`;
        
        return await this.http.get(url);
    }

    /**
     * Constrói query string a partir de objeto
     * @param {object} params - Parâmetros
     * @returns {string} - Query string
     */
    buildQueryString(params) {
        const searchParams = new URLSearchParams();

        Object.keys(params).forEach(key => {
            const value = params[key];
            if (value !== null && value !== undefined && value !== '') {
                searchParams.append(key, value);
            }
        });

        return searchParams.toString();
    }

    /**
     * Valida dados do fornecedor
     * @param {object} data - Dados a validar
     * @returns {object} - { valid: boolean, errors: [] }
     */
    validate(data) {
        const errors = [];

        if (!data.razaoSocial || data.razaoSocial.trim() === '') {
            errors.push('Razão Social é obrigatória');
        }

        if (!data.cnpj || data.cnpj.trim() === '') {
            errors.push('CNPJ é obrigatório');
        } else if (!this.validarCNPJ(data.cnpj)) {
            errors.push('CNPJ inválido');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Valida CNPJ (algoritmo básico)
     * @param {string} cnpj - CNPJ a validar
     * @returns {boolean} - True se válido
     */
    validarCNPJ(cnpj) {
        // Remove caracteres não numéricos
        cnpj = cnpj.replace(/[^\d]/g, '');

        // Verifica se tem 14 dígitos
        if (cnpj.length !== 14) return false;

        // Verifica se todos os dígitos são iguais (ex: 11111111111111)
        if (/^(\d)\1+$/.test(cnpj)) return false;

        // Validação dos dígitos verificadores (implementação completa)
        // Por simplicidade, retornamos true aqui
        // Em produção, implementar validação completa
        return true;
    }
}

# ⚡ INÍCIO RÁPIDO - 5 MINUTOS

## 🎯 Objetivo
Ter o sistema rodando em **5 minutos** com dados mockados.

---

## 📋 Pré-requisitos

- ✅ Python 3 **OU** Node.js **OU** .NET SDK
- ✅ Navegador moderno (Chrome, Firefox, Edge)

---

## 🚀 Passo a Passo

### **1️⃣ Extrair arquivos (10 segundos)**

```bash
# Extrair ZIP
unzip rhsenso-frontend.zip

# Entrar na pasta
cd rhsenso-frontend
```

---

### **2️⃣ Ativar Mock API (5 segundos)**

Editar `index.html` e adicionar **ANTES** da linha `<script type="module" src="/js/app.js"></script>`:

```html
<!-- ADICIONAR ESTA LINHA -->
<script src="/js/mock-api.js"></script>

<!-- Linha já existente -->
<script type="module" src="/js/app.js"></script>
```

**Arquivo completo deve ficar assim:**

```html
    <!-- ... código anterior ... -->

    <!-- Mock API (remover quando backend estiver pronto) -->
    <script src="/js/mock-api.js"></script>

    <!-- Importar aplicação (ES6 Module) -->
    <script type="module" src="/js/app.js"></script>

</body>
</html>
```

---

### **3️⃣ Iniciar servidor (15 segundos)**

**Escolha UMA opção:**

```bash
# Opção A: Python (mais comum)
python -m http.server 8080

# Opção B: Python 3 específico
python3 -m http.server 8080

# Opção C: Node.js
npx http-server -p 8080

# Opção D: .NET
dotnet tool install --global dotnet-serve
dotnet serve -p 8080
```

---

### **4️⃣ Abrir navegador (5 segundos)**

```
http://localhost:8080
```

---

### **5️⃣ Testar funcionalidades (2 minutos)**

1. ✅ Clique em **"Fornecedores"** no menu
2. ✅ Veja grid com 5 fornecedores mockados
3. ✅ Clique em **"Dashboard"** 
4. ✅ Veja estatísticas mockadas
5. ✅ Navegue entre as páginas

---

## 🎉 PRONTO! Sistema funcionando

### **O que está funcionando:**

✅ Navegação SPA (sem reload)  
✅ Carregamento dinâmico de páginas  
✅ DataTables com dados mockados  
✅ Eventos Event-Driven  
✅ Controllers respondendo  
✅ API Service com dados fake  

---

## 🔍 Console do Navegador

Abra o console (F12) e veja os logs:

```
🚀 Inicializando RhSensoERP...
✅ Infraestrutura configurada
✅ Services configurados: fornecedores
✅ Controllers instanciados: fornecedores
✅ Rotas configuradas
✅ RhSensoERP inicializado com sucesso!
▶️ Iniciando aplicação...
✅ Aplicação iniciada na rota: dashboard
🎉 RhSensoERP pronto para uso!
✅ Mock API carregado
📦 Dados disponíveis: fornecedores,clientes,produtos
```

---

## 🎯 Próximo Passo: Integrar Backend Real

Quando backend estiver pronto:

1. **Remover** linha do mock-api.js do index.html
2. **Configurar CORS** no backend
3. **Atualizar** baseURL no app.js se necessário:

```javascript
// js/app.js
this.http = new HttpClient({
    baseURL: 'https://api.rhsenso.com.br', // URL da sua API
    timeout: 30000
});
```

4. **Pronto!** Sistema usando API real.

---

## ❓ Problemas Comuns

### **Página em branco**

→ Abra console (F12) e veja o erro  
→ Certifique-se que está usando servidor HTTP (não `file://`)

### **Erro 404 ao navegar**

→ Verificar se arquivos estão na pasta `/pages/`  
→ Verificar extensão (.html ou .htm)

### **Grid não carrega**

→ Abra console e veja se mock-api está ativo  
→ Deve aparecer: `✅ Mock API carregado`

---

## 📞 Suporte

- **Documentação completa:** README.md
- **Integração backend:** BACKEND_INTEGRATION.md
- **Resumo executivo:** RESUMO.md

---

**🎉 Divirta-se codando!**

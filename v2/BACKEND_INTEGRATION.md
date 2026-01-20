# 🔌 Guia de Integração Backend (.NET 8)

## 📋 Índice

- [Estrutura da API](#estrutura-da-api)
- [Controller de Exemplo](#controller-de-exemplo)
- [DTOs](#dtos)
- [Configuração CORS](#configuração-cors)
- [Autenticação JWT](#autenticação-jwt)
- [Paginação](#paginação)
- [Tratamento de Erros](#tratamento-de-erros)

---

## 🏗️ Estrutura da API

### **Endpoints Esperados pelo Frontend:**

```
GET    /api/fornecedores          - Lista todos
GET    /api/fornecedores/{id}     - Busca por ID
POST   /api/fornecedores          - Cria novo
PUT    /api/fornecedores/{id}     - Atualiza existente
DELETE /api/fornecedores/{id}     - Deleta
```

---

## 🎯 Controller de Exemplo

```csharp
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace RhSensoERP.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Se usar autenticação
public class FornecedoresController : ControllerBase
{
    private readonly IFornecedorService _service;
    private readonly ILogger<FornecedoresController> _logger;

    public FornecedoresController(
        IFornecedorService service,
        ILogger<FornecedoresController> logger)
    {
        _service = service;
        _logger = logger;
    }

    /// <summary>
    /// Lista todos os fornecedores
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(List<FornecedorDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status = null,
        [FromQuery] string? cidade = null,
        [FromQuery] string? uf = null)
    {
        try
        {
            var filtros = new FornecedorFiltro
            {
                Status = status,
                Cidade = cidade,
                UF = uf
            };

            var fornecedores = await _service.GetAllAsync(filtros);

            return Ok(fornecedores);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao buscar fornecedores");
            return StatusCode(500, new { message = "Erro ao buscar fornecedores" });
        }
    }

    /// <summary>
    /// Busca fornecedor por ID
    /// </summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(FornecedorDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id)
    {
        try
        {
            var fornecedor = await _service.GetByIdAsync(id);

            if (fornecedor == null)
            {
                return NotFound(new { message = $"Fornecedor {id} não encontrado" });
            }

            return Ok(fornecedor);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao buscar fornecedor {Id}", id);
            return StatusCode(500, new { message = "Erro ao buscar fornecedor" });
        }
    }

    /// <summary>
    /// Cria novo fornecedor
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(FornecedorDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create([FromBody] CreateFornecedorDto dto)
    {
        try
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var fornecedor = await _service.CreateAsync(dto);

            return CreatedAtAction(
                nameof(GetById),
                new { id = fornecedor.Id },
                fornecedor
            );
        }
        catch (ValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao criar fornecedor");
            return StatusCode(500, new { message = "Erro ao criar fornecedor" });
        }
    }

    /// <summary>
    /// Atualiza fornecedor existente
    /// </summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(FornecedorDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateFornecedorDto dto)
    {
        try
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var fornecedor = await _service.UpdateAsync(id, dto);

            if (fornecedor == null)
            {
                return NotFound(new { message = $"Fornecedor {id} não encontrado" });
            }

            return Ok(fornecedor);
        }
        catch (ValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao atualizar fornecedor {Id}", id);
            return StatusCode(500, new { message = "Erro ao atualizar fornecedor" });
        }
    }

    /// <summary>
    /// Deleta fornecedor
    /// </summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var deleted = await _service.DeleteAsync(id);

            if (!deleted)
            {
                return NotFound(new { message = $"Fornecedor {id} não encontrado" });
            }

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao deletar fornecedor {Id}", id);
            return StatusCode(500, new { message = "Erro ao deletar fornecedor" });
        }
    }
}
```

---

## 📦 DTOs

```csharp
namespace RhSensoERP.Application.DTOs;

/// <summary>
/// DTO de resposta de Fornecedor
/// </summary>
public class FornecedorDto
{
    public int Id { get; set; }
    public string RazaoSocial { get; set; } = string.Empty;
    public string? Fantasia { get; set; }
    public string Cnpj { get; set; } = string.Empty;
    public string? Cidade { get; set; }
    public string? UF { get; set; }
    public string Status { get; set; } = "ativo";
    public bool Favorito { get; set; }
    public DateTime CriadoEm { get; set; }
    public DateTime? AtualizadoEm { get; set; }
}

/// <summary>
/// DTO para criar Fornecedor
/// </summary>
public class CreateFornecedorDto
{
    [Required(ErrorMessage = "Razão Social é obrigatória")]
    [MaxLength(200)]
    public string RazaoSocial { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Fantasia { get; set; }

    [Required(ErrorMessage = "CNPJ é obrigatório")]
    [Cnpj(ErrorMessage = "CNPJ inválido")]
    public string Cnpj { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? Cidade { get; set; }

    [MaxLength(2)]
    public string? UF { get; set; }

    public string Status { get; set; } = "ativo";
}

/// <summary>
/// DTO para atualizar Fornecedor
/// </summary>
public class UpdateFornecedorDto
{
    [Required]
    [MaxLength(200)]
    public string RazaoSocial { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Fantasia { get; set; }

    [Required]
    [Cnpj]
    public string Cnpj { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? Cidade { get; set; }

    [MaxLength(2)]
    public string? UF { get; set; }

    public string Status { get; set; } = "ativo";
    public bool Favorito { get; set; }
}

/// <summary>
/// DTO de filtros
/// </summary>
public class FornecedorFiltro
{
    public string? Status { get; set; }
    public string? Cidade { get; set; }
    public string? UF { get; set; }
    public string? Cnpj { get; set; }
}
```

---

## 🔐 Configuração CORS (Program.cs)

```csharp
var builder = WebApplication.CreateBuilder(args);

// Adicionar CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .WithOrigins("http://localhost:8080", "https://rhsenso.com.br")
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Usar CORS (ANTES de UseAuthorization)
app.UseCors();

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();
```

---

## 🔑 Autenticação JWT

### **1. Configurar JWT no Program.cs**

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;

// Adicionar autenticação JWT
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)
            ),
            ClockSkew = TimeSpan.Zero
        };
    });

// No pipeline
app.UseAuthentication();
app.UseAuthorization();
```

### **2. Frontend - Enviar Token**

O `HttpClient` já envia automaticamente:

```javascript
// http-client.js já faz isso:
const token = localStorage.getItem('auth_token');
if (token) {
    headers['Authorization'] = `Bearer ${token}`;
}
```

### **3. Login Endpoint**

```csharp
[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        // Validar credenciais
        var user = await _authService.ValidateUserAsync(dto.Username, dto.Password);

        if (user == null)
        {
            return Unauthorized(new { message = "Credenciais inválidas" });
        }

        // Gerar token
        var token = _tokenService.GenerateToken(user);

        return Ok(new
        {
            token = token,
            expiresIn = 3600,
            user = new
            {
                id = user.Id,
                name = user.Name,
                email = user.Email
            }
        });
    }
}
```

---

## 📄 Paginação (Opcional)

```csharp
/// <summary>
/// Lista paginada de fornecedores
/// </summary>
[HttpGet]
public async Task<IActionResult> GetPaged(
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 25)
{
    var result = await _service.GetPagedAsync(page, pageSize);

    return Ok(new
    {
        data = result.Items,
        total = result.TotalItems,
        page = result.CurrentPage,
        pageSize = result.PageSize,
        totalPages = result.TotalPages
    });
}
```

---

## ⚠️ Tratamento de Erros Globais

```csharp
// Middleware de erro global
public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(
        RequestDelegate next,
        ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro não tratado");

            context.Response.StatusCode = 500;
            context.Response.ContentType = "application/json";

            var response = new
            {
                message = "Erro interno do servidor",
                details = ex.Message // Remover em produção
            };

            await context.Response.WriteAsJsonAsync(response);
        }
    }
}

// Registrar no Program.cs
app.UseMiddleware<ErrorHandlingMiddleware>();
```

---

## 📊 Exemplo de Response Padrão

```json
// Success (200 OK)
{
  "id": 1,
  "razaoSocial": "Tech Solutions Ltda",
  "fantasia": "Tech Solutions",
  "cnpj": "12.345.678/0001-90",
  "cidade": "São Paulo",
  "uf": "SP",
  "status": "ativo",
  "favorito": true,
  "criadoEm": "2026-01-20T10:30:00Z",
  "atualizadoEm": null
}

// Error (400 Bad Request)
{
  "message": "CNPJ inválido",
  "errors": {
    "Cnpj": ["O CNPJ informado é inválido"]
  }
}

// Error (404 Not Found)
{
  "message": "Fornecedor 999 não encontrado"
}

// Error (500 Internal Server Error)
{
  "message": "Erro interno do servidor"
}
```

---

## ✅ Checklist de Integração

- [ ] CORS configurado e testado
- [ ] Endpoints seguem padrão REST
- [ ] DTOs validados com DataAnnotations
- [ ] Autenticação JWT implementada (se necessário)
- [ ] Logs estruturados configurados
- [ ] Tratamento de erros global
- [ ] Swagger/OpenAPI documentado
- [ ] Testes de integração criados

---

## 🧪 Testar com cURL

```bash
# GET todos
curl -X GET "http://localhost:5000/api/fornecedores"

# GET por ID
curl -X GET "http://localhost:5000/api/fornecedores/1"

# POST criar
curl -X POST "http://localhost:5000/api/fornecedores" \
  -H "Content-Type: application/json" \
  -d '{
    "razaoSocial": "Nova Empresa Ltda",
    "cnpj": "12.345.678/0001-90",
    "cidade": "São Paulo",
    "uf": "SP"
  }'

# PUT atualizar
curl -X PUT "http://localhost:5000/api/fornecedores/1" \
  -H "Content-Type: application/json" \
  -d '{
    "razaoSocial": "Empresa Atualizada",
    "cnpj": "12.345.678/0001-90"
  }'

# DELETE
curl -X DELETE "http://localhost:5000/api/fornecedores/1"
```

---

## 📚 Referências

- [ASP.NET Core Web API](https://docs.microsoft.com/aspnet/core/web-api/)
- [JWT Authentication](https://jwt.io/)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)

---

**Pronto para produção! 🚀**

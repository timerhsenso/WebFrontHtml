/**
 * Login Page - Script Seguro
 * Não depende de frameworks, apenas Vanilla JS
 */

import { AuthService } from '../core/auth-service.js';
import { Config } from '../core/config.js';

class LoginPage {
    constructor() {
        this.authService = new AuthService();
        this.form = document.getElementById('loginForm');
        this.btnLogin = document.getElementById('btnLogin');
        this.errorAlert = document.getElementById('errorAlert');
        this.loginAttempts = 0;
        this.maxAttempts = 5;
        this.lockoutDuration = 15 * 60 * 1000; // 15 minutos

        this.init();
    }

    init() {
        // Verificar se já está autenticado
        if (this.authService.isAuthenticated()) {
            window.location.href = '/app.html';
            return;
        }

        // Verificar lockout
        this.checkLockout();

        // Event listeners
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.setupPasswordToggle();
        this.setupInputValidation();
    }

    setupPasswordToggle() {
        const toggleBtn = document.getElementById('togglePassword');
        const passwordInput = document.getElementById('password');

        toggleBtn.addEventListener('click', () => {
            const type = passwordInput.type === 'password' ? 'text' : 'password';
            passwordInput.type = type;
            
            const icon = toggleBtn.querySelector('i');
            icon.classList.toggle('fa-eye');
            icon.classList.toggle('fa-eye-slash');
        });
    }

    setupInputValidation() {
        const inputs = this.form.querySelectorAll('.form-control');
        
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                if (input.classList.contains('is-invalid')) {
                    input.classList.remove('is-invalid');
                }
                this.hideError();
            });
        });
    }

    checkLockout() {
        const lockoutUntil = sessionStorage.getItem('lockout_until');
        
        if (lockoutUntil) {
            const lockoutTime = parseInt(lockoutUntil, 10);
            const now = Date.now();
            
            if (now < lockoutTime) {
                const remainingMinutes = Math.ceil((lockoutTime - now) / 60000);
                this.disableForm(`Muitas tentativas de login. Tente novamente em ${remainingMinutes} minutos.`);
                
                setTimeout(() => {
                    this.enableForm();
                    sessionStorage.removeItem('lockout_until');
                    sessionStorage.removeItem('login_attempts');
                }, lockoutTime - now);
                
                return true;
            } else {
                sessionStorage.removeItem('lockout_until');
                sessionStorage.removeItem('login_attempts');
            }
        }
        
        return false;
    }

    async handleSubmit(e) {
        e.preventDefault();

        if (this.checkLockout()) {
            return;
        }

        // Validar form
        if (!this.validateForm()) {
            return;
        }

        const formData = {
            loginIdentifier: this.sanitizeInput(document.getElementById('loginIdentifier').value.trim()),
            password: document.getElementById('password').value,
            rememberMe: document.getElementById('rememberMe').checked
        };

        try {
            this.setLoading(true);
            this.hideError();

            const result = await this.authService.login(formData);

            if (result.success) {
                // Login bem-sucedido
                sessionStorage.removeItem('login_attempts');
                sessionStorage.removeItem('lockout_until');
                
                // Redirecionar
                window.location.href = '/app.html';
            } else {
                // Falha no login
                this.incrementLoginAttempts();
                this.showError(result.message || 'Credenciais inválidas');
            }

        } catch (error) {
            console.error('Erro no login:', error);
            this.incrementLoginAttempts();
            this.showError(error.message || 'Erro ao processar login');
        } finally {
            this.setLoading(false);
        }
    }

    validateForm() {
        let isValid = true;
        const loginIdentifier = document.getElementById('loginIdentifier');
        const password = document.getElementById('password');

        if (!loginIdentifier.value.trim()) {
            loginIdentifier.classList.add('is-invalid');
            isValid = false;
        }

        if (!password.value) {
            password.classList.add('is-invalid');
            isValid = false;
        }

        return isValid;
    }

    sanitizeInput(input) {
        return input
            .replace(/[<>]/g, '')
            .replace(/javascript:/gi, '')
            .replace(/on\w+=/gi, '');
    }

    incrementLoginAttempts() {
        const attempts = parseInt(sessionStorage.getItem('login_attempts') || '0', 10);
        const newAttempts = attempts + 1;
        
        sessionStorage.setItem('login_attempts', newAttempts.toString());
        
        if (newAttempts >= this.maxAttempts) {
            const lockoutUntil = Date.now() + this.lockoutDuration;
            sessionStorage.setItem('lockout_until', lockoutUntil.toString());
            this.checkLockout();
            return true;
        }
        
        const remainingAttempts = this.maxAttempts - newAttempts;
        if (remainingAttempts <= 2) {
            const currentError = document.getElementById('errorMessage').textContent;
            this.showError(`${currentError} (${remainingAttempts} tentativa${remainingAttempts !== 1 ? 's' : ''} restante${remainingAttempts !== 1 ? 's' : ''})`);
        }
        
        return false;
    }

    setLoading(loading) {
        this.btnLogin.disabled = loading;
        if (loading) {
            this.btnLogin.classList.add('loading');
        } else {
            this.btnLogin.classList.remove('loading');
        }
    }

    showError(message) {
        this.errorAlert.style.display = 'flex';
        document.getElementById('errorMessage').textContent = message;
    }

    hideError() {
        this.errorAlert.style.display = 'none';
    }

    disableForm(message) {
        this.form.querySelectorAll('input, button').forEach(el => el.disabled = true);
        this.showError(message);
    }

    enableForm() {
        this.form.querySelectorAll('input, button').forEach(el => el.disabled = false);
        this.hideError();
    }
}

// Inicializar quando DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new LoginPage());
} else {
    new LoginPage();
}
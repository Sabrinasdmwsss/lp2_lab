// Менеджер паролей PWA - Работает через file:// протокол
class PasswordManager {
    constructor() {
        this.passwords = [];
        this.isPasswordsVisible = false;
        this.isFileProtocol = window.location.protocol === 'file:';
        this.isLocalhost = window.location.hostname === 'localhost' || 
                          window.location.hostname === '127.0.0.1';
        this.init();
    }

    // Инициализация приложения
    init() {
        this.loadPasswords();
        this.setupEventListeners();
        this.renderPasswords();
        this.checkProtocol();
        this.setupPWA();
    }

    // Проверка протокола и показ предупреждения
    checkProtocol() {
        if (this.isFileProtocol) {
            // Показываем предупреждение только при первом запуске
            if (!localStorage.getItem('fileWarningShown')) {
                const warning = document.getElementById('protocolWarning');
                if (warning) {
                    warning.style.display = 'block';
                    
                    document.getElementById('closeWarning').addEventListener('click', () => {
                        warning.style.display = 'none';
                        localStorage.setItem('fileWarningShown', 'true');
                    });
                }
            }
            
            this.showNotification(
                'Приложение запущено в режиме файла. Для установки как приложения используйте инструкцию.',
                'warning'
            );
        }
    }

    // Настройка PWA возможностей
    setupPWA() {
        // Проверяем, можем ли мы использовать PWA функции
        this.checkPWACompatibility();
        
        // Проверяем, установлено ли уже приложение
        this.checkIfInstalled();
        
        // Настраиваем установку вручную
        this.setupManualInstall();
    }

    // Проверка совместимости PWA
    checkPWACompatibility() {
        const compatibility = {
            serviceWorker: 'serviceWorker' in navigator,
            localStorage: 'localStorage' in window,
            manifest: 'onbeforeinstallprompt' in window,
            standalone: window.matchMedia('(display-mode: standalone)').matches
        };
        
        console.log('PWA Совместимость:', compatibility);
        
        // Для file:// протокола Service Worker недоступен
        if (this.isFileProtocol && compatibility.serviceWorker) {
            this.showNotification('Service Worker недоступен через file:// протокол', 'warning');
        }
    }

    // Проверка, установлено ли приложение
    checkIfInstalled() {
        // Проверяем режим отображения
        if (window.matchMedia('(display-mode: standalone)').matches) {
            document.body.classList.add('standalone-mode');
            this.showNotification('Приложение запущено в standalone режиме', 'warning');
        }
        
        // Проверяем referrer на iOS
        if (document.referrer && document.referrer.includes('ios-app://')) {
            document.body.classList.add('installed');
        }
    }

    // Настройка ручной установки
    setupManualInstall() {
        const manualBtn = document.getElementById('installManualBtn');
        if (manualBtn) {
            manualBtn.addEventListener('click', () => {
                this.showInstallInstructions();
            });
        }
        
        // Показываем кнопку установки, если доступна автоматическая установка
        this.setupAutoInstall();
    }

    // Настройка автоматической установки (если доступно)
    setupAutoInstall() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            
            const installBtn = document.getElementById('installBtn');
            if (installBtn) {
                installBtn.style.display = 'flex';
                
                installBtn.addEventListener('click', () => {
                    e.prompt();
                    
                    e.userChoice.then((choiceResult) => {
                        if (choiceResult.outcome === 'accepted') {
                            this.showNotification('Приложение устанавливается!');
                        } else {
                            this.showNotification('Установка отменена', 'warning');
                        }
                        installBtn.style.display = 'none';
                    });
                });
            }
        });
    }

    // Показать инструкции по установке
    showInstallInstructions() {
        const modal = document.getElementById('installModal');
        if (modal) {
            modal.style.display = 'flex';
            
            const closeBtn = modal.querySelector('.close-install-modal');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => {
                    modal.style.display = 'none';
                });
            }
            
            // Копирование кода
            const copyBtn = modal.querySelector('.copy-code');
            if (copyBtn) {
                copyBtn.addEventListener('click', () => {
                    const code = modal.querySelector('code').textContent;
                    navigator.clipboard.writeText(code)
                        .then(() => {
                            this.showNotification('Команда скопирована в буфер обмена');
                        })
                        .catch(() => {
                            // Fallback для старых браузеров
                            const textArea = document.createElement('textarea');
                            textArea.value = code;
                            document.body.appendChild(textArea);
                            textArea.select();
                            document.execCommand('copy');
                            document.body.removeChild(textArea);
                            this.showNotification('Команда скопирована');
                        });
                });
            }
            
            // Закрытие при клике вне модального окна
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        }
    }

    // Загрузка паролей из localStorage
    loadPasswords() {
        try {
            const saved = localStorage.getItem('passwordManagerData');
            if (saved) {
                this.passwords = JSON.parse(saved);
                console.log(`Загружено ${this.passwords.length} паролей`);
            }
        } catch (e) {
            console.error('Ошибка загрузки данных:', e);
            this.passwords = [];
            this.showNotification('Ошибка загрузки сохраненных данных', 'error');
        }
    }

    // Сохранение паролей в localStorage
    savePasswords() {
        try {
            localStorage.setItem('passwordManagerData', JSON.stringify(this.passwords));
        } catch (e) {
            console.error('Ошибка сохранения данных:', e);
            this.showNotification('Ошибка сохранения данных. Возможно, недостаточно места.', 'error');
        }
    }

    // Установка обработчиков событий
    setupEventListeners() {
        // Форма добавления пароля
        const form = document.getElementById('passwordForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // Переключение видимости пароля
        const toggleBtn = document.getElementById('togglePassword');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => this.togglePasswordVisibility());
        }

        // Генератор паролей
        const toggleGeneratorBtn = document.getElementById('toggleGenerator');
        if (toggleGeneratorBtn) {
            toggleGeneratorBtn.addEventListener('click', () => this.toggleGenerator());
        }

        const generateBtn = document.getElementById('generateNew');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.generatePassword());
        }

        const useGeneratedBtn = document.getElementById('useGenerated');
        if (useGeneratedBtn) {
            useGeneratedBtn.addEventListener('click', () => this.useGeneratedPassword());
        }

        const copyGeneratedBtn = document.getElementById('copyGenerated');
        if (copyGeneratedBtn) {
            copyGeneratedBtn.addEventListener('click', () => this.copyGeneratedPassword());
        }

        const generatePasswordBtn = document.getElementById('generatePassword');
        if (generatePasswordBtn) {
            generatePasswordBtn.addEventListener('click', () => {
                const generator = document.getElementById('passwordGenerator');
                generator.style.display = generator.style.display === 'none' ? 'block' : 'none';
                if (generator.style.display === 'block') {
                    this.generatePassword();
                }
            });
        }

        // Длина пароля
        const lengthSlider = document.getElementById('passwordLength');
        const lengthValue = document.getElementById('lengthValue');
        if (lengthSlider && lengthValue) {
            lengthSlider.addEventListener('input', () => {
                lengthValue.textContent = lengthSlider.value;
            });
        }

        // Поиск
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', () => this.filterPasswords(searchInput.value));
        }

        // Кнопка показа/скрытия паролей
        const toggleViewBtn = document.getElementById('toggleView');
        if (toggleViewBtn) {
            toggleViewBtn.addEventListener('click', () => this.togglePasswordsVisibility());
        }

        // Кнопки в футере
        const exportBtn = document.getElementById('exportData');
        if (exportBtn) exportBtn.addEventListener('click', () => this.exportData());

        const importBtn = document.getElementById('importData');
        if (importBtn) importBtn.addEventListener('click', () => this.importData());

        const clearBtn = document.getElementById('clearData');
        if (clearBtn) clearBtn.addEventListener('click', () => this.clearData());

        // Модальное окно просмотра пароля
        const passwordModal = document.getElementById('passwordModal');
        if (passwordModal) {
            const closeModal = passwordModal.querySelector('.close-modal');
            if (closeModal) {
                closeModal.addEventListener('click', () => {
                    passwordModal.style.display = 'none';
                });
            }
            
            document.getElementById('copyPassword').addEventListener('click', () => {
                const password = document.getElementById('modalPassword').textContent;
                this.copyToClipboard(password);
                this.showNotification('Пароль скопирован');
                passwordModal.style.display = 'none';
            });
            
            document.getElementById('copyUsername').addEventListener('click', () => {
                const username = document.getElementById('modalUsername').textContent;
                this.copyToClipboard(username);
                this.showNotification('Логин скопирован');
                passwordModal.style.display = 'none';
            });
            
            // Закрытие при клике вне модального окна
            passwordModal.addEventListener('click', (e) => {
                if (e.target === passwordModal) {
                    passwordModal.style.display = 'none';
                }
            });
        }

        // Закрытие всех модальных окон при нажатии Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const modals = document.querySelectorAll('.modal');
                modals.forEach(modal => {
                    modal.style.display = 'none';
                });
            }
        });
    }

    // Обработка отправки формы
    handleFormSubmit(e) {
        e.preventDefault();
        
        const siteName = document.getElementById('siteName').value.trim();
        const siteUrl = document.getElementById('siteUrl').value.trim();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        if (!siteName || !username || !password) {
            this.showNotification('Заполните все обязательные поля!', 'warning');
            return;
        }
        
        const newPassword = {
            id: Date.now(),
            siteName,
            siteUrl: siteUrl || '',
            username,
            password,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.passwords.unshift(newPassword);
        this.savePasswords();
        this.renderPasswords();
        
        // Очистка формы
        document.getElementById('passwordForm').reset();
        const generator = document.getElementById('passwordGenerator');
        if (generator) generator.style.display = 'none';
        
        this.showNotification('Пароль успешно сохранен!');
        
        // Прокрутка к началу списка
        const passwordsList = document.getElementById('passwordsList');
        if (passwordsList) {
            passwordsList.scrollTop = 0;
        }
    }

    // Отображение списка паролей
    renderPasswords(filter = '') {
        const container = document.getElementById('passwordsList');
        const emptyState = document.getElementById('emptyState');
        
        if (!container) return;
        
        if (this.passwords.length === 0) {
            container.innerHTML = '<div class="empty-state" id="emptyState"><p>Нет сохраненных паролей. Добавьте первый пароль с помощью формы выше.</p></div>';
            return;
        }
        
        // Фильтрация паролей
        let filteredPasswords = this.passwords;
        if (filter) {
            const searchTerm = filter.toLowerCase();
            filteredPasswords = this.passwords.filter(p => 
                p.siteName.toLowerCase().includes(searchTerm) || 
                p.username.toLowerCase().includes(searchTerm) ||
                (p.siteUrl && p.siteUrl.toLowerCase().includes(searchTerm))
            );
        }
        
        if (filteredPasswords.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>Пароли не найдены по вашему запросу.</p></div>';
            return;
        }
        
        // Скрытие пустого состояния
        if (emptyState) emptyState.style.display = 'none';
        
        // Генерация HTML для списка паролей
        container.innerHTML = filteredPasswords.map(pass => {
            const displayPassword = this.isPasswordsVisible ? pass.password : '•'.repeat(8);
            const displaySiteName = this.escapeHtml(pass.siteName);
            const displayUsername = this.escapeHtml(pass.username);
            const displayUrl = pass.siteUrl ? this.escapeHtml(pass.siteUrl) : '';
            
            return `
                <div class="password-item" data-id="${pass.id}">
                    <div class="password-item-header">
                        <h3>${displaySiteName}</h3>
                        <span class="password-date">${new Date(pass.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div class="password-item-details">
                        <p><strong>Логин:</strong> ${displayUsername}</p>
                        <p><strong>Пароль:</strong> <span class="password-text">${displayPassword}</span></p>
                        ${displayUrl ? `<p><strong>URL:</strong> ${displayUrl.length > 30 ? displayUrl.substring(0, 30) + '...' : displayUrl}</p>` : ''}
                    </div>
                    <div class="password-item-actions">
                        <button class="btn copy-btn copy-password" data-password="${this.escapeHtml(pass.password)}">Копировать пароль</button>
                        <button class="btn copy-btn copy-username" data-username="${this.escapeHtml(pass.username)}">Копировать логин</button>
                        <button class="btn delete-btn delete-password">Удалить</button>
                    </div>
                </div>
            `;
        }).join('');
        
        // Добавление обработчиков для вновь созданных элементов
        this.addPasswordItemListeners();
    }

    // Добавление обработчиков событий для элементов пароля
    addPasswordItemListeners() {
        // Копирование пароля
        document.querySelectorAll('.copy-password').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const password = e.target.getAttribute('data-password');
                this.copyToClipboard(password);
                this.showNotification('Пароль скопирован в буфер обмена!');
            });
        });
        
        // Копирование логина
        document.querySelectorAll('.copy-username').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const username = e.target.getAttribute('data-username');
                this.copyToClipboard(username);
                this.showNotification('Логин скопирован в буфер обмена!');
            });
        });
        
        // Удаление пароля
        document.querySelectorAll('.delete-password').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const item = e.target.closest('.password-item');
                const id = parseInt(item.getAttribute('data-id'));
                this.deletePassword(id);
            });
        });
        
        // Просмотр деталей пароля
        document.querySelectorAll('.password-item').forEach(item => {
            item.addEventListener('click', (e) => {
                // Если клик был по кнопке, не открываем модальное окно
                if (e.target.tagName === 'BUTTON') return;
                
                const id = parseInt(item.getAttribute('data-id'));
                this.showPasswordDetails(id);
            });
        });
    }

    // Удаление пароля
    deletePassword(id) {
        if (confirm('Вы уверены, что хотите удалить этот пароль?')) {
            this.passwords = this.passwords.filter(p => p.id !== id);
            this.savePasswords();
            this.renderPasswords(document.getElementById('searchInput').value);
            this.showNotification('Пароль удален!');
        }
    }

    // Показать детали пароля в модальном окне
    showPasswordDetails(id) {
        const password = this.passwords.find(p => p.id === id);
        if (!password) return;
        
        document.getElementById('modalSiteName').textContent = password.siteName;
        document.getElementById('modalUrl').textContent = password.siteUrl || 'Не указан';
        document.getElementById('modalUsername').textContent = password.username;
        document.getElementById('modalPassword').textContent = password.password;
        
        document.getElementById('passwordModal').style.display = 'flex';
    }

    // Переключение видимости пароля в форме
    togglePasswordVisibility() {
        const passwordInput = document.getElementById('password');
        const toggleBtn = document.getElementById('togglePassword');
        
        if (!passwordInput || !toggleBtn) return;
        
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleBtn.textContent = '🙈';
        } else {
            passwordInput.type = 'password';
            toggleBtn.textContent = '👁';
        }
    }

    // Переключение видимости всех паролей в списке
    togglePasswordsVisibility() {
        this.isPasswordsVisible = !this.isPasswordsVisible;
        const toggleBtn = document.getElementById('toggleView');
        if (toggleBtn) {
            toggleBtn.textContent = this.isPasswordsVisible ? 'Скрыть пароли' : 'Показать пароли';
        }
        this.renderPasswords(document.getElementById('searchInput').value);
    }

    // Показать/скрыть генератор паролей
    toggleGenerator() {
        const generator = document.getElementById('passwordGenerator');
        const toggleBtn = document.getElementById('toggleGenerator');
        
        if (!generator || !toggleBtn) return;
        
        const isVisible = generator.style.display !== 'none';
        
        generator.style.display = isVisible ? 'none' : 'block';
        toggleBtn.textContent = isVisible ? 'Генератор паролей' : 'Скрыть генератор';
        
        if (!isVisible) {
            this.generatePassword();
        }
    }

    // Генерация пароля
    generatePassword() {
        const length = parseInt(document.getElementById('passwordLength').value) || 12;
        const useUppercase = document.getElementById('useUppercase').checked;
        const useLowercase = document.getElementById('useLowercase').checked;
        const useNumbers = document.getElementById('useNumbers').checked;
        const useSymbols = document.getElementById('useSymbols').checked;
        
        let charset = '';
        if (useUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (useLowercase) charset += 'abcdefghijklmnopqrstuvwxyz';
        if (useNumbers) charset += '0123456789';
        if (useSymbols) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';
        
        if (charset === '') {
            this.showNotification('Выберите хотя бы один тип символов!', 'warning');
            return;
        }
        
        let password = '';
        // Используем crypto API если доступно, иначе Math.random
        if (window.crypto && window.crypto.getRandomValues) {
            const values = new Uint32Array(length);
            window.crypto.getRandomValues(values);
            for (let i = 0; i < length; i++) {
                password += charset[values[i] % charset.length];
            }
        } else {
            for (let i = 0; i < length; i++) {
                const randomIndex = Math.floor(Math.random() * charset.length);
                password += charset[randomIndex];
            }
        }
        
        document.getElementById('generatedPassword').value = password;
    }

    // Использование сгенерированного пароля
    useGeneratedPassword() {
        const generatedPassword = document.getElementById('generatedPassword').value;
        if (generatedPassword) {
            document.getElementById('password').value = generatedPassword;
            document.getElementById('passwordGenerator').style.display = 'none';
            document.getElementById('toggleGenerator').textContent = 'Генератор паролей';
            this.showNotification('Пароль скопирован в форму!');
        }
    }

    // Копирование сгенерированного пароля
    copyGeneratedPassword() {
        const generatedPassword = document.getElementById('generatedPassword').value;
        if (generatedPassword) {
            this.copyToClipboard(generatedPassword);
            this.showNotification('Пароль скопирован в буфер обмена!');
        }
    }

    // Фильтрация паролей
    filterPasswords(searchTerm) {
        this.renderPasswords(searchTerm);
    }

    // Экспорт данных
    exportData() {
        try {
            const dataStr = JSON.stringify(this.passwords, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
            
            const exportFileDefaultName = 'passwords-backup-' + new Date().toISOString().slice(0,10) + '.json';
            
            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileDefaultName);
            linkElement.style.display = 'none';
            document.body.appendChild(linkElement);
            linkElement.click();
            document.body.removeChild(linkElement);
            
            this.showNotification('Данные экспортированы в файл ' + exportFileDefaultName);
        } catch (e) {
            console.error('Ошибка экспорта:', e);
            this.showNotification('Ошибка экспорта данных', 'error');
        }
    }

    // Импорт данных
    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,.txt';
        
        input.onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            
            reader.onload = event => {
                try {
                    const importedData = JSON.parse(event.target.result);
                    
                    // Проверка структуры данных
                    if (!Array.isArray(importedData)) {
                        throw new Error('Некорректный формат данных');
                    }
                    
                    // Проверяем наличие обязательных полей
                    const isValid = importedData.every(item => 
                        item.siteName && item.username && item.password
                    );
                    
                    if (!isValid) {
                        throw new Error('Некорректная структура данных');
                    }
                    
                    if (confirm(`Будет импортировано ${importedData.length} записей. Заменить текущие данные?`)) {
                        this.passwords = importedData;
                        this.savePasswords();
                        this.renderPasswords();
                        this.showNotification('Данные успешно импортированы!');
                    }
                } catch (error) {
                    console.error('Ошибка импорта:', error);
                    this.showNotification('Ошибка импорта данных: неверный формат файла', 'error');
                }
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    }

    // Очистка всех данных
    clearData() {
        if (confirm('Вы уверены, что хотите удалить ВСЕ пароли? Это действие нельзя отменить.')) {
            this.passwords = [];
            this.savePasswords();
            this.renderPasswords();
            this.showNotification('Все данные удалены!');
        }
    }

    // Копирование текста в буфер обмена
    copyToClipboard(text) {
        if (typeof text !== 'string') return;
        
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(err => {
                console.error('Ошибка копирования:', err);
                this.fallbackCopyText(text);
            });
        } else {
            this.fallbackCopyText(text);
        }
    }

    // Резервный метод копирования для старых браузеров
    fallbackCopyText(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
        } catch (err) {
            console.error('Fallback copy error:', err);
        }
        
        document.body.removeChild(textArea);
    }

    // Показать уведомление
    showNotification(message, type = 'success') {
        // Удаляем предыдущее уведомление, если есть
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Автоматическое удаление уведомления через 4 секунды
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'fadeOut 0.3s ease-out';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.remove();
                    }
                }, 300);
            }
        }, 4000);
    }

    // Экранирование HTML для безопасности
    escapeHtml(text) {
        if (typeof text !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Инициализация приложения после загрузки страницы
document.addEventListener('DOMContentLoaded', () => {
    const app = new PasswordManager();
    
    // Сохраняем ссылку на приложение в глобальной области видимости
    window.passwordManager = app;
    
    // Показываем информацию о протоколе
    console.log('Протокол:', window.location.protocol);
    console.log('Приложение инициализировано');
});
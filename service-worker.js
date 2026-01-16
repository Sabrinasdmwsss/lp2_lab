// В конструктор класса PasswordManager добавьте:
this.isServiceWorkerSupported = 'serviceWorker' in navigator;
this.isSecureContext = window.isSecureContext || window.location.protocol === 'https:' || 
                       window.location.hostname === 'localhost' || 
                       window.location.hostname === '127.0.0.1';

// Добавьте метод для регистрации Service Worker
registerServiceWorker() {
    if (!this.isServiceWorkerSupported || !this.isSecureContext) {
        console.log('Service Worker не поддерживается или небезопасный контекст');
        return;
    }
    
    if (this.isFileProtocol) {
        console.log('Service Worker не работает с file:// протоколом');
        this.showNotification(
            'Service Worker не доступен через file:// протокол. Для установки приложения используйте локальный сервер.',
            'warning'
        );
        return;
    }
    
    navigator.serviceWorker.register('service-worker.js')
        .then(registration => {
            console.log('Service Worker успешно зарегистрирован:', registration);
            
            // Проверяем обновления
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                console.log('Обнаружено обновление Service Worker');
                
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        this.showNotification(
                            'Доступна новая версия приложения. Перезагрузите страницу для обновления.',
                            'warning'
                        );
                    }
                });
            });
            
            // Отслеживаем сообщения от Service Worker
            navigator.serviceWorker.addEventListener('message', event => {
                if (event.data.type === 'SW_READY') {
                    console.log('Service Worker готов, версия:', event.data.version);
                }
            });
        })
        .catch(error => {
            console.error('Ошибка регистрации Service Worker:', error);
            this.showNotification(
                'Не удалось зарегистрировать Service Worker. Проверьте, что вы используете HTTPS или localhost.',
                'warning'
            );
        });
}

// Вызовите регистрацию в методе init():
init() {
    this.loadPasswords();
    this.setupEventListeners();
    this.renderPasswords();
    this.checkProtocol();
    this.setupPWA();
    
    // Регистрируем Service Worker если возможно
    this.registerServiceWorker();
}
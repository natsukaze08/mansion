// アプリケーション統合ファイル
// すべてのコンポーネントを安全に初期化

(function(window, document) {
    'use strict';
    
    // 初期化状態管理
    let initialized = false;
    let uiController = null;
    
    // DOM読み込み完了後の初期化
    function initializeApp() {
        if (initialized) {
            console.log('App already initialized');
            return;
        }
        
        try {
            // クラスの存在確認
            if (typeof PropertyCalculator === 'undefined') {
                console.error('PropertyCalculator not found');
                return;
            }
            
            if (typeof ChartManager === 'undefined') {
                console.error('ChartManager not found');
                return;
            }
            
            // UIControllerV3またはV2を探す
            let UIController = null;
            if (typeof UIControllerV3 !== 'undefined') {
                UIController = UIControllerV3;
                console.log('Using UIControllerV3');
            } else if (typeof UIControllerV2 !== 'undefined') {
                UIController = UIControllerV2;
                console.log('Using UIControllerV2');
            } else {
                console.error('No UI Controller found');
                return;
            }
            
            // UIコントローラーの初期化
            uiController = new UIController();
            window.uiController = uiController;
            
            initialized = true;
            console.log('Application initialized successfully');
            
        } catch (error) {
            console.error('Application initialization failed:', error);
            console.error('Stack trace:', error.stack);
        }
    }
    
    // DOMContentLoadedイベント
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeApp);
    } else {
        // すでにDOMが読み込まれている場合
        initializeApp();
    }
    
})(window, document);
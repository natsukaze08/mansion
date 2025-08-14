// メインJavaScriptファイル - 統合版
// 重複宣言を避けるため、条件付きで初期化

(function() {
    'use strict';
    
    // グローバル変数の初期化を防ぐ
    if (window.appInitialized) {
        console.log('App already initialized');
        return;
    }
    
    // 初期化フラグ
    window.appInitialized = true;
    
    // DOMが読み込まれたら初期化
    document.addEventListener('DOMContentLoaded', function() {
        try {
            // 必要なクラスが存在するか確認
            if (typeof PropertyCalculator === 'undefined') {
                console.error('PropertyCalculator class not found');
                return;
            }
            
            if (typeof ChartManager === 'undefined') {
                console.error('ChartManager class not found');
                return;
            }
            
            if (typeof UIControllerV2 === 'undefined') {
                console.error('UIControllerV2 class not found');
                return;
            }
            
            // UIコントローラーの初期化（重複を防ぐ）
            if (!window.uiController) {
                window.uiController = new UIControllerV2();
                console.log('UI Controller initialized successfully');
            }
            
        } catch (error) {
            console.error('Initialization error:', error);
        }
    });
})();
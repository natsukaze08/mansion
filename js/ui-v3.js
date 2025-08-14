// UI Control Module Version 3 - Enhanced with dual input controls

// クラスの重複宣言を防ぐ
if (typeof UIControllerV3 === 'undefined') {
    window.UIControllerV3 = class UIControllerV3 {
    constructor() {
        this.calculator = new PropertyCalculator();
        this.chartManager = new ChartManager();
        this.currentInputTab = 'property';
        this.init();
    }
    
    init() {
        try {
            this.attachEventListeners();
            this.syncAllInputs();
            // 初期表示の更新は少し遅延させる
            setTimeout(() => {
                this.updateAllDisplays();
            }, 100);
        } catch (error) {
            console.error('UIControllerV3 initialization error:', error);
        }
    }
    
    // イベントリスナー設定
    attachEventListeners() {
        // 入力タブ切り替え (Segmented Control対応)
        document.querySelectorAll('.segmented-tab, .input-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                this.switchInputTab(tabName);
            });
        });
        
        // 物件タイプ選択
        document.querySelectorAll('.property-type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.property-type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const type = btn.dataset.type;
                this.calculator.updateData('propertyType', type);
                
                // 築年数フィールドの表示/非表示
                const ageSection = document.getElementById('buildingAgeSection');
                if (type === 'used') {
                    ageSection.classList.remove('hidden');
                } else {
                    ageSection.classList.add('hidden');
                }
            });
        });
        
        // 購入方法選択
        document.querySelectorAll('.purchase-method-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.purchase-method-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const method = btn.dataset.method;
                this.calculator.updateData('purchaseMethod', method);
                
                // ローン詳細の表示/非表示
                const loanDetails = document.getElementById('loanDetails');
                if (method === 'loan') {
                    loanDetails.style.display = 'block';
                } else {
                    loanDetails.style.display = 'none';
                }
                
                this.updateMonthlyPaymentPreview();
            });
        });
        
        // ローン事務手数料タイプ選択
        document.querySelectorAll('.fee-type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.fee-type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const type = btn.dataset.type;
                
                if (type === 'percentage') {
                    document.getElementById('percentageFeeDetails').style.display = 'block';
                    document.getElementById('fixedFeeDetails').style.display = 'none';
                    this.calculator.updateData('loanFeeType', 'percentage');
                } else {
                    document.getElementById('percentageFeeDetails').style.display = 'none';
                    document.getElementById('fixedFeeDetails').style.display = 'block';
                    this.calculator.updateData('loanFeeType', 'fixed');
                }
            });
        });
        
        // 金利タイプ選択
        document.querySelectorAll('.interest-type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.interest-type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const type = btn.dataset.type;
                this.calculator.updateData('interestType', type);
                
                // 金利ヒントの更新
                const hint = document.getElementById('interestRateHint');
                const slider = document.getElementById('interestRateSlider');
                const input = document.getElementById('interestRateInput');
                
                if (type === 'variable') {
                    hint.textContent = '※変動金利の相場: 0.3-0.7%';
                    slider.value = '0.5';
                    input.value = '0.5';
                    this.calculator.updateData('interestRate', 0.5);
                } else {
                    hint.textContent = '※固定金利の相場: 1.0-1.8%';
                    slider.value = '1.3';
                    input.value = '1.3';
                    this.calculator.updateData('interestRate', 1.3);
                }
                
                this.updateMonthlyPaymentPreview();
            });
        });
        
        // 価格変動率ボタン
        document.querySelectorAll('.price-change-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.price-change-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const rate = parseFloat(btn.dataset.rate);
                document.getElementById('priceChangeRateSlider').value = rate;
                document.getElementById('priceChangeRateInput').value = rate;
                this.calculator.updateData('priceChangeRate', rate);
                this.updateEstimatedPrice();
            });
        });
        
        // スライダーと数値入力の双方向バインディング
        this.attachDualInputListeners();
        
        // セレクトボックスのリスナー
        this.attachSelectListeners();
        
        // チェックボックスの連動
        this.attachCheckboxListeners();
        
        // 売却希望価格の有効/無効切り替え
        document.getElementById('enableTargetPrice')?.addEventListener('change', (e) => {
            const slider = document.getElementById('targetPriceSlider');
            const input = document.getElementById('targetPriceInput');
            const display = document.getElementById('priceComparisonDisplay');
            
            if (e.target.checked) {
                slider.disabled = false;
                input.disabled = false;
                display.classList.remove('hidden');
                this.updatePriceComparison();
            } else {
                slider.disabled = true;
                input.disabled = true;
                display.classList.add('hidden');
            }
        });
        
        // 計算実行ボタン
        document.getElementById('calculateBtn')?.addEventListener('click', () => {
            this.calculate();
        });
        
        // Excel出力ボタン
        document.getElementById('exportBtn')?.addEventListener('click', () => {
            this.exportToExcel();
        });
        
        // リセットボタン
        document.getElementById('resetBtn')?.addEventListener('click', () => {
            if (confirm('すべての入力内容をリセットしますか？')) {
                this.reset();
            }
        });
        
        // 年齢入力のリスナー
        const ageInput = document.getElementById('borrowerAge');
        if (ageInput) {
            ageInput.addEventListener('input', () => {
                this.checkCompletionAge();
            });
            // 初期値でチェック
            this.checkCompletionAge();
        }
        
        // ローン期間変更時の年齢チェック
        const loanTermSelect = document.getElementById('loanTerm');
        if (loanTermSelect) {
            loanTermSelect.addEventListener('change', () => {
                this.checkCompletionAge();
            });
        }
        
        // 結果タブ切り替え
        document.querySelectorAll('.result-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                this.switchResultTab(tabName);
            });
        });
    }
    
    // 結果タブ切り替え
    switchResultTab(tabName) {
        // タブボタンの状態更新
        document.querySelectorAll('.result-tab').forEach(tab => {
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active', 'border-blue-500', 'text-blue-600');
                tab.classList.remove('text-gray-600');
            } else {
                tab.classList.remove('active', 'border-blue-500', 'text-blue-600');
                tab.classList.add('text-gray-600');
            }
        });
        
        // コンテンツの表示/非表示
        document.querySelectorAll('.result-tab-content').forEach(content => {
            content.classList.add('hidden');
        });
        
        const targetContent = document.getElementById(`${tabName}Tab`);
        if (targetContent) {
            targetContent.classList.remove('hidden');
        }
    }
    
    // スライダーと数値入力の双方向バインディング
    attachDualInputListeners() {
        const dualInputs = [
            {
                sliderId: 'propertyPriceSlider',
                inputId: 'propertyPriceInput',
                key: 'propertyPrice',
                multiplier: 10000,
                callback: () => this.updateEstimatedPrice()
            },
            {
                sliderId: 'propertyAreaSlider',
                inputId: 'propertyAreaInput',
                key: 'propertyArea',
                multiplier: 1,
                callback: () => {
                    this.updatePerSqmCost('management');
                    this.updatePerSqmCost('repair');
                }
            },
            {
                sliderId: 'buildingAgeSlider',
                inputId: 'buildingAgeInput',
                key: 'buildingAge',
                multiplier: 1
            },
            {
                sliderId: 'downPaymentSlider',
                inputId: 'downPaymentInput',
                key: 'downPayment',
                multiplier: 10000,
                callback: () => {
                    this.updateDownPaymentRatio();
                    this.updateLoanAmount();
                    this.updateMonthlyPaymentPreview();
                }
            },
            {
                sliderId: 'interestRateSlider',
                inputId: 'interestRateInput',
                key: 'interestRate',
                multiplier: 1,
                callback: () => this.updateMonthlyPaymentPreview()
            },
            {
                sliderId: 'managementFeeSlider',
                inputId: 'managementFeeInput',
                key: 'managementFee',
                multiplier: 1,
                callback: () => {
                    this.updatePerSqmCost('management');
                    this.updateMonthlyRunningCostPreview();
                }
            },
            {
                sliderId: 'repairReserveSlider',
                inputId: 'repairReserveInput',
                key: 'repairReserve',
                multiplier: 1,
                callback: () => {
                    this.updatePerSqmCost('repair');
                    this.updateMonthlyRunningCostPreview();
                }
            },
            {
                sliderId: 'propertyTaxSlider',
                inputId: 'propertyTaxInput',
                key: 'propertyTax',
                multiplier: 1,
                callback: () => this.updateMonthlyRunningCostPreview()
            },
            {
                sliderId: 'priceChangeRateSlider',
                inputId: 'priceChangeRateInput',
                key: 'priceChangeRate',
                multiplier: 1,
                callback: () => this.updateEstimatedPrice()
            },
            {
                sliderId: 'assumedRentSlider',
                inputId: 'assumedRentInput',
                key: 'assumedRent',
                multiplier: 1
            },
            {
                sliderId: 'targetPriceSlider',
                inputId: 'targetPriceInput',
                key: 'targetPrice',
                multiplier: 10000,
                callback: () => this.updatePriceComparison()
            }
        ];
        
        dualInputs.forEach(config => {
            const slider = document.getElementById(config.sliderId);
            const input = document.getElementById(config.inputId);
            
            if (slider && input) {
                // スライダーからの更新
                slider.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value);
                    input.value = value;
                    this.calculator.updateData(config.key, value * config.multiplier);
                    
                    if (config.callback) {
                        config.callback();
                    }
                });
                
                // 数値入力からの更新
                input.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value) || 0;
                    slider.value = value;
                    this.calculator.updateData(config.key, value * config.multiplier);
                    
                    if (config.callback) {
                        config.callback();
                    }
                });
            }
        });
    }
    
    // セレクトボックスリスナー
    attachSelectListeners() {
        const selects = [
            { id: 'propertyAreaSelect', key: 'area' },
            { id: 'stationDistance', key: 'stationDistance' },
            { id: 'loanTerm', key: 'loanTerm', callback: () => this.updateMonthlyPaymentPreview() },
            { id: 'parkingFee', key: 'parkingFee', callback: () => this.updateMonthlyRunningCostPreview() },
            { id: 'repairIncreaseRate', key: 'repairIncreaseRate' },
            { id: 'sellCostRate', key: 'sellCostRate' },
            { id: 'sellYears', key: 'sellYears', callback: () => this.updateSellTime() },
            { id: 'sellMonths', key: 'sellMonths', callback: () => this.updateSellTime() },
            { id: 'feePercentage', key: 'loanFeePercentage' },
            { id: 'fixedFeeAmount', key: 'loanFixedFee' }
        ];
        
        selects.forEach(select => {
            const element = document.getElementById(select.id);
            if (element) {
                element.addEventListener('change', (e) => {
                    const value = isNaN(e.target.value) ? e.target.value : parseFloat(e.target.value);
                    this.calculator.updateData(select.key, value);
                    
                    if (select.callback) {
                        select.callback();
                    }
                });
            }
        });
    }
    
    // チェックボックスリスナー
    attachCheckboxListeners() {
        document.getElementById('enableRepairIncrease')?.addEventListener('change', (e) => {
            const settings = document.getElementById('repairIncreaseSettings');
            settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableRepairIncrease', e.target.checked);
        });
        
        document.getElementById('enableRentComparison')?.addEventListener('change', (e) => {
            const settings = document.getElementById('rentComparisonSettings');
            settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableRentComparison', e.target.checked);
        });
    }
    
    // 入力タブ切り替え
    switchInputTab(tabName) {
        // タブボタンの状態更新 (Segmented Control対応)
        document.querySelectorAll('.segmented-tab, .input-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });
        
        // タブコンテンツの表示切替
        document.querySelectorAll('.input-tab-content').forEach(content => {
            content.classList.add('hidden');
        });
        
        const targetContent = document.getElementById(`${tabName}Tab`);
        if (targetContent) {
            targetContent.classList.remove('hidden');
            targetContent.classList.add('fade-in');
        }
        
        this.currentInputTab = tabName;
    }
    
    // すべての入力を同期
    syncAllInputs() {
        // スライダーと数値入力の初期同期
        const syncPairs = [
            ['propertyPriceSlider', 'propertyPriceInput'],
            ['propertyAreaSlider', 'propertyAreaInput'],
            ['buildingAgeSlider', 'buildingAgeInput'],
            ['downPaymentSlider', 'downPaymentInput'],
            ['interestRateSlider', 'interestRateInput'],
            ['managementFeeSlider', 'managementFeeInput'],
            ['repairReserveSlider', 'repairReserveInput'],
            ['propertyTaxSlider', 'propertyTaxInput'],
            ['priceChangeRateSlider', 'priceChangeRateInput'],
            ['assumedRentSlider', 'assumedRentInput'],
            ['targetPriceSlider', 'targetPriceInput']
        ];
        
        syncPairs.forEach(([sliderId, inputId]) => {
            const slider = document.getElementById(sliderId);
            const input = document.getElementById(inputId);
            if (slider && input) {
                input.value = slider.value;
            }
        });
    }
    
    // 各種表示更新
    updateAllDisplays() {
        this.updateDownPaymentRatio();
        this.updateLoanAmount();
        this.updateMonthlyPaymentPreview();
        this.updateMonthlyRunningCostPreview();
        this.updatePerSqmCost('management');
        this.updatePerSqmCost('repair');
        this.updateEstimatedPrice();
    }
    
    // 頭金比率更新
    updateDownPaymentRatio() {
        const priceInput = document.getElementById('propertyPriceInput') || document.getElementById('propertyPriceSlider');
        const downPaymentInput = document.getElementById('downPaymentInput') || document.getElementById('downPaymentSlider');
        const ratioElement = document.getElementById('downPaymentRatio');
        
        if (!priceInput || !downPaymentInput || !ratioElement) return;
        
        const price = parseFloat(priceInput.value) * 10000;
        const downPayment = parseFloat(downPaymentInput.value) * 10000;
        
        if (price > 0) {
            const ratio = (downPayment / price * 100).toFixed(1);
            ratioElement.textContent = `${ratio}%`;
        }
    }
    
    // ローン金額更新
    updateLoanAmount() {
        const priceInput = document.getElementById('propertyPriceInput') || document.getElementById('propertyPriceSlider');
        const downPaymentInput = document.getElementById('downPaymentInput') || document.getElementById('downPaymentSlider');
        const loanAmountElement = document.getElementById('loanAmount');
        
        if (!priceInput || !downPaymentInput || !loanAmountElement) return;
        
        const price = parseFloat(priceInput.value) * 10000;
        const downPayment = parseFloat(downPaymentInput.value) * 10000;
        const loanAmount = Math.max(0, price - downPayment);
        
        loanAmountElement.textContent = (loanAmount / 10000).toLocaleString();
        this.calculator.updateData('loanAmount', loanAmount);
    }
    
    // 月額返済予想額更新
    updateMonthlyPaymentPreview() {
        const previewElement = document.getElementById('monthlyPaymentPreview');
        if (!previewElement) return;
        
        const monthlyPayment = this.calculator.calculateMonthlyPayment();
        previewElement.textContent = `${(monthlyPayment).toLocaleString()}円`;
    }
    
    // 月額ランニング費用更新
    updateMonthlyRunningCostPreview() {
        const previewElement = document.getElementById('monthlyRunningCostPreview');
        if (!previewElement) return;
        
        const managementFee = parseFloat(document.getElementById('managementFeeInput')?.value || 
                                        document.getElementById('managementFeeSlider')?.value) || 15000;
        const repairReserve = parseFloat(document.getElementById('repairReserveInput')?.value || 
                                        document.getElementById('repairReserveSlider')?.value) || 12000;
        const parkingFee = parseFloat(document.getElementById('parkingFee')?.value) || 0;
        const propertyTax = parseFloat(document.getElementById('propertyTaxInput')?.value || 
                                      document.getElementById('propertyTaxSlider')?.value) || 120000;
        
        const monthlyTotal = managementFee + repairReserve + parkingFee + (propertyTax / 12);
        previewElement.textContent = `${Math.floor(monthlyTotal).toLocaleString()}円`;
    }
    
    // ㎡単価更新
    updatePerSqmCost(type) {
        try {
            const areaInput = document.getElementById('propertyAreaInput') || document.getElementById('propertyAreaSlider');
            const area = areaInput ? parseFloat(areaInput.value) || 70 : 70;
            
            if (type === 'management') {
                const feeInput = document.getElementById('managementFeeInput') || document.getElementById('managementFeeSlider');
                const perSqmElement = document.getElementById('managementFeePerSqm');
                if (feeInput && perSqmElement) {
                    const fee = parseFloat(feeInput.value) || 15000;
                    const perSqm = Math.floor(fee / area);
                    perSqmElement.textContent = `${perSqm}円`;
                }
            }
            
            if (type === 'repair') {
                const feeInput = document.getElementById('repairReserveInput') || document.getElementById('repairReserveSlider');
                const perSqmElement = document.getElementById('repairReservePerSqm');
                if (feeInput && perSqmElement) {
                    const fee = parseFloat(feeInput.value) || 12000;
                    const perSqm = Math.floor(fee / area);
                    perSqmElement.textContent = `${perSqm}円`;
                }
            }
        } catch (error) {
            console.warn('updatePerSqmCost error (non-critical):', error);
        }
    }
    
    // 売却時期更新
    updateSellTime() {
        const yearsElement = document.getElementById('sellYears');
        const monthsElement = document.getElementById('sellMonths');
        
        const years = yearsElement ? parseInt(yearsElement.value) || 0 : 0;
        const months = monthsElement ? parseInt(monthsElement.value) || 0 : 0;
        
        this.calculator.updateData('sellYear', years + months / 12);
        this.updateEstimatedPrice();
    }
    
    // 想定価格更新
    updateEstimatedPrice() {
        try {
            const priceInput = document.getElementById('propertyPriceInput') || document.getElementById('propertyPriceSlider');
            const yearsElement = document.getElementById('sellYears');
            const rateInput = document.getElementById('priceChangeRateInput') || document.getElementById('priceChangeRateSlider');
            const estimatedPriceElement = document.getElementById('estimatedPrice');
            
            // 必須要素がない場合はスキップ
            if (!priceInput || !estimatedPriceElement) return;
            
            const price = parseFloat(priceInput.value || 3500) * 10000;
            const years = yearsElement ? parseInt(yearsElement.value || 10) : 10;
            const rate = rateInput ? parseFloat(rateInput.value || -2) / 100 : -0.02;
            
            const estimatedPrice = price * Math.pow(1 + rate, years);
            estimatedPriceElement.textContent = 
                `${(estimatedPrice / 10000).toFixed(0).toLocaleString()}万円`;
            
            // 希望価格との比較も更新
            const targetPriceCheckbox = document.getElementById('enableTargetPrice');
            if (targetPriceCheckbox && targetPriceCheckbox.checked) {
                this.updatePriceComparison();
            }
        } catch (error) {
            // エラーが発生してもアプリケーションを停止しない
            console.warn('updateEstimatedPrice error (non-critical):', error);
        }
    }
    
    // 希望価格との比較更新
    updatePriceComparison() {
        try {
            const priceInput = document.getElementById('propertyPriceInput') || document.getElementById('propertyPriceSlider');
            const yearsElement = document.getElementById('sellYears');
            const rateInput = document.getElementById('priceChangeRateInput') || document.getElementById('priceChangeRateSlider');
            const targetPriceInput = document.getElementById('targetPriceInput');
            
            if (!priceInput || !targetPriceInput) return;
            
            const price = parseFloat(priceInput.value || 3500) * 10000;
            const years = yearsElement ? parseInt(yearsElement.value || 10) : 10;
            const rate = rateInput ? parseFloat(rateInput.value || -2) / 100 : -0.02;
            const targetPrice = parseFloat(targetPriceInput.value || 3000) * 10000;
        
        const estimatedPrice = price * Math.pow(1 + rate, years);
        const difference = targetPrice - estimatedPrice;
        const differenceRate = (difference / estimatedPrice * 100).toFixed(1);
        
        const diffElement = document.getElementById('priceDifference');
        const rateElement = document.getElementById('priceDifferenceRate');
        
        if (diffElement) {
            if (difference >= 0) {
                diffElement.textContent = `+${(difference / 10000).toFixed(0)}万円`;
                diffElement.className = 'font-bold text-green-600';
            } else {
                diffElement.textContent = `${(difference / 10000).toFixed(0)}万円`;
                diffElement.className = 'font-bold text-red-600';
            }
        }
        
        if (rateElement) {
            if (difference >= 0) {
                rateElement.textContent = `+${differenceRate}%`;
                rateElement.className = 'comparison-badge positive';
            } else {
                rateElement.textContent = `${differenceRate}%`;
                rateElement.className = 'comparison-badge negative';
            }
        }
        } catch (error) {
            console.warn('updatePriceComparison error (non-critical):', error);
        }
    }
    
    // 計算実行
    calculate() {
        try {
            // 計算実行
            const results = this.calculator.calculate();
            
            // 結果セクション表示
            const resultsSection = document.getElementById('resultsSection');
            if (resultsSection) {
                resultsSection.classList.remove('hidden');
                resultsSection.classList.add('slide-up');
                
                // 結果表示処理
                this.displayResults(results);
                
                // スクロール
                resultsSection.scrollIntoView({ behavior: 'smooth' });
            }
            
            console.log('Calculation completed successfully', results);
        } catch (error) {
            console.error('Calculation error:', error);
            console.error('Error stack:', error.stack);
            console.error('Calculator data:', this.calculator.data);
            alert('計算中にエラーが発生しました。入力値を確認してください。\n\nエラー詳細: ' + error.message);
        }
    }
    
    // 結果表示
    displayResults(results) {
        // KPI更新
        this.updateKPIs(results);
        
        // 各種グラフ描画
        if (this.chartManager) {
            this.chartManager.createAnnualPaymentChart('annualPaymentChart', results);
            this.chartManager.createAssetValueChart('assetValueChart', results);
            this.chartManager.createInitialCostPieChart('initialCostPieChart', results.initialCosts);
            this.chartManager.createRunningCostChart('runningCostChart', results.runningCosts);
            this.chartManager.createLoanBalanceChart('loanBalanceChart', results.loanSchedule);
            this.chartManager.createLoanPaymentBreakdownChart('loanPaymentBreakdownChart', results.loanSchedule);
            
            if (results.sellSimulation) {
                this.chartManager.createRentVsBuyChart('rentVsBuyChart', results.sellSimulation, this.calculator.data.assumedRent);
            }
        }
        
        // テーブル更新
        this.updateTables(results);
    }
    
    // KPI更新
    updateKPIs(results) {
        // 物件価格
        const priceEl = document.getElementById('kpiPropertyPrice');
        if (priceEl) {
            priceEl.textContent = `${(this.calculator.data.propertyPrice / 10000).toLocaleString()}万円`;
        }
        
        // 初期費用
        const initialCostEl = document.getElementById('kpiInitialCost');
        if (initialCostEl && results.initialCosts) {
            initialCostEl.textContent = `${(results.initialCosts.total / 10000).toLocaleString()}万円`;
        }
        
        // 月額支払
        const monthlyTotalEl = document.getElementById('kpiMonthlyTotal');
        if (monthlyTotalEl && results.runningCosts && results.runningCosts.length > 0) {
            const monthlyTotal = results.monthlyPayment + results.runningCosts[0].total / 12;
            monthlyTotalEl.textContent = `${(monthlyTotal / 10000).toFixed(1)}万円`;
        }
    }
    
    // テーブル更新
    updateTables(results) {
        // 初期費用テーブル
        this.updateInitialCostTable(results.initialCosts);
        
        // ランニング費用テーブル
        this.updateRunningCostTable(results.runningCosts);
        
        // ローン詳細
        this.updateLoanTables(results.loanSchedule);
    }
    
    // 初期費用テーブル更新
    updateInitialCostTable(costs) {
        const tbody = document.getElementById('initialCostTable');
        if (!tbody || !costs) return;
        
        tbody.innerHTML = '';
        const items = [
            { key: 'downPayment', label: '頭金' },
            { key: 'brokerageFee', label: '仲介手数料' },
            { key: 'registrationFee', label: '登記費用' },
            { key: 'stampDuty', label: '印紙税' },
            { key: 'loanAdminFee', label: 'ローン事務手数料' },
            { key: 'loanGuaranteeFee', label: 'ローン保証料' },
            { key: 'fireInsurance', label: '火災保険料' },
            { key: 'acquisitionTax', label: '不動産取得税' },
            { key: 'movingCost', label: '引越し費用' },
            { key: 'otherInitialCosts', label: 'その他' }
        ];
        
        items.forEach(item => {
            if (costs[item.key] && costs[item.key] > 0) {
                const row = tbody.insertRow();
                row.innerHTML = `
                    <td class="text-left p-2">${item.label}</td>
                    <td class="text-right p-2 font-semibold">${(costs[item.key] / 10000).toFixed(1)}万円</td>
                `;
            }
        });
        
        // 合計行
        if (costs.total) {
            const totalRow = tbody.insertRow();
            totalRow.className = 'font-bold bg-gray-100';
            totalRow.innerHTML = `
                <td class="text-left p-2">合計</td>
                <td class="text-right p-2 text-lg">${(costs.total / 10000).toFixed(1)}万円</td>
            `;
        }
    }
    
    // ランニング費用テーブル更新
    updateRunningCostTable(costs) {
        const tbody = document.getElementById('monthlyRunningCostTable');
        if (!tbody || !costs || costs.length === 0) return;
        
        const firstYear = costs[0];
        tbody.innerHTML = `
            <tr class="border-b">
                <td class="p-2">管理費</td>
                <td class="text-right p-2 font-semibold">${(firstYear.managementFee / 12).toLocaleString()}円</td>
            </tr>
            <tr class="border-b">
                <td class="p-2">修繕積立金</td>
                <td class="text-right p-2 font-semibold">${(firstYear.repairReserve / 12).toLocaleString()}円</td>
            </tr>
            <tr class="border-b">
                <td class="p-2">固定資産税（月割）</td>
                <td class="text-right p-2 font-semibold">${Math.floor(firstYear.propertyTax / 12).toLocaleString()}円</td>
            </tr>
            <tr class="font-bold bg-blue-50">
                <td class="p-2">月額合計</td>
                <td class="text-right p-2 text-lg">${Math.floor(firstYear.total / 12).toLocaleString()}円</td>
            </tr>
        `;
    }
    
    // ローン詳細更新
    updateLoanTables(schedule) {
        if (!schedule || schedule.length === 0) return;
        
        const totalPayment = schedule.reduce((sum, s) => sum + s.payment, 0);
        const totalInterest = schedule.reduce((sum, s) => sum + s.interest, 0);
        
        const amountEl = document.getElementById('loanSummaryAmount');
        if (amountEl) amountEl.textContent = `${(this.calculator.data.loanAmount / 10000).toLocaleString()}万円`;
        
        const monthlyEl = document.getElementById('loanSummaryMonthly');
        if (monthlyEl && schedule[0]) monthlyEl.textContent = `${(schedule[0].payment / 12 / 10000).toFixed(1)}万円`;
        
        const totalEl = document.getElementById('loanSummaryTotal');
        if (totalEl) totalEl.textContent = `${(totalPayment / 10000).toLocaleString()}万円`;
        
        const interestEl = document.getElementById('loanSummaryInterest');
        if (interestEl) interestEl.textContent = `${(totalInterest / 10000).toLocaleString()}万円`;
    }
    
    // Excel出力
    exportToExcel() {
        if (typeof window.ExcelExporter !== 'undefined') {
            const exporter = new window.ExcelExporter(this.calculator, this.calculator.calculate());
            exporter.export();
        } else {
            alert('Excel出力機能を読み込み中です。もう一度お試しください。');
        }
    }
    
    // 完済時年齢チェック
    checkCompletionAge() {
        const ageInput = document.getElementById('borrowerAge');
        const loanTermSelect = document.getElementById('loanTerm');
        const completionAgeElement = document.getElementById('completionAge');
        const ageWarning = document.getElementById('ageWarning');
        
        if (!ageInput || !loanTermSelect || !completionAgeElement) return;
        
        const currentAge = parseInt(ageInput.value) || 35;
        const loanTerm = parseInt(loanTermSelect.value) || 35;
        const completionAge = currentAge + loanTerm;
        
        // 完済時年齢を表示
        completionAgeElement.textContent = `${completionAge}歳`;
        
        // 80歳以上の場合は警告を表示
        if (ageWarning) {
            if (completionAge >= 80) {
                ageWarning.classList.remove('hidden');
                completionAgeElement.classList.add('text-red-600');
                completionAgeElement.classList.remove('text-gray-700');
            } else {
                ageWarning.classList.add('hidden');
                completionAgeElement.classList.remove('text-red-600');
                completionAgeElement.classList.add('text-gray-700');
            }
        }
        
        // データを更新
        this.calculator.updateData('borrowerAge', currentAge);
    }
    
    // リセット
    reset() {
        location.reload();
    }
    }
}

// 自動初期化は無効化（app.jsから初期化）
// document.addEventListener('DOMContentLoaded', () => {
//     window.uiController = new UIControllerV3();
// });
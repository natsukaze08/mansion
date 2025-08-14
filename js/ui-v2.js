// UI Control Module Version 2

// クラスの重複宣言を防ぐ
if (typeof UIControllerV2 === 'undefined') {
    window.UIControllerV2 = class UIControllerV2 {
    constructor() {
        try {
            this.calculator = new PropertyCalculator();
            this.chartManager = new ChartManager();
            this.currentInputTab = 'property';
            this.init();
        } catch (error) {
            console.error('UIControllerV2 constructor error:', error);
            console.error('Stack:', error.stack);
        }
    }
    
    init() {
        try {
            this.attachEventListeners();
            // 初期表示の更新は、DOMが完全にロードされてから実行
            setTimeout(() => {
                this.updateAllDisplays();
            }, 100);
        } catch (error) {
            console.error('UI initialization error:', error);
        }
    }
    
    // イベントリスナー設定
    attachEventListeners() {
        // 入力タブ切り替え
        document.querySelectorAll('.input-tab').forEach(tab => {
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
                if (type === 'variable') {
                    hint.textContent = '※変動金利の相場: 0.3-0.7%';
                    slider.value = '0.5';
                    this.calculator.updateData('interestRate', 0.5);
                } else {
                    hint.textContent = '※固定金利の相場: 1.0-1.8%';
                    slider.value = '1.3';
                    this.calculator.updateData('interestRate', 1.3);
                }
                
                const rateDisplay = document.getElementById('interestRateDisplay');
                if (rateDisplay) {
                    rateDisplay.textContent = slider.value + '%';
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
                const slider = document.getElementById('priceChangeRateSlider');
                if (slider) {
                    slider.value = rate;
                }
                this.calculator.updateData('priceChangeRate', rate);
                this.updatePriceChangeRateDisplay(rate);
            });
        });
        
        // スライダーのリスナー設定
        this.attachSliderListeners();
        
        // セレクトボックスのリスナー
        this.attachSelectListeners();
        
        // チェックボックスの連動
        this.attachCheckboxListeners();
        
        // 年齢入力のリスナー
        this.attachAgeListener();
        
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
        
        // 結果タブ切り替え
        document.querySelectorAll('.result-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                this.switchResultTab(tabName);
            });
        });
        
        // タイムラインスライダー
        const timelineSlider = document.getElementById('timelineSlider');
        if (timelineSlider) {
            timelineSlider.addEventListener('input', (e) => {
                this.updateBalanceSheet(parseInt(e.target.value));
            });
        }
    }
    
    // スライダーリスナー設定
    attachSliderListeners() {
        const sliders = [
            {
                id: 'propertyPriceSlider',
                displayId: 'propertyPriceDisplay',
                key: 'propertyPrice',
                format: (val) => `${(val).toLocaleString()}万円`,
                multiplier: 10000
            },
            {
                id: 'propertyAreaSlider',
                displayId: 'propertyAreaDisplay',
                key: 'propertyArea',
                format: (val) => `${val}㎡`,
                multiplier: 1
            },
            {
                id: 'buildingAgeSlider',
                displayId: 'buildingAgeDisplay',
                key: 'buildingAge',
                format: (val) => `${val}年`,
                multiplier: 1
            },
            {
                id: 'downPaymentSlider',
                displayId: 'downPaymentDisplay',
                key: 'downPayment',
                format: (val) => `${(val).toLocaleString()}万円`,
                multiplier: 10000,
                callback: () => {
                    this.updateDownPaymentRatio();
                    this.updateLoanAmount();
                    this.updateMonthlyPaymentPreview();
                }
            },
            {
                id: 'interestRateSlider',
                displayId: 'interestRateDisplay',
                key: 'interestRate',
                format: (val) => `${val}%`,
                multiplier: 1,
                callback: () => this.updateMonthlyPaymentPreview()
            },
            {
                id: 'managementFeeSlider',
                displayId: 'managementFeeDisplay',
                key: 'managementFee',
                format: (val) => `${(val).toLocaleString()}円`,
                multiplier: 1,
                callback: () => {
                    this.updatePerSqmCost('management');
                    this.updateMonthlyRunningCostPreview();
                }
            },
            {
                id: 'repairReserveSlider',
                displayId: 'repairReserveDisplay',
                key: 'repairReserve',
                format: (val) => `${(val).toLocaleString()}円`,
                multiplier: 1,
                callback: () => {
                    this.updatePerSqmCost('repair');
                    this.updateMonthlyRunningCostPreview();
                }
            },
            {
                id: 'propertyTaxSlider',
                displayId: 'propertyTaxDisplay',
                key: 'propertyTax',
                format: (val) => `${(val / 10000).toFixed(0)}万円`,
                multiplier: 1,
                callback: () => this.updateMonthlyRunningCostPreview()
            },
            {
                id: 'priceChangeRateSlider',
                displayId: null,
                key: 'priceChangeRate',
                format: null,
                multiplier: 1,
                callback: (val) => this.updatePriceChangeRateDisplay(val)
            },
            {
                id: 'assumedRentSlider',
                displayId: 'assumedRentDisplay',
                key: 'assumedRent',
                format: (val) => `${(val / 10000).toFixed(0)}万円`,
                multiplier: 1
            }
        ];
        
        sliders.forEach(slider => {
            const element = document.getElementById(slider.id);
            if (element) {
                element.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value);
                    this.calculator.updateData(slider.key, value * slider.multiplier);
                    
                    if (slider.displayId) {
                        const display = document.getElementById(slider.displayId);
                        if (display && slider.format) {
                            display.textContent = slider.format(value);
                        }
                    }
                    
                    if (slider.callback) {
                        slider.callback(value);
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
            { id: 'loanTerm', key: 'loanTerm', callback: () => {
                this.updateMonthlyPaymentPreview();
                this.checkCompletionAge();
            }},
            { id: 'parkingFee', key: 'parkingFee', callback: () => this.updateMonthlyRunningCostPreview() },
            { id: 'repairIncreaseRate', key: 'repairIncreaseRate' },
            { id: 'sellCostRate', key: 'sellCostRate' },
            { id: 'sellYears', key: 'sellYears', callback: () => this.updateSellTime() },
            { id: 'sellMonths', key: 'sellMonths', callback: () => this.updateSellTime() }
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
            if (settings) settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableRepairIncrease', e.target.checked);
        });
        
        document.getElementById('enableRentComparison')?.addEventListener('change', (e) => {
            const settings = document.getElementById('rentComparisonSettings');
            if (settings) settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableRentComparison', e.target.checked);
        });
    }
    
    // 年齢入力リスナー
    attachAgeListener() {
        const ageInput = document.getElementById('borrowerAge');
        if (ageInput) {
            ageInput.addEventListener('input', () => {
                this.checkCompletionAge();
            });
            // 初期値でチェック
            this.checkCompletionAge();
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
    
    // 入力タブ切り替え
    switchInputTab(tabName) {
        // タブボタンの状態更新
        document.querySelectorAll('.input-tab').forEach(tab => {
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
    
    // 各種表示更新
    updateAllDisplays() {
        try {
            this.updateDownPaymentRatio();
            this.updateLoanAmount();
            this.updateMonthlyPaymentPreview();
            this.updateMonthlyRunningCostPreview();
            this.updatePerSqmCost('management');
            this.updatePerSqmCost('repair');
        } catch (error) {
            console.error('updateAllDisplays error:', error);
            console.error('Stack:', error.stack);
        }
    }
    
    // 頭金比率更新
    updateDownPaymentRatio() {
        const priceSlider = document.getElementById('propertyPriceSlider');
        const downPaymentSlider = document.getElementById('downPaymentSlider');
        const ratioElement = document.getElementById('downPaymentRatio');
        
        if (!priceSlider || !downPaymentSlider || !ratioElement) return;
        
        const price = parseFloat(priceSlider.value) * 10000;
        const downPayment = parseFloat(downPaymentSlider.value) * 10000;
        
        if (price > 0) {
            const ratio = (downPayment / price * 100).toFixed(1);
            ratioElement.textContent = `${ratio}%`;
        }
    }
    
    // ローン金額更新
    updateLoanAmount() {
        const priceSlider = document.getElementById('propertyPriceSlider');
        const downPaymentSlider = document.getElementById('downPaymentSlider');
        const loanAmountElement = document.getElementById('loanAmount');
        
        if (!priceSlider || !downPaymentSlider || !loanAmountElement) return;
        
        const price = parseFloat(priceSlider.value) * 10000;
        const downPayment = parseFloat(downPaymentSlider.value) * 10000;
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
        
        const managementFee = parseFloat(document.getElementById('managementFeeSlider')?.value) || 15000;
        const repairReserve = parseFloat(document.getElementById('repairReserveSlider')?.value) || 12000;
        const parkingFee = parseFloat(document.getElementById('parkingFee')?.value) || 0;
        const propertyTax = parseFloat(document.getElementById('propertyTaxSlider')?.value) || 120000;
        
        const monthlyTotal = managementFee + repairReserve + parkingFee + (propertyTax / 12);
        previewElement.textContent = `${Math.floor(monthlyTotal).toLocaleString()}円`;
    }
    
    // ㎡単価更新
    updatePerSqmCost(type) {
        const areaSlider = document.getElementById('propertyAreaSlider');
        if (!areaSlider) return;
        
        const area = parseFloat(areaSlider.value) || 70;
        
        if (type === 'management') {
            const feeSlider = document.getElementById('managementFeeSlider');
            const perSqmElement = document.getElementById('managementFeePerSqm');
            if (feeSlider && perSqmElement) {
                const fee = parseFloat(feeSlider.value) || 15000;
                const perSqm = Math.floor(fee / area);
                perSqmElement.textContent = `${perSqm}円`;
            }
        }
        
        if (type === 'repair') {
            const feeSlider = document.getElementById('repairReserveSlider');
            const perSqmElement = document.getElementById('repairReservePerSqm');
            if (feeSlider && perSqmElement) {
                const fee = parseFloat(feeSlider.value) || 12000;
                const perSqm = Math.floor(fee / area);
                perSqmElement.textContent = `${perSqm}円`;
            }
        }
    }
    
    // 価格変動率表示更新
    updatePriceChangeRateDisplay(rate) {
        const display = document.getElementById('priceChangeRateDisplay');
        if (display) {
            if (rate > 0) {
                display.innerHTML = `<span class="text-green-600">+${rate}%</span>`;
            } else if (rate < 0) {
                display.innerHTML = `<span class="text-red-600">${rate}%</span>`;
            } else {
                display.innerHTML = `<span>±0%</span>`;
            }
        }
    }
    
    // 売却時期更新
    updateSellTime() {
        const yearsElement = document.getElementById('sellYears');
        const monthsElement = document.getElementById('sellMonths');
        
        const years = yearsElement ? parseInt(yearsElement.value) || 0 : 0;
        const months = monthsElement ? parseInt(monthsElement.value) || 0 : 0;
        const totalMonths = years * 12 + months;
        
        this.calculator.updateData('sellYear', years + months / 12);
        
        // タイムラインスライダーも更新
        const timelineSlider = document.getElementById('timelineSlider');
        if (timelineSlider) {
            timelineSlider.value = totalMonths;
        }
    }
    
    // バランスシート更新
    updateBalanceSheet(months) {
        const years = Math.floor(months / 12);
        const remainingMonths = months % 12;
        
        // 表示更新
        const timelineDisplay = document.getElementById('timelineDisplay');
        if (timelineDisplay) {
            timelineDisplay.textContent = `${years}年${remainingMonths}ヶ月後`;
        }
        
        // 一時的に売却年を変更して計算
        const originalSellYear = this.calculator.data.sellYear;
        this.calculator.data.sellYear = months / 12;
        const results = this.calculator.calculate();
        this.calculator.data.sellYear = originalSellYear;
        
        // バランスシートの各項目を更新
        if (results.sellSimulation && results.sellSimulation.length > years) {
            const data = results.sellSimulation[Math.min(years, results.sellSimulation.length - 1)];
            
            // 資産
            const propertyValueEl = document.getElementById('bsPropertyValue');
            if (propertyValueEl) propertyValueEl.textContent = `${(data.sellPrice / 10000).toLocaleString()}万円`;
            
            const cashEl = document.getElementById('bsCash');
            if (cashEl) cashEl.textContent = '0円';
            
            const totalAssetsEl = document.getElementById('bsTotalAssets');
            if (totalAssetsEl) totalAssetsEl.textContent = `${(data.sellPrice / 10000).toLocaleString()}万円`;
            
            // 負債
            const loanBalanceEl = document.getElementById('bsLoanBalance');
            if (loanBalanceEl) loanBalanceEl.textContent = `${(data.loanBalance / 10000).toLocaleString()}万円`;
            
            const sellCostEl = document.getElementById('bsSellCost');
            if (sellCostEl) sellCostEl.textContent = `${(data.sellCosts / 10000).toFixed(0)}万円`;
            
            const totalLiabilitiesEl = document.getElementById('bsTotalLiabilities');
            if (totalLiabilitiesEl) totalLiabilitiesEl.textContent = `${((data.loanBalance + data.sellCosts) / 10000).toFixed(0)}万円`;
            
            // 純資産
            const investedCapital = this.calculator.data.downPayment / 10000;
            const netWorth = data.netProceeds / 10000;
            const valuationPL = netWorth - investedCapital;
            
            const investedCapitalEl = document.getElementById('bsInvestedCapital');
            if (investedCapitalEl) investedCapitalEl.textContent = `${investedCapital.toLocaleString()}万円`;
            
            const valuationPLEl = document.getElementById('bsValuationPL');
            if (valuationPLEl) {
                valuationPLEl.textContent = `${valuationPL >= 0 ? '+' : ''}${valuationPL.toFixed(0)}万円`;
                valuationPLEl.className = valuationPL >= 0 ? 'font-bold text-green-600' : 'font-bold text-red-600';
            }
            
            const netWorthEl = document.getElementById('bsNetWorth');
            if (netWorthEl) netWorthEl.textContent = `${netWorth.toFixed(0)}万円`;
        }
    }
    
    // 計算実行
    calculate() {
        // 計算実行
        const results = this.calculator.calculate();
        
        // バランスシートセクション表示
        document.getElementById('bsSimulationSection').classList.remove('hidden');
        document.getElementById('bsSimulationSection').classList.add('slide-up');
        
        // 初期バランスシート表示
        const sellYearsEl = document.getElementById('sellYears');
        const sellMonthsEl = document.getElementById('sellMonths');
        const sellYears = sellYearsEl ? parseInt(sellYearsEl.value) || 10 : 10;
        const sellMonths = sellMonthsEl ? parseInt(sellMonthsEl.value) || 0 : 0;
        this.updateBalanceSheet(sellYears * 12 + sellMonths);
        
        // グラフ描画
        this.drawBalanceSheetCharts(results);
        
        // 結果表示
        this.displayResults(results);
        
        // 結果セクション表示
        document.getElementById('resultsSection').classList.remove('hidden');
        document.getElementById('resultsSection').classList.add('slide-up');
        
        // スクロール
        document.getElementById('bsSimulationSection').scrollIntoView({ behavior: 'smooth' });
    }
    
    // バランスシートグラフ描画
    drawBalanceSheetCharts(results) {
        if (!results.sellSimulation) return;
        
        // 資産・負債・純資産の推移
        const years = results.sellSimulation.slice(0, 30).map(d => `${d.year}年`);
        const assets = results.sellSimulation.slice(0, 30).map(d => d.sellPrice);
        const liabilities = results.sellSimulation.slice(0, 30).map(d => d.loanBalance);
        const netWorth = results.sellSimulation.slice(0, 30).map(d => d.sellPrice - d.loanBalance - d.sellCosts);
        
        this.chartManager.destroyChart('bsChart');
        const ctx1 = document.getElementById('bsChart').getContext('2d');
        this.chartManager.charts['bsChart'] = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '資産（物件価値）',
                    data: assets,
                    borderColor: '#10B981',
                    backgroundColor: '#10B98120',
                    tension: 0.1
                }, {
                    label: '負債（ローン残高）',
                    data: liabilities,
                    borderColor: '#EF4444',
                    backgroundColor: '#EF444420',
                    tension: 0.1
                }, {
                    label: '純資産',
                    data: netWorth,
                    borderColor: '#3B82F6',
                    backgroundColor: '#3B82F620',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${context.dataset.label}: ${(context.parsed.y / 10000).toFixed(0)}万円`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (value) => `${(value / 10000).toFixed(0)}万円`
                        }
                    }
                }
            }
        });
        
        // キャッシュフロー累計
        const cashflows = results.sellSimulation.slice(0, 30).map(d => -d.totalPayments);
        
        this.chartManager.destroyChart('cashflowChart');
        const ctx2 = document.getElementById('cashflowChart').getContext('2d');
        this.chartManager.charts['cashflowChart'] = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: years,
                datasets: [{
                    label: '累積キャッシュアウト',
                    data: cashflows,
                    backgroundColor: (context) => {
                        const value = context.parsed.y;
                        return value < 0 ? '#EF4444' : '#10B981';
                    }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const value = Math.abs(context.parsed.y / 10000).toFixed(0);
                                return `支出累計: ${value}万円`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (value) => `${(Math.abs(value) / 10000).toFixed(0)}万円`
                        }
                    }
                }
            }
        });
    }
    
    // 結果表示
    displayResults(results) {
        // KPI更新
        this.updateKPIs(results);
        
        // 各種グラフ描画
        this.chartManager.createAnnualPaymentChart('annualPaymentChart', results);
        this.chartManager.createAssetValueChart('assetValueChart', results);
        this.chartManager.createInitialCostPieChart('initialCostPieChart', results.initialCosts);
        this.chartManager.createRunningCostChart('runningCostChart', results.runningCosts);
        this.chartManager.createLoanBalanceChart('loanBalanceChart', results.loanSchedule);
        this.chartManager.createLoanPaymentBreakdownChart('loanPaymentBreakdownChart', results.loanSchedule);
        
        if (results.sellSimulation) {
            this.chartManager.createRentVsBuyChart('rentVsBuyChart', results.sellSimulation, this.calculator.data.assumedRent);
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
        if (initialCostEl) {
            initialCostEl.textContent = `${(results.initialCosts.total / 10000).toLocaleString()}万円`;
        }
        
        // 月額支払
        const monthlyTotalEl = document.getElementById('kpiMonthlyTotal');
        if (monthlyTotalEl) {
            const monthlyTotal = results.monthlyPayment + results.runningCosts[0].total / 12;
            monthlyTotalEl.textContent = `${(monthlyTotal / 10000).toFixed(1)}万円`;
        }
        
        // 売却時純資産
        const sellYearsEl = document.getElementById('sellYears');
        const netWorthEl = document.getElementById('kpiNetWorth');
        
        if (sellYearsEl && netWorthEl) {
            const sellYears = parseInt(sellYearsEl.value) || 10;
            if (results.sellSimulation && results.sellSimulation.length > sellYears) {
                const netWorth = results.sellSimulation[sellYears - 1].netProceeds;
                netWorthEl.innerHTML = 
                    `<span class="${netWorth >= 0 ? 'text-green-600' : 'text-red-600'}">${(netWorth / 10000).toLocaleString()}万円</span>`;
            }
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
        
        // 投資分析
        this.updateInvestmentTables(results);
    }
    
    // 初期費用テーブル更新
    updateInitialCostTable(costs) {
        const tbody = document.getElementById('initialCostTable');
        if (!tbody) return;
        
        const items = [
            { key: 'downPayment', label: '頭金', note: '物件価格の一部' },
            { key: 'brokerageFee', label: '仲介手数料', note: '中古物件のみ' },
            { key: 'registrationFee', label: '登記費用', note: '司法書士報酬含む' },
            { key: 'stampDuty', label: '印紙税', note: '売買契約書用' },
            { key: 'loanAdminFee', label: 'ローン事務手数料', note: '金融機関手数料' },
            { key: 'loanGuaranteeFee', label: 'ローン保証料', note: '保証会社向け' },
            { key: 'fireInsurance', label: '火災保険料', note: '必須加入' },
            { key: 'acquisitionTax', label: '不動産取得税', note: '取得後納付' },
            { key: 'movingCost', label: '引越し費用', note: '概算' },
            { key: 'otherInitialCosts', label: 'その他', note: '家具家電等' }
        ];
        
        tbody.innerHTML = '';
        items.forEach(item => {
            if (costs[item.key] && costs[item.key] > 0) {
                const row = tbody.insertRow();
                row.innerHTML = `
                    <td class="text-left">${item.label}</td>
                    <td class="text-right font-semibold">${(costs[item.key] / 10000).toFixed(1)}万円</td>
                    <td class="text-right text-sm text-gray-600">${item.note}</td>
                `;
            }
        });
        
        // 合計行
        const totalRow = tbody.insertRow();
        totalRow.className = 'font-bold bg-gray-100';
        totalRow.innerHTML = `
            <td class="text-left">合計</td>
            <td class="text-right text-lg">${(costs.total / 10000).toFixed(0)}万円</td>
            <td></td>
        `;
    }
    
    // ランニング費用テーブル更新
    updateRunningCostTable(costs) {
        const monthlyTbody = document.getElementById('monthlyRunningCostTable');
        if (monthlyTbody && costs.length > 0) {
            const firstYear = costs[0];
            monthlyTbody.innerHTML = `
                <tr class="border-b">
                    <td>管理費</td>
                    <td class="text-right font-semibold">${(firstYear.managementFee / 12).toLocaleString()}円</td>
                </tr>
                <tr class="border-b">
                    <td>修繕積立金</td>
                    <td class="text-right font-semibold">${(firstYear.repairReserve / 12).toLocaleString()}円</td>
                </tr>
                <tr class="border-b">
                    <td>固定資産税（月割）</td>
                    <td class="text-right font-semibold">${Math.floor(firstYear.propertyTax / 12).toLocaleString()}円</td>
                </tr>
                <tr class="border-b">
                    <td>駐車場・その他</td>
                    <td class="text-right font-semibold">${((firstYear.parkingFee + firstYear.otherFees) / 12).toLocaleString()}円</td>
                </tr>
                <tr class="font-bold bg-blue-50">
                    <td>月額合計</td>
                    <td class="text-right text-lg">${Math.floor(firstYear.total / 12).toLocaleString()}円</td>
                </tr>
            `;
        }
    }
    
    // ローン詳細更新
    updateLoanTables(schedule) {
        if (schedule && schedule.length > 0) {
            const totalPayment = schedule.reduce((sum, s) => sum + s.payment, 0);
            const totalInterest = schedule.reduce((sum, s) => sum + s.interest, 0);
            
            const amountEl = document.getElementById('loanSummaryAmount');
            if (amountEl) amountEl.textContent = `${(this.calculator.data.loanAmount / 10000).toLocaleString()}万円`;
            
            const monthlyEl = document.getElementById('loanSummaryMonthly');
            if (monthlyEl) monthlyEl.textContent = `${(schedule[0].payment / 12 / 10000).toFixed(1)}万円`;
            
            const totalEl = document.getElementById('loanSummaryTotal');
            if (totalEl) totalEl.textContent = `${(totalPayment / 10000).toLocaleString()}万円`;
            
            const interestEl = document.getElementById('loanSummaryInterest');
            if (interestEl) interestEl.textContent = `${(totalInterest / 10000).toLocaleString()}万円`;
        }
    }
    
    // 投資分析テーブル更新
    updateInvestmentTables(results) {
        // 投資指標
        const metrics = results.investmentMetrics;
        if (!metrics) return;
        
        const yieldEl = document.getElementById('investmentYield');
        if (yieldEl) yieldEl.textContent = `${metrics.grossYield}%`;
        
        const roiEl = document.getElementById('investmentROI');
        if (roiEl) roiEl.textContent = `${metrics.roi10Year}%`;
        
        const rentDiffEl = document.getElementById('investmentRentDiff');
        if (rentDiffEl) {
            rentDiffEl.textContent = `${metrics.vsRent10Year >= 0 ? '+' : ''}${(metrics.vsRent10Year / 10000).toFixed(0)}万円`;
        }
        
        // シナリオ分析
        const tbody = document.getElementById('scenarioAnalysisTable');
        if (tbody) {
            const scenarios = [
                { name: '楽観', rate: 1, color: 'green' },
                { name: '標準', rate: -2, color: 'yellow' },
                { name: '悲観', rate: -4, color: 'red' }
            ];
            
            tbody.innerHTML = '';
            scenarios.forEach(scenario => {
                const originalRate = this.calculator.data.priceChangeRate;
                this.calculator.data.priceChangeRate = scenario.rate;
                const tempResults = this.calculator.calculate();
                this.calculator.data.priceChangeRate = originalRate;
                
                const sellYears = parseInt(document.getElementById('sellYears').value) || 10;
                if (tempResults.sellSimulation && tempResults.sellSimulation.length >= sellYears) {
                    const result = tempResults.sellSimulation[sellYears - 1];
                    const row = tbody.insertRow();
                    row.innerHTML = `
                        <td class="text-left">${scenario.name}</td>
                        <td class="text-right ${result.netProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'}">
                            ${result.netProfitLoss >= 0 ? '+' : ''}${(result.netProfitLoss / 10000).toFixed(0)}万円
                        </td>
                        <td class="text-center">${result.netProfitLoss >= 0 ? '◎' : result.netProfitLoss >= -5000000 ? '○' : '△'}</td>
                    `;
                }
            });
        }
    }
    
    // 結果タブ切り替え
    switchResultTab(tabName) {
        document.querySelectorAll('.result-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });
        
        document.querySelectorAll('.result-tab-content').forEach(content => {
            content.classList.add('hidden');
        });
        
        const targetContent = document.getElementById(`${tabName}Tab`);
        if (targetContent) {
            targetContent.classList.remove('hidden');
        }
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
    
    // リセット
    reset() {
        location.reload();
    }
    }
}

// 自動初期化は無効化（app.jsから初期化）
// document.addEventListener('DOMContentLoaded', () => {
//     if (!window.uiController && typeof UIControllerV2 !== 'undefined') {
//         try {
//             window.uiController = new UIControllerV2();
//             console.log('UIControllerV2 initialized');
//         } catch (error) {
//             console.error('UIControllerV2 initialization error:', error);
//         }
//     }
// });
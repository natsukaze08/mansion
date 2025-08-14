// UIコントロールモジュール

class UIController {
    constructor() {
        this.calculator = new PropertyCalculator();
        this.chartManager = new ChartManager();
        this.currentStep = 1;
        this.init();
    }
    
    init() {
        this.attachEventListeners();
        this.updateSummary();
        this.updateProgressBar();
    }
    
    // イベントリスナー設定
    attachEventListeners() {
        // ステップナビゲーション
        document.querySelectorAll('.step-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const step = parseInt(btn.dataset.step);
                this.goToStep(step);
            });
        });
        
        // Next/Prevボタン
        document.getElementById('nextStep1')?.addEventListener('click', () => this.goToStep(2));
        document.getElementById('nextStep2')?.addEventListener('click', () => this.goToStep(3));
        document.getElementById('nextStep3')?.addEventListener('click', () => this.goToStep(4));
        document.getElementById('prevStep2')?.addEventListener('click', () => this.goToStep(1));
        document.getElementById('prevStep3')?.addEventListener('click', () => this.goToStep(2));
        document.getElementById('prevStep4')?.addEventListener('click', () => this.goToStep(3));
        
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
                
                this.updateSummary();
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
                
                this.updateSummary();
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
                if (type === 'variable') {
                    hint.textContent = '※変動金利の相場: 0.3-0.7%';
                    document.getElementById('interestRate').value = '0.5';
                    this.calculator.updateData('interestRate', 0.5);
                } else {
                    hint.textContent = '※固定金利の相場: 1.0-1.8%';
                    document.getElementById('interestRate').value = '1.3';
                    this.calculator.updateData('interestRate', 1.3);
                }
                
                this.updateSummary();
            });
        });
        
        // 価格変動率ボタン
        document.querySelectorAll('.price-change-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.price-change-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const rate = parseFloat(btn.dataset.rate);
                document.getElementById('priceChangeRate').value = rate;
                this.calculator.updateData('priceChangeRate', rate);
            });
        });
        
        // 入力フィールドのリアルタイム更新
        this.attachInputListeners();
        
        // 計算実行ボタン
        document.getElementById('calculateBtn')?.addEventListener('click', () => {
            this.calculate();
        });
        
        // クイック計算ボタン
        document.getElementById('quickCalculateBtn')?.addEventListener('click', () => {
            this.quickCalculate();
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
        
        // チェックボックスの連動
        document.getElementById('enableRepairIncrease')?.addEventListener('change', (e) => {
            const settings = document.getElementById('repairIncreaseSettings');
            settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableRepairIncrease', e.target.checked);
        });
        
        document.getElementById('enableSellSimulation')?.addEventListener('change', (e) => {
            const settings = document.getElementById('sellSimulationSettings');
            settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableSellSimulation', e.target.checked);
        });
        
        document.getElementById('enableRentComparison')?.addEventListener('change', (e) => {
            const settings = document.getElementById('rentComparisonSettings');
            settings.style.display = e.target.checked ? 'block' : 'none';
            this.calculator.updateData('enableRentComparison', e.target.checked);
        });
    }
    
    // 入力フィールドのリスナー設定
    attachInputListeners() {
        const inputs = [
            { id: 'propertyPrice', key: 'propertyPrice', multiplier: 10000 },
            { id: 'propertyArea', key: 'propertyArea', multiplier: 1 },
            { id: 'buildingAge', key: 'buildingAge', multiplier: 1 },
            { id: 'downPayment', key: 'downPayment', multiplier: 10000 },
            { id: 'interestRate', key: 'interestRate', multiplier: 1 },
            { id: 'loanTerm', key: 'loanTerm', multiplier: 1 },
            { id: 'bonusPaymentRatio', key: 'bonusPaymentRatio', multiplier: 1 },
            { id: 'managementFee', key: 'managementFee', multiplier: 1 },
            { id: 'repairReserve', key: 'repairReserve', multiplier: 1 },
            { id: 'propertyTax', key: 'propertyTax', multiplier: 1 },
            { id: 'parkingFee', key: 'parkingFee', multiplier: 1 },
            { id: 'otherFees', key: 'otherFees', multiplier: 1 },
            { id: 'repairIncreaseRate', key: 'repairIncreaseRate', multiplier: 1 },
            { id: 'sellYear', key: 'sellYear', multiplier: 1 },
            { id: 'priceChangeRate', key: 'priceChangeRate', multiplier: 1 },
            { id: 'sellCostRate', key: 'sellCostRate', multiplier: 1 },
            { id: 'assumedRent', key: 'assumedRent', multiplier: 1 }
        ];
        
        inputs.forEach(input => {
            const element = document.getElementById(input.id);
            if (element) {
                element.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value) || 0;
                    this.calculator.updateData(input.key, value * input.multiplier);
                    
                    // 特定のフィールドの連動更新
                    if (input.id === 'propertyPrice' || input.id === 'downPayment') {
                        this.updateLoanAmount();
                        this.updateDownPaymentRatio();
                    }
                    
                    if (input.id === 'managementFee' || input.id === 'repairReserve') {
                        this.updatePerSqmCost(input.id);
                    }
                    
                    this.updateSummary();
                });
            }
        });
    }
    
    // ステップ移動
    goToStep(step) {
        // ステップコンテンツの表示切替
        document.querySelectorAll('.step-content').forEach(content => {
            content.classList.add('hidden');
        });
        document.getElementById(`step${step}`).classList.remove('hidden');
        
        // ステップボタンの状態更新
        document.querySelectorAll('.step-btn').forEach((btn, index) => {
            const btnStep = index + 1;
            btn.classList.remove('active', 'completed');
            
            if (btnStep === step) {
                btn.classList.add('active');
            } else if (btnStep < step) {
                btn.classList.add('completed');
            }
        });
        
        this.currentStep = step;
        this.updateProgressBar();
    }
    
    // プログレスバー更新
    updateProgressBar() {
        const progress = (this.currentStep / 4) * 100;
        document.getElementById('progressBar').style.width = `${progress}%`;
        document.getElementById('progressText').textContent = `${this.currentStep}/4`;
    }
    
    // ローン金額更新
    updateLoanAmount() {
        const price = parseFloat(document.getElementById('propertyPrice').value) * 10000 || 0;
        const downPayment = parseFloat(document.getElementById('downPayment').value) * 10000 || 0;
        const loanAmount = Math.max(0, price - downPayment);
        
        document.getElementById('loanAmount').textContent = (loanAmount / 10000).toLocaleString();
        this.calculator.updateData('loanAmount', loanAmount);
    }
    
    // 頭金比率更新
    updateDownPaymentRatio() {
        const price = parseFloat(document.getElementById('propertyPrice').value) * 10000 || 0;
        const downPayment = parseFloat(document.getElementById('downPayment').value) * 10000 || 0;
        
        if (price > 0) {
            const ratio = (downPayment / price * 100).toFixed(1);
            document.getElementById('downPaymentRatio').textContent = `${ratio}%`;
        }
    }
    
    // ㎡単価更新
    updatePerSqmCost(fieldId) {
        const area = parseFloat(document.getElementById('propertyArea').value) || 70;
        
        if (fieldId === 'managementFee') {
            const fee = parseFloat(document.getElementById('managementFee').value) || 0;
            const perSqm = Math.floor(fee / area);
            document.getElementById('managementFeePerSqm').textContent = `${perSqm}円`;
        }
        
        if (fieldId === 'repairReserve') {
            const fee = parseFloat(document.getElementById('repairReserve').value) || 0;
            const perSqm = Math.floor(fee / area);
            document.getElementById('repairReservePerSqm').textContent = `${perSqm}円`;
        }
    }
    
    // サマリー更新
    updateSummary() {
        // 物件情報
        const propertyType = document.querySelector('.property-type-btn.active')?.dataset.type === 'new' ? 
            '新築マンション' : '中古マンション';
        document.getElementById('summaryPropertyType').textContent = propertyType;
        
        const price = parseFloat(document.getElementById('propertyPrice').value) || 3500;
        document.getElementById('summaryPrice').textContent = `${price.toLocaleString()}万円`;
        
        const area = parseFloat(document.getElementById('propertyArea').value) || 70;
        document.getElementById('summaryArea').textContent = `${area}㎡`;
        
        // 購入方法
        const purchaseMethod = document.querySelector('.purchase-method-btn.active')?.dataset.method === 'loan' ?
            '住宅ローン' : '現金一括';
        document.getElementById('summaryPurchaseMethod').textContent = purchaseMethod;
        
        if (purchaseMethod === '住宅ローン') {
            document.getElementById('summaryLoanInfo').style.display = 'block';
            
            const downPayment = parseFloat(document.getElementById('downPayment').value) || 700;
            document.getElementById('summaryDownPayment').textContent = `${downPayment.toLocaleString()}万円`;
            
            const loanAmount = price - downPayment;
            document.getElementById('summaryLoanAmount').textContent = `${loanAmount.toLocaleString()}万円`;
            
            const interestRate = parseFloat(document.getElementById('interestRate').value) || 0.5;
            const interestType = document.querySelector('.interest-type-btn.active')?.dataset.type === 'variable' ?
                '変動' : '固定';
            document.getElementById('summaryInterestRate').textContent = `${interestRate}%（${interestType}）`;
            
            // 月額返済額の概算
            const monthlyPayment = this.calculator.calculateMonthlyPayment();
            document.getElementById('summaryMonthlyPayment').textContent = 
                `${(monthlyPayment / 10000).toFixed(1)}万円`;
        } else {
            document.getElementById('summaryLoanInfo').style.display = 'none';
            document.getElementById('summaryMonthlyPayment').textContent = '-';
        }
        
        // 月額維持費
        const managementFee = parseFloat(document.getElementById('managementFee').value) || 15000;
        const repairReserve = parseFloat(document.getElementById('repairReserve').value) || 12000;
        const otherFees = parseFloat(document.getElementById('otherFees').value) || 3000;
        const monthlyMaintenance = managementFee + repairReserve + otherFees;
        
        document.getElementById('summaryMonthlyMaintenance').textContent = 
            `${(monthlyMaintenance / 10000).toFixed(1)}万円`;
        
        // 合計月額
        const monthlyPayment = this.calculator.calculateMonthlyPayment();
        const totalMonthly = monthlyPayment + monthlyMaintenance;
        document.getElementById('summaryTotalMonthly').textContent = 
            `${(totalMonthly / 10000).toFixed(1)}万円`;
    }
    
    // クイック計算
    quickCalculate() {
        // 現在の入力値で簡易計算を実行
        const results = this.calculator.calculate();
        
        // KPI更新のみ
        this.updateKPIs(results);
        
        // 結果セクションを表示（グラフは描画しない）
        document.getElementById('resultsSection').classList.remove('hidden');
        
        // 総合サマリータブを表示
        this.switchResultTab('summary');
        
        // スクロール
        document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
    }
    
    // 本計算実行
    calculate() {
        // 計算実行
        const results = this.calculator.calculate();
        
        // 結果表示
        this.displayResults(results);
        
        // 結果セクションを表示
        document.getElementById('resultsSection').classList.remove('hidden');
        
        // 総合サマリータブを表示
        this.switchResultTab('summary');
        
        // スクロール
        document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
    }
    
    // KPI更新
    updateKPIs(results) {
        // 物件価格
        document.getElementById('kpiPropertyPrice').textContent = 
            `${(this.calculator.data.propertyPrice / 10000).toLocaleString()}万円`;
        
        // 初期費用
        document.getElementById('kpiInitialCost').textContent = 
            `${(results.initialCosts.total / 10000).toLocaleString()}万円`;
        
        // 月額支払
        const monthlyTotal = results.monthlyPayment + results.runningCosts[0].total / 12;
        document.getElementById('kpiMonthlyTotal').textContent = 
            `${(monthlyTotal / 10000).toFixed(1)}万円`;
        
        // 10年後売却益
        if (results.sellSimulation && results.sellSimulation.length >= 10) {
            const profit = results.sellSimulation[9].netProfitLoss;
            const element = document.getElementById('kpiSellProfit');
            if (profit >= 0) {
                element.innerHTML = `<span class="text-green-600">+${(profit / 10000).toLocaleString()}万円</span>`;
            } else {
                element.innerHTML = `<span class="text-red-600">${(profit / 10000).toLocaleString()}万円</span>`;
            }
        }
    }
    
    // 結果表示
    displayResults(results) {
        // KPI更新
        this.updateKPIs(results);
        
        // グラフ描画
        this.chartManager.createAnnualPaymentChart('annualPaymentChart', results);
        this.chartManager.createAssetValueChart('assetValueChart', results);
        this.chartManager.createInitialCostPieChart('initialCostPieChart', results.initialCosts);
        this.chartManager.createRunningCostChart('runningCostChart', results.runningCosts);
        this.chartManager.createLoanBalanceChart('loanBalanceChart', results.loanSchedule);
        this.chartManager.createLoanPaymentBreakdownChart('loanPaymentBreakdownChart', results.loanSchedule);
        
        if (results.sellSimulation) {
            this.chartManager.createSellTimingChart('sellTimingChart', results.sellSimulation);
            this.chartManager.createRentVsBuyChart('rentVsBuyChart', results.sellSimulation, this.calculator.data.assumedRent);
            this.chartManager.createAssetValueTrendChart('assetValueTrendChart', results.sellSimulation);
        }
        
        // テーブル更新
        this.updateTables(results);
    }
    
    // テーブル更新
    updateTables(results) {
        // 初期費用テーブル
        this.updateInitialCostTable(results.initialCosts);
        
        // ランニング費用テーブル
        this.updateRunningCostTable(results.runningCosts);
        
        // ローンスケジュールテーブル
        this.updateLoanScheduleTable(results.loanSchedule);
        
        // 売却計算テーブル
        if (results.sellSimulation && results.sellSimulation.length >= this.calculator.data.sellYear) {
            this.updateSellCalculationTable(results.sellSimulation[this.calculator.data.sellYear - 1]);
        }
        
        // シナリオ分析テーブル
        this.updateScenarioAnalysisTable();
    }
    
    // 初期費用テーブル更新
    updateInitialCostTable(costs) {
        const tbody = document.getElementById('initialCostTable');
        if (!tbody) return;
        
        const items = [
            { key: 'downPayment', label: '頭金', note: '物件価格の20%' },
            { key: 'brokerageFee', label: '仲介手数料', note: '物件価格の3%+6万円+税' },
            { key: 'registrationFee', label: '登記費用', note: '司法書士報酬含む' },
            { key: 'stampDuty', label: '印紙税', note: '売買契約書用' },
            { key: 'loanAdminFee', label: 'ローン事務手数料', note: '借入額の2.2%' },
            { key: 'loanGuaranteeFee', label: 'ローン保証料', note: '借入額の2%' },
            { key: 'fireInsurance', label: '火災保険料', note: '10年分一括' },
            { key: 'acquisitionTax', label: '不動産取得税', note: '取得後3-6ヶ月' },
            { key: 'movingCost', label: '引越し費用', note: '概算' },
            { key: 'otherInitialCosts', label: 'その他初期費用', note: '家具家電等' }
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
        // 月額費用テーブル
        const monthlyTbody = document.getElementById('monthlyRunningCostTable');
        if (monthlyTbody && costs.length > 0) {
            const firstYear = costs[0];
            monthlyTbody.innerHTML = `
                <tr class="border-b">
                    <td>管理費</td>
                    <td class="text-right font-semibold">${(firstYear.managementFee / 12 / 10000).toFixed(2)}万円</td>
                </tr>
                <tr class="border-b">
                    <td>修繕積立金</td>
                    <td class="text-right font-semibold">${(firstYear.repairReserve / 12 / 10000).toFixed(2)}万円</td>
                </tr>
                <tr class="border-b">
                    <td>固定資産税（月割）</td>
                    <td class="text-right font-semibold">${(firstYear.propertyTax / 12 / 10000).toFixed(2)}万円</td>
                </tr>
                <tr class="border-b">
                    <td>その他</td>
                    <td class="text-right font-semibold">${((firstYear.parkingFee + firstYear.otherFees) / 12 / 10000).toFixed(2)}万円</td>
                </tr>
                <tr class="font-bold bg-blue-50">
                    <td>月額合計</td>
                    <td class="text-right text-lg">${(firstYear.total / 12 / 10000).toFixed(1)}万円</td>
                </tr>
            `;
        }
        
        // 詳細推移テーブル
        const detailTbody = document.getElementById('runningCostDetailTable');
        if (detailTbody) {
            detailTbody.innerHTML = '';
            costs.slice(0, 20).forEach(year => {
                const row = detailTbody.insertRow();
                row.innerHTML = `
                    <td class="text-left">${year.year}年目</td>
                    <td class="text-right">${(year.managementFee / 10000).toFixed(1)}万円</td>
                    <td class="text-right">${(year.repairReserve / 10000).toFixed(1)}万円</td>
                    <td class="text-right">${(year.propertyTax / 10000).toFixed(1)}万円</td>
                    <td class="text-right">${((year.parkingFee + year.otherFees) / 10000).toFixed(1)}万円</td>
                    <td class="text-right font-bold">${(year.total / 10000).toFixed(1)}万円</td>
                `;
            });
        }
    }
    
    // ローンスケジュールテーブル更新
    updateLoanScheduleTable(schedule) {
        // サマリー更新
        if (schedule.length > 0) {
            const totalPayment = schedule.reduce((sum, s) => sum + s.payment, 0);
            const totalInterest = schedule.reduce((sum, s) => sum + s.interest, 0);
            
            document.getElementById('loanSummaryAmount').textContent = 
                `${(this.calculator.data.loanAmount / 10000).toLocaleString()}万円`;
            document.getElementById('loanSummaryMonthly').textContent = 
                `${(schedule[0].payment / 12 / 10000).toFixed(1)}万円`;
            document.getElementById('loanSummaryTotal').textContent = 
                `${(totalPayment / 10000).toLocaleString()}万円`;
            document.getElementById('loanSummaryInterest').textContent = 
                `${(totalInterest / 10000).toLocaleString()}万円`;
        }
        
        // スケジュールテーブル
        const tbody = document.getElementById('loanScheduleTable');
        if (tbody) {
            tbody.innerHTML = '';
            schedule.slice(0, 35).forEach(year => {
                const row = tbody.insertRow();
                row.innerHTML = `
                    <td class="text-left">${year.year}年目</td>
                    <td class="text-right">${(year.payment / 10000).toFixed(1)}万円</td>
                    <td class="text-right">${(year.principal / 10000).toFixed(1)}万円</td>
                    <td class="text-right">${(year.interest / 10000).toFixed(1)}万円</td>
                    <td class="text-right font-bold">${(year.balance / 10000).toFixed(0)}万円</td>
                `;
            });
        }
    }
    
    // 売却計算テーブル更新
    updateSellCalculationTable(sellData) {
        if (!sellData) return;
        
        // サマリー更新
        document.getElementById('sellPrice').textContent = 
            `${(sellData.sellPrice / 10000).toLocaleString()}万円`;
        document.getElementById('sellLoanBalance').textContent = 
            `${(sellData.loanBalance / 10000).toLocaleString()}万円`;
        document.getElementById('sellNetProceeds').textContent = 
            `${(sellData.netProceeds / 10000).toLocaleString()}万円`;
        
        // 計算テーブル
        const tbody = document.getElementById('sellCalculationTable');
        if (tbody) {
            tbody.innerHTML = `
                <tr class="border-b">
                    <td class="font-semibold">売却価格</td>
                    <td class="text-right">${(sellData.sellPrice / 10000).toLocaleString()}万円</td>
                </tr>
                <tr class="border-b">
                    <td class="pl-4">売却諸費用</td>
                    <td class="text-right text-red-600">-${(sellData.sellCosts / 10000).toFixed(0)}万円</td>
                </tr>
                <tr class="border-b">
                    <td class="pl-4">ローン残債</td>
                    <td class="text-right text-red-600">-${(sellData.loanBalance / 10000).toFixed(0)}万円</td>
                </tr>
                <tr class="border-b font-bold bg-yellow-50">
                    <td>手取り額</td>
                    <td class="text-right text-lg">${(sellData.netProceeds / 10000).toLocaleString()}万円</td>
                </tr>
                <tr class="border-b">
                    <td class="font-semibold pt-4">投資収支計算</td>
                    <td></td>
                </tr>
                <tr class="border-b">
                    <td class="pl-4">総支払額</td>
                    <td class="text-right text-red-600">-${(sellData.totalPayments / 10000).toFixed(0)}万円</td>
                </tr>
                <tr class="border-b">
                    <td class="pl-4">売却手取り</td>
                    <td class="text-right text-green-600">+${(sellData.netProceeds / 10000).toFixed(0)}万円</td>
                </tr>
                <tr class="border-b font-bold ${sellData.netProfitLoss >= 0 ? 'bg-green-50' : 'bg-red-50'}">
                    <td>実質損益</td>
                    <td class="text-right text-lg ${sellData.netProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'}">
                        ${sellData.netProfitLoss >= 0 ? '+' : ''}${(sellData.netProfitLoss / 10000).toLocaleString()}万円
                    </td>
                </tr>
                <tr class="border-b">
                    <td class="font-semibold pt-4">賃貸との比較</td>
                    <td></td>
                </tr>
                <tr class="border-b">
                    <td class="pl-4">同期間の家賃総額</td>
                    <td class="text-right">${(sellData.rentTotal / 10000).toFixed(0)}万円</td>
                </tr>
                <tr class="font-bold ${sellData.vsRent >= 0 ? 'bg-green-50' : 'bg-red-50'}">
                    <td>購入vs賃貸</td>
                    <td class="text-right text-lg ${sellData.vsRent >= 0 ? 'text-green-600' : 'text-red-600'}">
                        ${sellData.vsRent >= 0 ? '+' : ''}${(sellData.vsRent / 10000).toLocaleString()}万円
                    </td>
                </tr>
            `;
        }
    }
    
    // シナリオ分析テーブル更新
    updateScenarioAnalysisTable() {
        const tbody = document.getElementById('scenarioAnalysisTable');
        if (!tbody) return;
        
        const scenarios = [
            { name: '楽観シナリオ', rate: 1, color: 'green' },
            { name: '標準シナリオ', rate: -2, color: 'yellow' },
            { name: '悲観シナリオ', rate: -4, color: 'red' }
        ];
        
        tbody.innerHTML = '';
        scenarios.forEach(scenario => {
            // 一時的に価格変動率を変更して計算
            const originalRate = this.calculator.data.priceChangeRate;
            this.calculator.data.priceChangeRate = scenario.rate;
            const tempResults = this.calculator.calculate();
            this.calculator.data.priceChangeRate = originalRate;
            
            if (tempResults.sellSimulation && tempResults.sellSimulation.length >= 10) {
                const result = tempResults.sellSimulation[9];
                const row = tbody.insertRow();
                const judgment = result.netProfitLoss >= 0 ? '◎' : result.netProfitLoss >= -5000000 ? '○' : '△';
                
                row.innerHTML = `
                    <td class="text-left font-semibold">${scenario.name}</td>
                    <td class="text-right">${scenario.rate >= 0 ? '+' : ''}${scenario.rate}%/年</td>
                    <td class="text-right ${result.netProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'}">
                        ${result.netProfitLoss >= 0 ? '+' : ''}${(result.netProfitLoss / 10000).toFixed(0)}万円
                    </td>
                    <td class="text-right">${tempResults.investmentMetrics.netYield}%</td>
                    <td class="text-center text-2xl">${judgment}</td>
                `;
            }
        });
    }
    
    // 結果タブ切り替え
    switchResultTab(tabName) {
        // タブボタンの状態更新
        document.querySelectorAll('.result-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });
        
        // タブコンテンツの表示切替
        document.querySelectorAll('.result-tab-content').forEach(content => {
            content.classList.add('hidden');
        });
        
        const targetContent = document.getElementById(`${tabName}Tab`);
        if (targetContent) {
            targetContent.classList.remove('hidden');
        }
    }
    
    // リセット
    reset() {
        // フォームリセット
        document.querySelectorAll('input[type="number"]').forEach(input => {
            input.value = input.getAttribute('value') || '';
        });
        
        // ボタン状態リセット
        document.querySelectorAll('.property-type-btn').forEach((btn, index) => {
            btn.classList.toggle('active', index === 0);
        });
        
        document.querySelectorAll('.purchase-method-btn').forEach((btn, index) => {
            btn.classList.toggle('active', index === 1);
        });
        
        document.querySelectorAll('.interest-type-btn').forEach((btn, index) => {
            btn.classList.toggle('active', index === 0);
        });
        
        // calculatorリセット
        this.calculator = new PropertyCalculator();
        
        // UIリセット
        this.goToStep(1);
        this.updateSummary();
        
        // 結果セクション非表示
        document.getElementById('resultsSection').classList.add('hidden');
    }
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    window.uiController = new UIController();
});
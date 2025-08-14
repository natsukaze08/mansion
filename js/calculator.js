// 計算ロジックモジュール

// クラスの重複宣言を防ぐ
if (typeof PropertyCalculator === 'undefined') {
    window.PropertyCalculator = class PropertyCalculator {
    constructor() {
        this.data = {
            // 物件情報
            propertyType: 'new', // new or used
            propertyPrice: 35000000, // 円
            propertyArea: 70, // ㎡
            buildingAge: 0, // 年
            area: 'tokyo',
            
            // 購入方法
            purchaseMethod: 'loan', // cash or loan
            downPayment: 7000000, // 円
            loanAmount: 28000000, // 円
            interestType: 'variable', // variable or fixed
            interestRate: 0.5, // %
            loanTerm: 35, // 年
            bonusPaymentRatio: 0, // %
            borrowerAge: 35, // 借入時年齢
            
            // ランニング費用
            managementFee: 15000, // 円/月
            repairReserve: 12000, // 円/月
            propertyTax: 120000, // 円/年
            parkingFee: 0, // 円/月
            otherFees: 3000, // 円/月
            enableRepairIncrease: true,
            repairIncreaseRate: 10, // %/5年
            
            // 売却計画
            enableSellSimulation: true,
            sellYear: 10, // 年後
            priceChangeRate: -2, // %/年
            sellCostRate: 4, // %
            enableRentComparison: true,
            assumedRent: 150000, // 円/月
        };
        
        this.results = {};
    }
    
    // データ更新
    updateData(key, value) {
        this.data[key] = value;
        
        // 連動する値の自動計算
        if (key === 'propertyPrice' || key === 'downPayment') {
            this.data.loanAmount = this.data.propertyPrice - this.data.downPayment;
        }
    }
    
    // 初期費用計算
    calculateInitialCosts() {
        const costs = {};
        
        try {
            const price = this.data.propertyPrice || 0;
            const isNew = this.data.propertyType === 'new';
            const isLoan = this.data.purchaseMethod === 'loan';
        
        // 頭金（ローンの場合）
        if (isLoan) {
            costs.downPayment = this.data.downPayment;
        }
        
        // 仲介手数料（中古の場合）
        if (!isNew) {
            costs.brokerageFee = Math.floor(price * 0.03 + 60000) * 1.1; // 3%+6万円+消費税
        } else {
            costs.brokerageFee = 0;
        }
        
        // 登記費用
        costs.registrationFee = isNew ? 
            Math.floor(price * 0.004) : // 新築: 0.4%
            Math.floor(price * 0.02); // 中古: 2%
        
        // 固定資産税精算金
        costs.propertyTaxSettlement = Math.floor(this.data.propertyTax / 2); // 年額の半分として計算
        
        // 印紙税
        if (price <= 10000000) {
            costs.stampDuty = 10000;
        } else if (price <= 50000000) {
            costs.stampDuty = 30000;
        } else if (price <= 100000000) {
            costs.stampDuty = 60000;
        } else {
            costs.stampDuty = 100000;
        }
        
        // ローン関連費用（ローンの場合）
        if (isLoan) {
            // ローン事務手数料
            costs.loanAdminFee = Math.max(
                Math.floor(this.data.loanAmount * 0.022), // 2.2%
                330000 // 最低33万円
            );
            
            // ローン保証料
            costs.loanGuaranteeFee = Math.floor(this.data.loanAmount * 0.02); // 2%
            
            // 火災保険料（10年分）
            costs.fireInsurance = 200000; // 10年で20万円
        } else {
            costs.loanAdminFee = 0;
            costs.loanGuaranteeFee = 0;
            costs.fireInsurance = 100000; // 現金購入でも火災保険は必要（5年分）
        }
        
        // 不動産取得税
        const taxBase = isNew ? 
            Math.max(price * 0.5 - 12000000, 0) : // 新築: 控除1200万円
            price * 0.5; // 中古: 控除なし
        costs.acquisitionTax = Math.floor(taxBase * 0.03); // 3%
        
        // 引越し費用
        costs.movingCost = 150000; // 15万円
        
        // その他費用（家具家電等）
        costs.otherInitialCosts = 500000; // 50万円
        
        // 合計計算
        costs.total = Object.values(costs).reduce((sum, cost) => sum + cost, 0);
        
        return costs;
        } catch (error) {
            console.error('Initial costs calculation error:', error);
            // デフォルト値を返す
            return {
                total: 0,
                downPayment: this.data.downPayment || 0,
                brokerageFee: 0,
                registrationFee: 0,
                stampDuty: 0,
                loanAdminFee: 0,
                loanGuaranteeFee: 0,
                fireInsurance: 0,
                acquisitionTax: 0,
                movingCost: 0,
                otherInitialCosts: 0
            };
        }
    }
    
    // 月額返済額計算（元利均等返済）
    calculateMonthlyPayment() {
        if (this.data.purchaseMethod === 'cash') {
            return 0;
        }
        
        const principal = this.data.loanAmount;
        const monthlyRate = this.data.interestRate / 100 / 12;
        const months = this.data.loanTerm * 12;
        
        if (monthlyRate === 0) {
            return principal / months;
        }
        
        const monthlyPayment = principal * monthlyRate * Math.pow(1 + monthlyRate, months) 
            / (Math.pow(1 + monthlyRate, months) - 1);
        
        return Math.floor(monthlyPayment);
    }
    
    // ローン返済スケジュール計算
    calculateLoanSchedule() {
        if (this.data.purchaseMethod === 'cash') {
            return [];
        }
        
        const schedule = [];
        let balance = this.data.loanAmount;
        const monthlyPayment = this.calculateMonthlyPayment();
        const monthlyRate = this.data.interestRate / 100 / 12;
        
        for (let year = 1; year <= this.data.loanTerm; year++) {
            let yearlyPrincipal = 0;
            let yearlyInterest = 0;
            
            for (let month = 1; month <= 12; month++) {
                if (balance <= 0) break;
                
                const interest = balance * monthlyRate;
                const principal = monthlyPayment - interest;
                
                yearlyPrincipal += principal;
                yearlyInterest += interest;
                balance -= principal;
            }
            
            schedule.push({
                year: year,
                payment: monthlyPayment * 12,
                principal: Math.floor(yearlyPrincipal),
                interest: Math.floor(yearlyInterest),
                balance: Math.max(0, Math.floor(balance))
            });
        }
        
        return schedule;
    }
    
    // ランニング費用計算
    calculateRunningCosts(years = 30) {
        const costs = [];
        
        for (let year = 1; year <= years; year++) {
            // 管理費（年額）
            const managementFee = this.data.managementFee * 12;
            
            // 修繕積立金（5年ごとに増額）
            let repairReserve = this.data.repairReserve;
            if (this.data.enableRepairIncrease) {
                const increaseCount = Math.floor((year - 1) / 5);
                repairReserve = repairReserve * Math.pow(1 + this.data.repairIncreaseRate / 100, increaseCount);
            }
            const yearlyRepairReserve = repairReserve * 12;
            
            // 固定資産税（築年数により若干減少）
            const taxReduction = this.data.propertyType === 'new' ? 
                Math.min(year * 0.01, 0.3) : // 新築: 年1%減、最大30%減
                Math.min(year * 0.005, 0.2); // 中古: 年0.5%減、最大20%減
            const propertyTax = this.data.propertyTax * (1 - taxReduction);
            
            // その他費用
            const parkingFee = this.data.parkingFee * 12;
            const otherFees = this.data.otherFees * 12;
            
            costs.push({
                year: year,
                managementFee: Math.floor(managementFee),
                repairReserve: Math.floor(yearlyRepairReserve),
                propertyTax: Math.floor(propertyTax),
                parkingFee: parkingFee,
                otherFees: otherFees,
                total: Math.floor(managementFee + yearlyRepairReserve + propertyTax + parkingFee + otherFees)
            });
        }
        
        return costs;
    }
    
    // 売却シミュレーション
    calculateSellSimulation() {
        if (!this.data.enableSellSimulation) {
            return null;
        }
        
        const results = [];
        const maxYears = 30;
        
        for (let year = 1; year <= maxYears; year++) {
            // 売却価格の計算
            const priceChange = Math.pow(1 + this.data.priceChangeRate / 100, year);
            const sellPrice = this.data.propertyPrice * priceChange;
            
            // 売却諸費用
            const sellCosts = sellPrice * this.data.sellCostRate / 100;
            
            // ローン残債
            const loanSchedule = this.calculateLoanSchedule();
            const loanBalance = year <= loanSchedule.length ? 
                loanSchedule[year - 1].balance : 0;
            
            // 手取り額
            const netProceeds = sellPrice - sellCosts - loanBalance;
            
            // これまでの支払い総額
            const initialCosts = this.calculateInitialCosts().total;
            const runningCosts = this.calculateRunningCosts(year)
                .reduce((sum, cost) => sum + cost.total, 0);
            const loanPayments = loanSchedule.slice(0, year)
                .reduce((sum, schedule) => sum + schedule.payment, 0);
            const totalPayments = initialCosts + runningCosts + loanPayments;
            
            // 実質損益
            const netProfitLoss = netProceeds - this.data.downPayment - runningCosts;
            
            // 賃貸との比較
            const rentTotal = this.data.assumedRent * 12 * year;
            const vsRent = rentTotal - totalPayments + netProceeds;
            
            results.push({
                year: year,
                sellPrice: Math.floor(sellPrice),
                sellCosts: Math.floor(sellCosts),
                loanBalance: loanBalance,
                netProceeds: Math.floor(netProceeds),
                totalPayments: Math.floor(totalPayments),
                netProfitLoss: Math.floor(netProfitLoss),
                rentTotal: rentTotal,
                vsRent: Math.floor(vsRent)
            });
        }
        
        return results;
    }
    
    // 投資分析指標計算
    calculateInvestmentMetrics(sellSimulation = null) {
        const metrics = {};
        
        try {
            // 表面利回り（想定家賃ベース）
            const annualRent = this.data.assumedRent * 12;
            metrics.grossYield = (annualRent / this.data.propertyPrice * 100).toFixed(2);
            
            // 実質利回り（ランニング費用考慮）
            const runningCosts = this.calculateRunningCosts(1);
            if (runningCosts && runningCosts.length > 0) {
                const annualRunningCost = runningCosts[0].total;
                const netIncome = annualRent - annualRunningCost;
                metrics.netYield = (netIncome / this.data.propertyPrice * 100).toFixed(2);
                
                // キャッシュフロー（月額）
                const monthlyLoanPayment = this.calculateMonthlyPayment();
                const monthlyRunningCost = annualRunningCost / 12;
                metrics.monthlyCashFlow = Math.floor(annualRent / 12 - monthlyLoanPayment - monthlyRunningCost);
            } else {
                metrics.netYield = "0.00";
                metrics.monthlyCashFlow = 0;
            }
            
            // 10年後のROI（sellSimulationが渡された場合のみ計算）
            if (sellSimulation && sellSimulation.length >= 10) {
                const result10Year = sellSimulation[9]; // 10年目
                const initialCosts = this.calculateInitialCosts();
                if (initialCosts && initialCosts.total) {
                    const totalInvestment = initialCosts.total;
                    const roi = (result10Year.netProfitLoss / totalInvestment * 100).toFixed(2);
                    metrics.roi10Year = roi;
                    metrics.vsRent10Year = result10Year.vsRent;
                } else {
                    metrics.roi10Year = "0.00";
                    metrics.vsRent10Year = 0;
                }
            } else {
                metrics.roi10Year = "0.00";
                metrics.vsRent10Year = 0;
            }
        } catch (error) {
            console.error('Investment metrics calculation error:', error);
            // デフォルト値を設定
            metrics.grossYield = "0.00";
            metrics.netYield = "0.00";
            metrics.roi10Year = "0.00";
            metrics.vsRent10Year = 0;
            metrics.monthlyCashFlow = 0;
        }
        
        return metrics;
    }
    
    // 全体計算実行
    calculate() {
        try {
            // 各計算を順次実行
            const initialCosts = this.calculateInitialCosts();
            const monthlyPayment = this.calculateMonthlyPayment();
            const loanSchedule = this.calculateLoanSchedule();
            const runningCosts = this.calculateRunningCosts();
            const sellSimulation = this.calculateSellSimulation();
            // sellSimulationを引数として渡す
            const investmentMetrics = this.calculateInvestmentMetrics(sellSimulation);
            
            this.results = {
                initialCosts: initialCosts,
                monthlyPayment: monthlyPayment,
                loanSchedule: loanSchedule,
                runningCosts: runningCosts,
                sellSimulation: sellSimulation,
                investmentMetrics: investmentMetrics
            };
            
            console.log('Calculation completed successfully:', this.results);
            return this.results;
        } catch (error) {
            console.error('Calculate error:', error);
            console.error('Stack:', error.stack);
            throw error;
        }
    }
    };  // クラス定義の終了
}  // if文の終了
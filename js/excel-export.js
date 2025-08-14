// Excel Export Module

// クラスの重複宣言を防ぐ
if (typeof ExcelExporter === 'undefined') {
    window.ExcelExporter = class ExcelExporter {
    constructor(calculator, results) {
        this.calculator = calculator;
        this.results = results;
    }
    
    export() {
        // ワークブック作成
        const wb = XLSX.utils.book_new();
        
        // 各シートを追加
        this.addSummarySheet(wb);
        this.addInitialCostSheet(wb);
        this.addRunningCostSheet(wb);
        this.addLoanScheduleSheet(wb);
        this.addSellSimulationSheet(wb);
        this.addBalanceSheetSheet(wb);
        
        // ファイル名生成
        const today = new Date();
        const fileName = `マンション購入シミュレーション_${today.getFullYear()}${(today.getMonth()+1).toString().padStart(2,'0')}${today.getDate().toString().padStart(2,'0')}.xlsx`;
        
        // ダウンロード
        XLSX.writeFile(wb, fileName);
    }
    
    // サマリーシート
    addSummarySheet(wb) {
        const data = [];
        
        // タイトル
        data.push(['マンション購入シミュレーション サマリー']);
        data.push([]);
        
        // 物件情報
        data.push(['【物件情報】']);
        data.push(['物件タイプ', this.calculator.data.propertyType === 'new' ? '新築マンション' : '中古マンション']);
        data.push(['物件価格', `${(this.calculator.data.propertyPrice / 10000).toLocaleString()}万円`]);
        data.push(['専有面積', `${this.calculator.data.propertyArea}㎡`]);
        if (this.calculator.data.propertyType === 'used') {
            data.push(['築年数', `${this.calculator.data.buildingAge}年`]);
        }
        data.push([]);
        
        // 購入方法
        data.push(['【購入方法】']);
        data.push(['購入方法', this.calculator.data.purchaseMethod === 'loan' ? '住宅ローン' : '現金一括']);
        if (this.calculator.data.purchaseMethod === 'loan') {
            data.push(['頭金', `${(this.calculator.data.downPayment / 10000).toLocaleString()}万円`]);
            data.push(['借入額', `${(this.calculator.data.loanAmount / 10000).toLocaleString()}万円`]);
            data.push(['金利', `${this.calculator.data.interestRate}%`]);
            data.push(['返済期間', `${this.calculator.data.loanTerm}年`]);
            data.push(['月額返済', `${this.results.monthlyPayment.toLocaleString()}円`]);
        }
        data.push([]);
        
        // 主要指標
        data.push(['【主要指標】']);
        data.push(['初期費用総額', `${(this.results.initialCosts.total / 10000).toLocaleString()}万円`]);
        data.push(['月額ランニング費用（初年度）', `${Math.floor(this.results.runningCosts[0].total / 12).toLocaleString()}円`]);
        data.push(['月額支払総額（初年度）', `${(this.results.monthlyPayment + this.results.runningCosts[0].total / 12).toLocaleString()}円`]);
        
        // 売却シミュレーション
        if (this.results.sellSimulation && this.results.sellSimulation.length >= 10) {
            const sell10 = this.results.sellSimulation[9];
            data.push([]);
            data.push(['【10年後売却シミュレーション】']);
            data.push(['売却想定価格', `${(sell10.sellPrice / 10000).toLocaleString()}万円`]);
            data.push(['ローン残債', `${(sell10.loanBalance / 10000).toLocaleString()}万円`]);
            data.push(['売却諸費用', `${(sell10.sellCosts / 10000).toFixed(0)}万円`]);
            data.push(['手取り額', `${(sell10.netProceeds / 10000).toLocaleString()}万円`]);
            data.push(['実質損益', `${sell10.netProfitLoss >= 0 ? '+' : ''}${(sell10.netProfitLoss / 10000).toLocaleString()}万円`]);
        }
        
        // 投資分析
        data.push([]);
        data.push(['【投資分析】']);
        data.push(['表面利回り', `${this.results.investmentMetrics.grossYield}%`]);
        data.push(['実質利回り', `${this.results.investmentMetrics.netYield}%`]);
        data.push(['10年後ROI', `${this.results.investmentMetrics.roi10Year}%`]);
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        
        // 列幅設定
        ws['!cols'] = [{ wch: 30 }, { wch: 20 }];
        
        XLSX.utils.book_append_sheet(wb, ws, 'サマリー');
    }
    
    // 初期費用シート
    addInitialCostSheet(wb) {
        const data = [];
        
        data.push(['初期費用内訳']);
        data.push([]);
        data.push(['費用項目', '金額（円）', '金額（万円）', '備考']);
        
        const costs = this.results.initialCosts;
        const items = [
            { key: 'downPayment', label: '頭金', note: '物件価格の一部' },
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
        
        items.forEach(item => {
            if (costs[item.key] && costs[item.key] > 0) {
                data.push([
                    item.label,
                    costs[item.key],
                    (costs[item.key] / 10000).toFixed(1),
                    item.note
                ]);
            }
        });
        
        data.push([]);
        data.push(['合計', costs.total, (costs.total / 10000).toFixed(0), '']);
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 30 }];
        
        XLSX.utils.book_append_sheet(wb, ws, '初期費用');
    }
    
    // ランニング費用シート
    addRunningCostSheet(wb) {
        const data = [];
        
        data.push(['ランニング費用推移（年額）']);
        data.push([]);
        data.push(['年', '管理費', '修繕積立金', '固定資産税', '駐車場代', 'その他', '年間合計', '月額平均']);
        
        this.results.runningCosts.slice(0, 30).forEach(year => {
            data.push([
                `${year.year}年目`,
                year.managementFee,
                year.repairReserve,
                year.propertyTax,
                year.parkingFee,
                year.otherFees,
                year.total,
                Math.floor(year.total / 12)
            ]);
        });
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [
            { wch: 10 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 10 },
            { wch: 12 },
            { wch: 12 }
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, 'ランニング費用');
    }
    
    // ローン返済スケジュールシート
    addLoanScheduleSheet(wb) {
        const data = [];
        
        data.push(['住宅ローン返済スケジュール']);
        data.push([]);
        data.push(['借入額', `${(this.calculator.data.loanAmount / 10000).toLocaleString()}万円`]);
        data.push(['金利', `${this.calculator.data.interestRate}%`]);
        data.push(['返済期間', `${this.calculator.data.loanTerm}年`]);
        data.push([]);
        
        data.push(['年', '年間返済額', '元金', '利息', '元金残高（年末）']);
        
        this.results.loanSchedule.forEach(year => {
            data.push([
                `${year.year}年目`,
                year.payment,
                year.principal,
                year.interest,
                year.balance
            ]);
        });
        
        // 総計
        const totalPayment = this.results.loanSchedule.reduce((sum, s) => sum + s.payment, 0);
        const totalPrincipal = this.calculator.data.loanAmount;
        const totalInterest = this.results.loanSchedule.reduce((sum, s) => sum + s.interest, 0);
        
        data.push([]);
        data.push(['総計', totalPayment, totalPrincipal, totalInterest, 0]);
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [
            { wch: 10 },
            { wch: 15 },
            { wch: 15 },
            { wch: 15 },
            { wch: 20 }
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, 'ローン返済');
    }
    
    // 売却シミュレーションシート
    addSellSimulationSheet(wb) {
        if (!this.results.sellSimulation) return;
        
        const data = [];
        
        data.push(['売却シミュレーション']);
        data.push([]);
        data.push(['価格変動率（年率）', `${this.calculator.data.priceChangeRate}%`]);
        data.push(['売却諸費用率', `${this.calculator.data.sellCostRate}%`]);
        data.push([]);
        
        data.push([
            '売却時期',
            '売却価格',
            '売却諸費用',
            'ローン残債',
            '手取り額',
            '総支払額',
            '実質損益',
            '賃貸家賃累計',
            '賃貸との差額'
        ]);
        
        this.results.sellSimulation.slice(0, 30).forEach(result => {
            data.push([
                `${result.year}年後`,
                result.sellPrice,
                result.sellCosts,
                result.loanBalance,
                result.netProceeds,
                result.totalPayments,
                result.netProfitLoss,
                result.rentTotal,
                result.vsRent
            ]);
        });
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [
            { wch: 10 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 15 },
            { wch: 15 }
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, '売却シミュレーション');
    }
    
    // バランスシートシート
    addBalanceSheetSheet(wb) {
        if (!this.results.sellSimulation) return;
        
        const data = [];
        
        data.push(['バランスシート推移']);
        data.push([]);
        data.push([
            '年',
            '【資産】',
            '',
            '【負債】',
            '',
            '【純資産】',
            ''
        ]);
        data.push([
            '',
            '物件評価額',
            '資産合計',
            'ローン残高',
            '負債合計',
            '純資産',
            '評価損益'
        ]);
        
        this.results.sellSimulation.slice(0, 30).forEach(result => {
            const netWorth = result.sellPrice - result.loanBalance - result.sellCosts;
            const valuationPL = netWorth - this.calculator.data.downPayment;
            
            data.push([
                `${result.year}年後`,
                result.sellPrice,
                result.sellPrice,
                result.loanBalance,
                result.loanBalance + result.sellCosts,
                netWorth,
                valuationPL
            ]);
        });
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [
            { wch: 10 },
            { wch: 15 },
            { wch: 15 },
            { wch: 15 },
            { wch: 15 },
            { wch: 15 },
            { wch: 15 }
        ];
        
        // ヘッダーのマージ
        ws['!merges'] = [
            { s: { r: 2, c: 1 }, e: { r: 2, c: 2 } },
            { s: { r: 2, c: 3 }, e: { r: 2, c: 4 } },
            { s: { r: 2, c: 5 }, e: { r: 2, c: 6 } }
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, 'バランスシート');
    }
    }
}

// グローバルに公開
window.ExcelExporter = ExcelExporter;
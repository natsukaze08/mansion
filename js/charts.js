// グラフ描画モジュール

// クラスの重複宣言を防ぐ
if (typeof ChartManager === 'undefined') {
    window.ChartManager = class ChartManager {
    constructor() {
        this.charts = {};
        this.colors = {
            primary: '#3B82F6',
            secondary: '#10B981',
            tertiary: '#F59E0B',
            danger: '#EF4444',
            purple: '#8B5CF6',
            gray: '#6B7280'
        };
    }
    
    // チャートの破棄
    destroyChart(chartId) {
        // 既存のチャートインスタンスを破棄
        if (this.charts[chartId]) {
            try {
                this.charts[chartId].destroy();
            } catch (error) {
                console.warn(`Error destroying chart ${chartId}:`, error);
            }
            delete this.charts[chartId];
        }
        
        // Chart.jsのグローバルインスタンスも確認して破棄
        const canvas = document.getElementById(chartId);
        if (canvas) {
            const chartInstance = Chart.getChart(canvas);
            if (chartInstance) {
                try {
                    chartInstance.destroy();
                } catch (error) {
                    console.warn(`Error destroying global chart instance ${chartId}:`, error);
                }
            }
        }
    }
    
    // 年間支払額の推移グラフ
    createAnnualPaymentChart(canvasId, data) {
        // 既存のチャートを破棄
        this.destroyChart(canvasId);
        
        // データの存在確認
        if (!data || !data.runningCosts || !data.loanSchedule) {
            console.warn('Invalid data for annual payment chart');
            return;
        }
        
        // キャンバス要素を取得
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        
        const ctx = canvas.getContext('2d');
        const years = data.runningCosts.slice(0, 20).map(d => `${d.year}年目`);
        
        const datasets = [{
            label: 'ローン返済',
            data: data.loanSchedule.slice(0, 20).map(d => d.payment),
            backgroundColor: this.colors.primary,
            stack: 'stack0'
        }, {
            label: '管理費・修繕積立金',
            data: data.runningCosts.slice(0, 20).map(d => d.managementFee + d.repairReserve),
            backgroundColor: this.colors.secondary,
            stack: 'stack0'
        }, {
            label: '固定資産税等',
            data: data.runningCosts.slice(0, 20).map(d => d.propertyTax + d.parkingFee + d.otherFees),
            backgroundColor: this.colors.tertiary,
            stack: 'stack0'
        }];
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: years,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: false
                    },
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y / 10000).toFixed(1) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        stacked: true
                    },
                    y: {
                        stacked: true,
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // 累積支払額 vs 資産価値グラフ
    createAssetValueChart(canvasId, data) {
        this.destroyChart(canvasId);
        
        // データの存在確認
        if (!data || !data.sellSimulation) {
            console.warn('Invalid data for asset value chart');
            return;
        }
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        
        const ctx = canvas.getContext('2d');
        const sellData = data.sellSimulation || [];
        const years = sellData.slice(0, 30).map(d => d.year);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '累積支払額',
                    data: sellData.slice(0, 30).map(d => d.totalPayments),
                    borderColor: this.colors.danger,
                    backgroundColor: this.colors.danger + '20',
                    tension: 0.1
                }, {
                    label: '物件価値',
                    data: sellData.slice(0, 30).map(d => d.sellPrice),
                    borderColor: this.colors.primary,
                    backgroundColor: this.colors.primary + '20',
                    tension: 0.1
                }, {
                    label: '手取り額',
                    data: sellData.slice(0, 30).map(d => d.netProceeds),
                    borderColor: this.colors.secondary,
                    backgroundColor: this.colors.secondary + '20',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // 初期費用円グラフ
    createInitialCostPieChart(canvasId, costs) {
        this.destroyChart(canvasId);
        
        // データの存在確認
        if (!costs) {
            console.warn('Invalid data for initial cost pie chart');
            return;
        }
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        
        const labels = [];
        const data = [];
        const backgroundColor = [];
        const colorPalette = Object.values(this.colors);
        
        const costItems = [
            { key: 'downPayment', label: '頭金' },
            { key: 'brokerageFee', label: '仲介手数料' },
            { key: 'registrationFee', label: '登記費用' },
            { key: 'loanAdminFee', label: 'ローン事務手数料' },
            { key: 'loanGuaranteeFee', label: 'ローン保証料' },
            { key: 'fireInsurance', label: '火災保険料' },
            { key: 'acquisitionTax', label: '不動産取得税' },
            { key: 'otherInitialCosts', label: 'その他' }
        ];
        
        costItems.forEach((item, index) => {
            if (costs[item.key] && costs[item.key] > 0) {
                labels.push(item.label);
                data.push(costs[item.key]);
                backgroundColor.push(colorPalette[index % colorPalette.length]);
            }
        });
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColor
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = (context.parsed / 10000).toFixed(1);
                                const percentage = ((context.parsed / context.dataset.data.reduce((a, b) => a + b, 0)) * 100).toFixed(1);
                                return `${label}: ${value}万円 (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    // ランニング費用推移グラフ
    createRunningCostChart(canvasId, costs) {
        this.destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        const years = costs.slice(0, 20).map(d => `${d.year}年目`);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '管理費',
                    data: costs.slice(0, 20).map(d => d.managementFee),
                    borderColor: this.colors.primary,
                    tension: 0.1
                }, {
                    label: '修繕積立金',
                    data: costs.slice(0, 20).map(d => d.repairReserve),
                    borderColor: this.colors.secondary,
                    tension: 0.1
                }, {
                    label: '固定資産税',
                    data: costs.slice(0, 20).map(d => d.propertyTax),
                    borderColor: this.colors.tertiary,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y / 10000).toFixed(1) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(1) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // ローン残高推移グラフ
    createLoanBalanceChart(canvasId, schedule) {
        this.destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        const years = schedule.map(d => `${d.year}年目`);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '元金残高',
                    data: schedule.map(d => d.balance),
                    borderColor: this.colors.primary,
                    backgroundColor: this.colors.primary + '20',
                    fill: true,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return '残高: ' + (context.parsed.y / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // ローン返済内訳グラフ
    createLoanPaymentBreakdownChart(canvasId, schedule) {
        this.destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        const years = schedule.slice(0, 20).map(d => `${d.year}年目`);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: years,
                datasets: [{
                    label: '元金',
                    data: schedule.slice(0, 20).map(d => d.principal),
                    backgroundColor: this.colors.primary,
                    stack: 'stack0'
                }, {
                    label: '利息',
                    data: schedule.slice(0, 20).map(d => d.interest),
                    backgroundColor: this.colors.danger,
                    stack: 'stack0'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y / 10000).toFixed(1) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        stacked: true
                    },
                    y: {
                        stacked: true,
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // 売却タイミング分析グラフ
    createSellTimingChart(canvasId, simulation) {
        this.destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        const data = simulation.slice(0, 30);
        const years = data.map(d => `${d.year}年後`);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '実質損益',
                    data: data.map(d => d.netProfitLoss),
                    borderColor: this.colors.primary,
                    backgroundColor: this.colors.primary + '20',
                    tension: 0.1
                }, {
                    label: '賃貸との差額',
                    data: data.map(d => d.vsRent),
                    borderColor: this.colors.secondary,
                    backgroundColor: this.colors.secondary + '20',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = (context.parsed.y / 10000).toFixed(0);
                                const prefix = context.parsed.y >= 0 ? '+' : '';
                                return context.dataset.label + ': ' + prefix + value + '万円';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                const prefix = value >= 0 ? '+' : '';
                                return prefix + (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // 賃貸vs購入比較グラフ
    createRentVsBuyChart(canvasId, simulation, rentMonthly) {
        this.destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        const years = simulation.slice(0, 30).map(d => d.year);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '購入（累積支出）',
                    data: simulation.slice(0, 30).map(d => d.totalPayments),
                    borderColor: this.colors.primary,
                    backgroundColor: this.colors.primary + '20',
                    tension: 0.1
                }, {
                    label: '賃貸（累積家賃）',
                    data: simulation.slice(0, 30).map(d => d.rentTotal),
                    borderColor: this.colors.secondary,
                    backgroundColor: this.colors.secondary + '20',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // 資産価値推移グラフ
    createAssetValueTrendChart(canvasId, simulation) {
        this.destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element not found: ${canvasId}`);
            return;
        }
        const ctx = canvas.getContext('2d');
        const data = simulation.slice(0, 30);
        const years = data.map(d => d.year);
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: years,
                datasets: [{
                    label: '物件価値',
                    data: data.map(d => d.sellPrice),
                    borderColor: this.colors.primary,
                    backgroundColor: this.colors.primary + '20',
                    fill: true,
                    tension: 0.1
                }, {
                    label: 'ローン残債',
                    data: data.map(d => d.loanBalance),
                    borderColor: this.colors.danger,
                    backgroundColor: this.colors.danger + '20',
                    fill: true,
                    tension: 0.1
                }, {
                    label: '純資産（差額）',
                    data: data.map(d => d.sellPrice - d.loanBalance),
                    borderColor: this.colors.secondary,
                    borderWidth: 2,
                    fill: false,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                return (value / 10000).toFixed(0) + '万円';
                            }
                        }
                    }
                }
            }
        });
    }
    }
}

// エクスポート
window.ChartManager = ChartManager;
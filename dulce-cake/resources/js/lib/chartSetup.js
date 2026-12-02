import Chart from 'chart.js/auto';

// Ajustes globais do Chart.js para combinar com a identidade visual.
Chart.defaults.font.family = "'DM Sans Variable', system-ui, sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.color = '#7a6a63';
Chart.defaults.borderColor = '#eaded4';
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.boxWidth = 8;
Chart.defaults.plugins.tooltip.backgroundColor = '#2c221e';
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 10;
Chart.defaults.plugins.tooltip.titleFont = { weight: '600' };

export default Chart;

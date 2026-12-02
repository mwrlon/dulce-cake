import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Clock, Receipt, TrendingUp } from 'lucide-react';
import ChartCanvas from '../../components/ChartCanvas';
import { ErrorState, PageHeader, Segmented, Spinner } from '../../components/ui';
import { api } from '../../lib/api';
import { formatDate, money } from '../../lib/format';
import { STATUS } from '../../lib/statuses';

const RANGES = [
    { value: 7, label: '7 dias' },
    { value: 14, label: '14 dias' },
    { value: 30, label: '30 dias' },
];

function Kpi({ icon: Icon, label, value, to, accent }) {
    const body = (
        <div className={`card flex h-full items-start gap-4 p-5 ${to ? 'transition hover:border-strawberry hover:shadow-lg' : ''}`}>
            <span className={`grid size-11 shrink-0 place-items-center rounded-full ${accent ? 'bg-terracotta text-white' : 'bg-blush text-terracotta'}`}>
                <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
                <p className="text-sm text-caramel">{label}</p>
                <p className="mt-0.5 font-display text-3xl leading-none">{value}</p>
            </div>
        </div>
    );

    return to ? <Link to={to}>{body}</Link> : body;
}

function Panel({ title, children, className = '' }) {
    return (
        <section className={`card p-5 sm:p-6 ${className}`}>
            <h2 className="mb-4 text-xl">{title}</h2>
            {children}
        </section>
    );
}

export default function DashboardPage() {
    const [days, setDays] = useState(14);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    const load = useCallback(() => {
        setError(null);
        api.get(`/admin/dashboard?days=${days}`).then(setData).catch(setError);
    }, [days]);

    useEffect(load, [load]);

    const charts = useMemo(() => {
        if (!data) {
            return null;
        }

        const labels = data.orders_per_day.map((row) => formatDate(row.date, { day: '2-digit', month: '2-digit' }));
        const grid = { color: '#eaded4' };

        return {
            perDay: {
                data: {
                    labels,
                    datasets: [
                        { label: 'Pedidos', data: data.orders_per_day.map((r) => r.orders), backgroundColor: '#c86d51', borderRadius: 6, maxBarThickness: 28 },
                        { label: 'Cancelados', data: data.orders_per_day.map((r) => r.cancelled), backgroundColor: '#e8b4b8', borderRadius: 6, maxBarThickness: 28 },
                    ],
                },
                options: {
                    plugins: { legend: { position: 'bottom' } },
                    scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 }, grid } },
                },
            },
            revenue: {
                data: {
                    labels,
                    datasets: [
                        {
                            label: 'Faturamento',
                            data: data.orders_per_day.map((r) => r.revenue_cents / 100),
                            borderColor: '#c86d51',
                            backgroundColor: 'rgba(232, 180, 184, 0.35)',
                            fill: true,
                            tension: 0.35,
                            pointRadius: 3,
                            pointBackgroundColor: '#c86d51',
                        },
                    ],
                },
                options: {
                    plugins: {
                        legend: { display: false },
                        tooltip: { callbacks: { label: (ctx) => ` ${money(ctx.parsed.y * 100)}` } },
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 7 } },
                        y: { beginAtZero: true, grid, ticks: { callback: (value) => money(value * 100) } },
                    },
                },
            },
            status: {
                data: {
                    labels: data.status_breakdown.map((s) => s.label),
                    datasets: [
                        {
                            data: data.status_breakdown.map((s) => s.count),
                            backgroundColor: data.status_breakdown.map((s) => STATUS[s.status].color),
                            borderColor: '#ffffff',
                            borderWidth: 3,
                        },
                    ],
                },
                options: { cutout: '66%', plugins: { legend: { display: false } } },
            },
            top: {
                data: {
                    labels: data.top_products.map((p) => p.name),
                    datasets: [{ label: 'Potinhos', data: data.top_products.map((p) => p.quantity), backgroundColor: '#c86d51', borderRadius: 6, maxBarThickness: 22 }],
                },
                options: {
                    indexAxis: 'y',
                    plugins: { legend: { display: false } },
                    scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid }, y: { grid: { display: false } } },
                },
            },
        };
    }, [data]);

    if (error) {
        return <ErrorState error={error} onRetry={load} />;
    }

    if (!data) {
        return <Spinner />;
    }

    const { kpis } = data;
    const totalStatus = data.status_breakdown.reduce((sum, s) => sum + s.count, 0);

    return (
        <>
            <PageHeader
                title="Visão geral"
                action={<Segmented label="Período" value={days} onChange={setDays} options={RANGES} />}
            >
                Veja como estão as encomendas da Dulce Cake.
            </PageHeader>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Kpi icon={Receipt} label="Pedidos hoje" value={kpis.orders_today} />
                <Kpi icon={TrendingUp} label="Faturamento hoje" value={money(kpis.revenue_today_cents)} />
                <Kpi icon={Clock} label="Aguardando confirmação" value={kpis.pending_count} to="/painel/pedidos" accent={kpis.pending_count > 0} />
                <Kpi icon={ChefHat} label="Encomendas para fazer" value={kpis.to_make_count} to="/painel/encomendas" />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="card p-5">
                    <p className="text-sm text-caramel">Pedidos no período</p>
                    <p className="mt-1 font-display text-2xl">{kpis.orders_in_range}</p>
                </div>
                <div className="card p-5">
                    <p className="text-sm text-caramel">Faturamento no período</p>
                    <p className="mt-1 font-display text-2xl">{money(kpis.revenue_in_range_cents)}</p>
                </div>
                <div className="card p-5">
                    <p className="text-sm text-caramel">Ticket médio</p>
                    <p className="mt-1 font-display text-2xl">{money(kpis.average_ticket_cents)}</p>
                </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Panel title="Pedidos por dia" className="lg:col-span-2">
                    <ChartCanvas type="bar" data={charts.perDay.data} options={charts.perDay.options} label="Gráfico de barras com a quantidade de pedidos feitos em cada dia" height={280} />
                </Panel>

                <Panel title="Faturamento por dia">
                    <ChartCanvas type="line" data={charts.revenue.data} options={charts.revenue.options} label="Gráfico de linha com o faturamento de cada dia" />
                </Panel>

                <Panel title="Pedidos por status">
                    {totalStatus === 0 ? (
                        <p className="py-10 text-center text-caramel">Sem pedidos neste período.</p>
                    ) : (
                        <div className="grid items-center gap-6 sm:grid-cols-[11rem_1fr]">
                            <ChartCanvas type="doughnut" data={charts.status.data} options={charts.status.options} label="Gráfico de rosca com os pedidos por status" height={176} />
                            <ul className="space-y-2 text-sm">
                                {data.status_breakdown.map((s) => (
                                    <li key={s.status} className="flex items-center justify-between gap-3">
                                        <span className="flex items-center gap-2">
                                            <span className="size-3 rounded-full" style={{ background: STATUS[s.status].color }} aria-hidden="true" />
                                            {s.label}
                                        </span>
                                        <span className="font-semibold tabular-nums">{s.count}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </Panel>

                <Panel title="Sabores mais pedidos" className="lg:col-span-2">
                    {data.top_products.length === 0 ? (
                        <p className="py-10 text-center text-caramel">Sem vendas neste período.</p>
                    ) : (
                        <ChartCanvas type="bar" data={charts.top.data} options={charts.top.options} label="Gráfico de barras com os sabores mais pedidos" height={Math.max(180, data.top_products.length * 44)} />
                    )}
                </Panel>
            </div>
        </>
    );
}

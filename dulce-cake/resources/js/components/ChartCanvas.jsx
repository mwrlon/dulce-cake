import { useEffect, useRef } from 'react';
import Chart from '../lib/chartSetup';

/**
 * Envolve o Chart.js. "data" e "options" devem vir memorizados (useMemo)
 * pelo componente que usa, para o gráfico só ser recriado quando mudarem.
 */
export default function ChartCanvas({ type, data, options, label, height = 260 }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const chart = new Chart(canvasRef.current, {
            type,
            data,
            options: { responsive: true, maintainAspectRatio: false, ...options },
        });

        return () => chart.destroy();
    }, [type, data, options]);

    return (
        <div className="relative w-full" style={{ height }}>
            <canvas ref={canvasRef} role="img" aria-label={label} />
        </div>
    );
}

import { Link } from 'react-router-dom';
import cupcakeSvg from '../assets/cupcake.svg?raw';

/** Cupcake em traço (extraído da logo). Usa currentColor. */
export function CupcakeIcon({ className = 'size-8' }) {
    // O SVG vem de um arquivo do próprio projeto (resources/js/assets), não de dados do usuário.
    return <span className={`inline-block ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: cupcakeSvg }} />;
}

/** Cupcake + "Dulce" em script + "CAKE" espaçado, como na logo. */
export default function Logo({ to = '/', stacked = false, className = '' }) {
    const content = (
        <span className={`inline-flex items-center gap-2 ${stacked ? 'flex-col' : ''} ${className}`}>
            <CupcakeIcon className={stacked ? 'size-14 text-terracotta' : 'size-9 text-terracotta [&>svg]:h-full [&>svg]:w-full'} />
            <span className={`flex ${stacked ? 'flex-col items-center' : 'flex-col items-start'} leading-none`}>
                <span className="font-script wordmark-gradient pb-0.5 text-[1.75rem] font-semibold">Dulce</span>
                <span className="-mt-0.5 pl-1 text-[0.65rem] font-semibold tracking-[0.42em] text-caramel">CAKE</span>
            </span>
        </span>
    );

    if (!to) {
        return content;
    }

    return (
        <Link to={to} aria-label="Dulce Cake, página inicial" className="inline-flex rounded-lg">
            {content}
        </Link>
    );
}

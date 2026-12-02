import { useId } from 'react';

// Potinho ilustrado: cada sabor ganha cores próprias, então o cardápio fica
// bonito mesmo antes de a confeitaria cadastrar fotos reais.
// [massa, recheio, topo, detalhe]
const PALETTES = {
    morango: ['#f4cfd0', '#fff5ef', '#e8a2ab', '#c4505f'],
    chocolate: ['#6e4b3b', '#a7745a', '#f3e3d2', '#3d2a22'],
    doce: ['#f1c391', '#fff0dc', '#d99557', '#8a5a33'],
    velvet: ['#d4545a', '#fff4ee', '#b3393f', '#f7d9d9'],
    citrico: ['#f6e49a', '#fffbe6', '#f1d56a', '#c9a93a'],
    cenoura: ['#efb985', '#7a4b35', '#d98a4e', '#5e3a29'],
    baunilha: ['#f6e6cf', '#fffaf2', '#e8c9a0', '#c86d51'],
};

const RULES = [
    [/red velvet|velvet/, 'velvet'],
    [/chocolate|brigadeiro|prestigio|nutella|cacau/, 'chocolate'],
    [/morango|ninho|frutas vermelhas|framboesa|cereja/, 'morango'],
    [/limao|maracuja|abacaxi|laranja|manga|banana/, 'citrico'],
    [/cenoura/, 'cenoura'],
    [/doce de leite|churros|nozes|cafe|caramelo|paçoca|pacoca|amendoim/, 'doce'],
];

function pickPalette(name = '') {
    const text = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '');

    const match = RULES.find(([pattern]) => pattern.test(text));

    if (match) {
        return PALETTES[match[1]];
    }

    const keys = Object.keys(PALETTES);
    const hash = [...text].reduce((sum, char) => sum + char.charCodeAt(0), 0);

    return PALETTES[keys[hash % keys.length]];
}

export default function JarArt({ name, className = '' }) {
    const clipId = useId();
    const [dough, filling, top, accent] = pickPalette(name);

    return (
        <svg viewBox="0 0 120 150" className={className} aria-hidden="true" focusable="false">
            <defs>
                <clipPath id={clipId}>
                    <path d="M27 36 H93 C95 36 96 37 96 39 L95 120 C95 130 90 136 80 136 H40 C30 136 25 130 25 120 L24 39 C24 37 25 36 27 36 Z" />
                </clipPath>
            </defs>

            {/* sombra de apoio */}
            <ellipse cx="60" cy="141" rx="34" ry="4.5" fill="#2c221e" opacity="0.08" />

            {/* camadas */}
            <g clipPath={`url(#${clipId})`}>
                <rect x="20" y="36" width="80" height="100" fill="#fffaf5" />
                <rect x="20" y="44" width="80" height="22" fill={dough} />
                <rect x="20" y="66" width="80" height="14" fill={filling} />
                <rect x="20" y="80" width="80" height="22" fill={dough} />
                <rect x="20" y="102" width="80" height="12" fill={filling} />
                <rect x="20" y="114" width="80" height="24" fill={dough} />
                {/* pontinhos de recheio na massa */}
                <circle cx="38" cy="55" r="2" fill={accent} opacity="0.35" />
                <circle cx="70" cy="52" r="1.6" fill={accent} opacity="0.35" />
                <circle cx="84" cy="92" r="2" fill={accent} opacity="0.35" />
                <circle cx="44" cy="124" r="2" fill={accent} opacity="0.35" />
                <circle cx="76" cy="128" r="1.6" fill={accent} opacity="0.35" />
            </g>

            {/* chantilly / cobertura */}
            <path
                d="M30 44 C28 34 36 30 42 33 C45 25 56 24 60 30 C65 24 76 25 79 33 C86 30 93 35 90 44 C80 47 40 47 30 44 Z"
                fill={top}
            />
            <circle cx="60" cy="23" r="5.5" fill={accent} />
            <path d="M60 18 C60 13 63 10 67 9" stroke={accent} strokeWidth="1.8" strokeLinecap="round" fill="none" />

            {/* contorno do pote */}
            <path
                d="M27 36 H93 C95 36 96 37 96 39 L95 120 C95 130 90 136 80 136 H40 C30 136 25 130 25 120 L24 39 C24 37 25 36 27 36 Z"
                fill="none"
                stroke="#2c221e"
                strokeOpacity="0.55"
                strokeWidth="1.8"
                strokeLinejoin="round"
            />
            {/* brilho do vidro */}
            <path d="M32 52 L32.6 112" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

            {/* tampa */}
            <rect x="24" y="33" width="72" height="7" rx="3.5" fill="#c86d51" />
            <rect x="24" y="33" width="72" height="7" rx="3.5" fill="none" stroke="#2c221e" strokeOpacity="0.35" strokeWidth="1.2" />
        </svg>
    );
}

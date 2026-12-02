import { Link } from 'react-router-dom';
import { CalendarDays, Truck, UtensilsCrossed } from 'lucide-react';
import JarArt from '../components/JarArt';
import ProductCard from '../components/ProductCard';
import { CupcakeIcon } from '../components/Logo';
import { Spinner } from '../components/ui';
import { useShop } from '../context/ShopContext';
import { plural } from '../lib/format';

const steps = [
    { icon: UtensilsCrossed, title: 'Escolha os sabores', text: 'Monte o pedido com quantos potinhos quiser, de um ou de vários sabores.' },
    { icon: CalendarDays, title: 'Marque o dia', text: 'Cada encomenda é feita para a data que você escolher, com preparo fresquinho.' },
    { icon: Truck, title: 'Receba ou retire', text: 'Entregamos no seu bairro ou você retira com a gente, sem taxa.' },
];

export default function HomePage() {
    const { shop, products, loading } = useShop();
    const featured = products.slice(0, 4);

    return (
        <>
            <section className="container-page grid items-center gap-10 py-12 md:grid-cols-[1.1fr_0.9fr] md:py-20">
                <div>
                    <h1 className="text-[2.6rem] leading-[1.08] sm:text-6xl">
                        Bolos de pote feitos à mão, para o dia que você escolher
                    </h1>
                    <p className="mt-6 max-w-lg text-lg leading-relaxed text-caramel">
                        Camadas de massa fofinha e recheio cremoso, preparadas sob encomenda. Você escolhe os sabores, marca a data e a gente leva até você.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link to="/cardapio" className="btn btn-primary px-7 py-3 text-base">
                            Ver cardápio
                        </Link>
                        <a href="#como-funciona" className="btn btn-ghost px-5 py-3 text-base">
                            Como funciona
                        </a>
                    </div>

                    {shop && (
                        <ul className="mt-9 flex flex-col gap-2 text-sm text-caramel">
                            <li className="flex items-center gap-2">
                                <CalendarDays className="size-4 text-terracotta" aria-hidden="true" />
                                Encomendas com {plural(shop.min_lead_days, 'dia', 'dias')} de antecedência
                            </li>
                            <li className="flex items-center gap-2">
                                <Truck className="size-4 text-terracotta" aria-hidden="true" />
                                Entrega por bairro ou retirada
                            </li>
                        </ul>
                    )}
                </div>

                <div className="relative mx-auto aspect-square w-full max-w-md" aria-hidden="true">
                    <div className="absolute inset-[6%] rounded-full bg-blush" />
                    <div className="absolute inset-0 flex items-center justify-center px-[5%]">
                        <div className="hero-jar -mr-[3%] w-[34%] translate-y-[8%]" style={{ '--tilt': '-4deg', animationDelay: '0.1s' }}>
                            <JarArt name="Ninho com Morango" className="w-full" />
                        </div>
                        <div className="hero-jar relative z-10 w-[40%] -translate-y-[7%]" style={{ '--tilt': '0deg', animationDelay: '0.25s' }}>
                            <JarArt name="Brigadeiro" className="w-full" />
                        </div>
                        <div className="hero-jar -ml-[3%] w-[34%] translate-y-[8%]" style={{ '--tilt': '4deg', animationDelay: '0.4s' }}>
                            <JarArt name="Red Velvet" className="w-full" />
                        </div>
                    </div>
                </div>
            </section>

            <section id="como-funciona" className="border-y border-line bg-vanilla/70 py-16">
                <div className="container-page">
                    <h2 className="max-w-md text-3xl sm:text-4xl">Do pedido à sua mesa em três passos</h2>

                    <ol className="mt-10 grid gap-8 sm:grid-cols-3">
                        {steps.map(({ icon: Icon, title, text }, index) => (
                            <li key={title} className="flex gap-4 sm:flex-col">
                                <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-blush text-terracotta">
                                    <Icon className="size-5" aria-hidden="true" />
                                    <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-terracotta text-[0.7rem] font-bold text-white">
                                        {index + 1}
                                    </span>
                                </span>
                                <div>
                                    <h3 className="text-xl">{title}</h3>
                                    <p className="mt-1.5 text-caramel">{text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="container-page py-16">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                    <h2 className="text-3xl sm:text-4xl">Sabores para começar</h2>
                    <Link to="/cardapio" className="font-semibold text-terracotta-deep hover:underline">
                        Ver o cardápio completo
                    </Link>
                </div>

                {loading ? (
                    <Spinner />
                ) : featured.length === 0 ? (
                    <p className="text-caramel">O cardápio está sendo preparado. Volte em breve!</p>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {featured.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </section>

            <section className="container-page">
                <div className="flex flex-col items-center gap-5 rounded-3xl bg-blush px-6 py-12 text-center">
                    <CupcakeIcon className="size-14 text-terracotta [&>svg]:size-full" />
                    <h2 className="max-w-lg text-3xl">Tem festa chegando? Encomende com antecedência</h2>
                    <p className="max-w-md text-caramel">
                        Para aniversários, chás e lembrancinhas, faça o pedido com alguns dias de folga e deixe o doce com a gente.
                    </p>
                    <Link to="/cardapio" className="btn btn-primary px-7 py-3 text-base">
                        Fazer minha encomenda
                    </Link>
                </div>
            </section>
        </>
    );
}

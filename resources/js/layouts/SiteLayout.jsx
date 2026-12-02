import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, MessageCircle, ShoppingBag, Store, UserRound, X } from 'lucide-react';
import Logo, { CupcakeIcon } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useShop } from '../context/ShopContext';
import { whatsappLink } from '../lib/format';

function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return null;
}

const navClass = ({ isActive }) =>
    `rounded-full px-3.5 py-2 text-[0.95rem] font-medium transition ${
        isActive ? 'bg-blush text-cocoa' : 'text-caramel hover:text-cocoa'
    }`;

function Header() {
    const { user, isOwner, logout } = useAuth();
    const cart = useCart();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);

    useEffect(() => setOpen(false), [pathname]);

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    return (
        <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/90 backdrop-blur">
            <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
                <Logo />

                <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
                    <NavLink to="/cardapio" className={navClass}>
                        Cardápio
                    </NavLink>
                    {user && !isOwner && (
                        <NavLink to="/meus-pedidos" className={navClass}>
                            Meus pedidos
                        </NavLink>
                    )}
                    {isOwner && (
                        <NavLink to="/painel" className={navClass}>
                            Painel
                        </NavLink>
                    )}
                </nav>

                <div className="flex items-center gap-1.5">
                    <Link
                        to="/carrinho"
                        aria-label={`Meu pedido, ${cart.count} ${cart.count === 1 ? 'item' : 'itens'}`}
                        className="relative grid size-11 place-items-center rounded-full text-cocoa transition hover:bg-blush"
                    >
                        <ShoppingBag className="size-5" aria-hidden="true" />
                        {cart.count > 0 && (
                            <span className="absolute top-0.5 right-0.5 grid min-w-5 place-items-center rounded-full bg-terracotta px-1 text-[0.7rem] font-bold text-white">
                                {cart.count}
                            </span>
                        )}
                    </Link>

                    <div className="hidden items-center gap-1.5 md:flex">
                        {user ? (
                            <>
                                <Link to="/conta" className="btn btn-ghost btn-sm">
                                    <UserRound className="size-4" aria-hidden="true" />
                                    {user.name.split(' ')[0]}
                                </Link>
                                <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm">
                                    <LogOut className="size-4" aria-hidden="true" />
                                    Sair
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/entrar" className="btn btn-ghost btn-sm">
                                    Entrar
                                </Link>
                                <Link to="/cadastro" className="btn btn-primary btn-sm">
                                    Criar conta
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setOpen((value) => !value)}
                        aria-expanded={open}
                        aria-controls="menu-mobile"
                        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
                        className="grid size-11 cursor-pointer place-items-center rounded-full text-cocoa hover:bg-blush md:hidden"
                    >
                        {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {open && (
                <nav id="menu-mobile" aria-label="Menu" className="border-t border-line bg-cream px-4 py-3 md:hidden">
                    <div className="flex flex-col gap-1">
                        <NavLink to="/cardapio" className={navClass}>
                            Cardápio
                        </NavLink>
                        {user && !isOwner && (
                            <NavLink to="/meus-pedidos" className={navClass}>
                                Meus pedidos
                            </NavLink>
                        )}
                        {isOwner && (
                            <NavLink to="/painel" className={navClass}>
                                Painel
                            </NavLink>
                        )}
                        {user ? (
                            <>
                                <NavLink to="/conta" className={navClass}>
                                    Minha conta
                                </NavLink>
                                <button type="button" onClick={handleLogout} className="px-3.5 py-2 text-left font-medium text-caramel">
                                    Sair
                                </button>
                            </>
                        ) : (
                            <div className="mt-2 flex gap-2">
                                <Link to="/entrar" className="btn btn-secondary flex-1">
                                    Entrar
                                </Link>
                                <Link to="/cadastro" className="btn btn-primary flex-1">
                                    Criar conta
                                </Link>
                            </div>
                        )}
                    </div>
                </nav>
            )}
        </header>
    );
}

function Footer() {
    const { shop } = useShop();
    const link = whatsappLink(shop?.whatsapp, 'Olá! Vim pelo site da Dulce Cake.');

    return (
        <footer className="mt-20 border-t border-line bg-vanilla/60">
            <div className="container-page flex flex-col items-start justify-between gap-8 py-10 sm:flex-row sm:items-center">
                <div>
                    <Logo />
                    <p className="mt-3 max-w-xs text-sm text-caramel">
                        Bolos de pote artesanais, feitos sob encomenda com ingredientes de verdade.
                    </p>
                </div>

                <div className="flex flex-col gap-2 text-sm text-caramel sm:items-end">
                    {shop?.pickup_address && (
                        <p className="flex items-center gap-2">
                            <Store className="size-4 text-terracotta" aria-hidden="true" />
                            Retirada: {shop.pickup_address}
                        </p>
                    )}
                    {link && (
                        <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 font-medium text-terracotta-deep hover:underline"
                        >
                            <MessageCircle className="size-4" aria-hidden="true" />
                            Fale com a gente no WhatsApp
                        </a>
                    )}
                    <p>&copy; {new Date().getFullYear()} Dulce Cake</p>
                </div>
            </div>
        </footer>
    );
}

export default function SiteLayout() {
    const { shop } = useShop();

    return (
        <div className="flex min-h-dvh flex-col">
            <ScrollToTop />
            <a
                href="#conteudo"
                className="sr-only rounded-full bg-terracotta px-4 py-2 font-semibold text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
            >
                Pular para o conteúdo
            </a>

            {shop && !shop.is_open && (
                <div role="status" className="flex items-center justify-center gap-2 bg-cocoa px-4 py-2 text-center text-sm text-cream">
                    <CupcakeIcon className="size-4 shrink-0 [&>svg]:size-full" />
                    No momento não estamos recebendo encomendas. Volte em breve!
                </div>
            )}

            <Header />
            <main id="conteudo" className="flex-1">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}

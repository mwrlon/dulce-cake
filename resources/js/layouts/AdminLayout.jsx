import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CakeSlice, ChefHat, ExternalLink, LayoutDashboard, LogOut, ReceiptText, Settings, Truck } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const items = [
    { to: '/painel', label: 'Visão geral', icon: LayoutDashboard, end: true },
    { to: '/painel/encomendas', label: 'Para fazer', icon: ChefHat },
    { to: '/painel/pedidos', label: 'Pedidos', icon: ReceiptText },
    { to: '/painel/cardapio', label: 'Cardápio', icon: CakeSlice },
    { to: '/painel/entregas', label: 'Entregas', icon: Truck },
    { to: '/painel/configuracoes', label: 'Configurações', icon: Settings },
];

const linkClass = ({ isActive }) =>
    `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[0.95rem] font-medium transition ${
        isActive ? 'bg-terracotta text-white' : 'text-caramel hover:bg-blush hover:text-cocoa'
    }`;

export default function AdminLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    return (
        <div className="min-h-dvh md:grid md:grid-cols-[15.5rem_1fr]">
            <aside className="border-b border-line bg-vanilla md:sticky md:top-0 md:h-dvh md:border-r md:border-b-0">
                <div className="flex h-full flex-col gap-2 p-3 md:p-4">
                    <div className="flex items-center justify-between px-1 md:mb-4 md:px-2 md:pt-2">
                        <Logo to="/painel" />
                        <button type="button" onClick={handleLogout} aria-label="Sair" className="grid size-10 cursor-pointer place-items-center rounded-full text-caramel hover:bg-blush md:hidden">
                            <LogOut className="size-5" aria-hidden="true" />
                        </button>
                    </div>

                    <nav aria-label="Painel" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 md:flex-col md:overflow-visible md:pb-0">
                        {items.map(({ to, label, icon: Icon, end }) => (
                            <NavLink key={to} to={to} end={end} className={linkClass}>
                                <Icon className="size-[1.1rem]" aria-hidden="true" />
                                {label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="mt-auto hidden flex-col gap-1 border-t border-line pt-4 md:flex">
                        <p className="truncate px-3.5 text-sm text-caramel">{user?.email}</p>
                        <NavLink to="/cardapio" className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[0.95rem] font-medium text-caramel hover:bg-blush hover:text-cocoa">
                            <ExternalLink className="size-[1.1rem]" aria-hidden="true" />
                            Ver o site
                        </NavLink>
                        <button type="button" onClick={handleLogout} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[0.95rem] font-medium text-caramel hover:bg-blush hover:text-cocoa">
                            <LogOut className="size-[1.1rem]" aria-hidden="true" />
                            Sair
                        </button>
                    </div>
                </div>
            </aside>

            <main id="conteudo" className="min-w-0 px-4 py-8 sm:px-8 md:py-10">
                <div className="mx-auto max-w-6xl">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

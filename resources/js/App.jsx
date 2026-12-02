import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ShopProvider } from './context/ShopContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { RequireAuth, RequireOwner } from './components/Guards';
import { Spinner } from './components/ui';
import SiteLayout from './layouts/SiteLayout';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import CartPage from './pages/CartPage';
import AuthPage from './pages/AuthPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderPage from './pages/OrderPage';
import MyOrdersPage from './pages/MyOrdersPage';
import AccountPage from './pages/AccountPage';
import NotFoundPage from './pages/NotFoundPage';

// O painel (e o Chart.js) só é baixado por quem entra nele.
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/DashboardPage'));
const AdminProduction = lazy(() => import('./pages/admin/ProductionPage'));
const AdminOrders = lazy(() => import('./pages/admin/OrdersPage'));
const AdminProducts = lazy(() => import('./pages/admin/ProductsPage'));
const AdminNeighborhoods = lazy(() => import('./pages/admin/NeighborhoodsPage'));
const AdminSettings = lazy(() => import('./pages/admin/SettingsPage'));

export default function App() {
    return (
        <BrowserRouter>
            <ToastProvider>
                <AuthProvider>
                    <ShopProvider>
                        <CartProvider>
                            <Suspense fallback={<Spinner />}>
                                <Routes>
                                    <Route element={<SiteLayout />}>
                                        <Route index element={<HomePage />} />
                                        <Route path="cardapio" element={<MenuPage />} />
                                        <Route path="carrinho" element={<CartPage />} />
                                        <Route path="entrar" element={<AuthPage mode="login" />} />
                                        <Route path="cadastro" element={<AuthPage mode="register" />} />
                                        <Route path="finalizar" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
                                        <Route path="pedido/:code" element={<RequireAuth><OrderPage /></RequireAuth>} />
                                        <Route path="meus-pedidos" element={<RequireAuth><MyOrdersPage /></RequireAuth>} />
                                        <Route path="conta" element={<RequireAuth><AccountPage /></RequireAuth>} />
                                        <Route path="*" element={<NotFoundPage />} />
                                    </Route>

                                    <Route path="painel" element={<RequireOwner><AdminLayout /></RequireOwner>}>
                                        <Route index element={<AdminDashboard />} />
                                        <Route path="encomendas" element={<AdminProduction />} />
                                        <Route path="pedidos" element={<AdminOrders />} />
                                        <Route path="cardapio" element={<AdminProducts />} />
                                        <Route path="entregas" element={<AdminNeighborhoods />} />
                                        <Route path="configuracoes" element={<AdminSettings />} />
                                        <Route path="*" element={<Navigate to="/painel" replace />} />
                                    </Route>
                                </Routes>
                            </Suspense>
                        </CartProvider>
                    </ShopProvider>
                </AuthProvider>
            </ToastProvider>
        </BrowserRouter>
    );
}

import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminMenuPage from './pages/AdminMenuPage.jsx';
import AdminOrdersPage from './pages/AdminOrdersPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import MyOrdersPage from './pages/MyOrdersPage.jsx';

export default function App() {
  // The cart is { menuItemId: quantity }. It lives here, above the pages, so it
  // is still there when a visitor goes to log in and comes back.
  const [cart, setCart] = useState({});

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<MenuPage cart={cart} setCart={setCart} />} />
        <Route path="login" element={<AuthPage key="login" mode="login" />} />
        <Route path="signup" element={<AuthPage key="signup" mode="signup" />} />

        <Route element={<ProtectedRoute />}>
          <Route path="orders" element={<MyOrdersPage />} />
        </Route>

        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="admin/orders" element={<AdminOrdersPage />} />
          <Route path="admin/menu" element={<AdminMenuPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

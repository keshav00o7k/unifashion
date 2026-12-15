import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import CartDrawer from './components/CartDrawer';
import Footer from './components/Footer';
import AnalyticsTracker from './components/AnalyticsTracker';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import GenderCategoriesPage from './pages/GenderCategoriesPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderStatusPage from './pages/OrderStatusPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <AnalyticsTracker />
        <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111111]">
          <Navbar />
          <CartDrawer />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<CatalogPage />} />
              <Route path="/men" element={<GenderCategoriesPage gender="Men" />} />
              <Route path="/women" element={<GenderCategoriesPage gender="Women" />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-status" element={<OrderStatusPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </CartProvider>
  );
}


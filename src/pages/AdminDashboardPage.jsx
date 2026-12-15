import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  ShoppingCart,
  QrCode,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  LogOut,
  Upload,
  Star,
  X,
  Search,
  BarChart3,
  RefreshCw,
} from 'lucide-react';
import { apiFetch, formatINR } from '../api';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const ORDER_STATUSES = ['Pending', 'Payment Verified', 'Processing', 'Shipped', 'Delivered'];

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [toast, setToast] = useState('');

  // Products state
  const [products, setProducts] = useState([]);
  const [prodPage, setProdPage] = useState(1);
  const [prodTotalPages, setProdTotalPages] = useState(1);
  const [prodSearch, setProdSearch] = useState('');
  const [prodGender, setProdGender] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderSearch, setOrderSearch] = useState('');

  // Settings state
  const [settings, setSettings] = useState({ upi_id: '', merchant_name: '', upi_qr_url: '' });
  const [qrFile, setQrFile] = useState(null);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    apiFetch('/api/admin/me')
      .then((res) => setAdmin(res.admin))
      .catch(() => navigate('/admin/login'));
  }, [navigate]);

  const loadStats = () => {
    apiFetch('/api/admin/stats').then(setStats).catch(() => {});
  };

  const loadProducts = () => {
    const params = new URLSearchParams({
      page: String(prodPage),
      limit: '20',
      search: prodSearch,
      gender: prodGender,
    });
    apiFetch(`/api/admin/products?${params.toString()}`)
      .then((res) => {
        setProducts(res.products || []);
        setProdTotalPages(res.pagination?.totalPages || 1);
      })
      .catch(() => {});
  };

  const loadOrders = () => {
    const params = new URLSearchParams({
      status: orderStatusFilter,
      search: orderSearch,
    });
    apiFetch(`/api/admin/orders?${params.toString()}`)
      .then((res) => setOrders(res.orders || []))
      .catch(() => {});
  };

  const loadSettings = () => {
    apiFetch('/api/admin/settings')
      .then((res) => setSettings(res.settings || {}))
      .catch(() => {});
  };

  const loadAnalytics = () => {
    setAnalyticsLoading(true);
    apiFetch('/api/admin/analytics')
      .then(setAnalytics)
      .catch(() => {})
      .finally(() => setAnalyticsLoading(false));
  };

  useEffect(() => {
    if (!admin) return;
    loadStats();
    loadSettings();
    loadAnalytics();
  }, [admin]);

  useEffect(() => {
    if (!admin) return;
    loadProducts();
  }, [admin, prodPage, prodSearch, prodGender]);

  useEffect(() => {
    if (!admin) return;
    loadOrders();
  }, [admin, orderStatusFilter, orderSearch]);

  const handleLogout = async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' });
    navigate('/admin/login');
  };

  const handleVerifyPayment = async (orderId) => {
    try {
      await apiFetch(`/api/admin/orders/${orderId}/verify-payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: 'UPI payment verified via bank statement' }),
      });
      showToast(`Payment verified for ${orderId}`);
      loadOrders();
      loadStats();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      showToast(`Order ${orderId} updated to ${status}`);
      loadOrders();
      loadStats();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      showToast(`Deleted "${name}"`);
      loadProducts();
      loadStats();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('upiId', settings.upi_id || '');
      fd.append('merchantName', settings.merchant_name || '');
      if (qrFile) fd.append('qrImage', qrFile);

      const res = await fetch('/api/admin/settings/upi', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update settings');
      setSettings(data.settings);
      setQrFile(null);
      showToast('UPI QR & Store Settings updated');
    } catch (err) {
      showToast(err.message);
    }
  };

  if (!admin) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7E3DA] pb-5">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova Operations</p>
          <h1 className="font-editorial text-3xl sm:text-4xl">Admin Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#5A5854]">{admin.email}</span>
          <button
            onClick={handleLogout}
            className="px-4 py-2 border border-[#D8D2C7] bg-white text-xs uppercase tracking-wider hover:border-[#111111] inline-flex items-center gap-1.5"
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#111111] text-[#FAF9F6] px-5 py-3 text-xs tracking-wide shadow-lg">
          {toast}
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white border border-[#E7E3DA] p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Total Products</p>
            <p className="text-2xl font-semibold mt-1">{stats.totalProducts}</p>
          </div>
          <div className="bg-white border border-[#E7E3DA] p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Product Photos</p>
            <p className="text-2xl font-semibold mt-1">{stats.totalImages}</p>
          </div>
          <div className="bg-white border border-[#E7E3DA] p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Total Orders</p>
            <p className="text-2xl font-semibold mt-1">{stats.totalOrders}</p>
          </div>
          <div className="bg-white border border-[#E7E3DA] p-4">
            <p className="text-[10px] uppercase tracking-widest text-amber-700">Pending Verification</p>
            <p className="text-2xl font-semibold mt-1 text-amber-800">{stats.pendingOrders}</p>
          </div>
          <div className="bg-white border border-[#E7E3DA] p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Verified Revenue</p>
            <p className="text-2xl font-semibold mt-1">{formatINR(stats.verifiedRevenue)}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E7E3DA]">
        <button
          onClick={() => setTab('orders')}
          className={`px-5 py-3 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 border-b-2 ${
            tab === 'orders' ? 'border-[#111111] font-semibold text-[#111111]' : 'border-transparent text-[#5A5854]'
          }`}
        >
          <ShoppingCart size={14} /> Orders &amp; Verification
        </button>
        <button
          onClick={() => setTab('products')}
          className={`px-5 py-3 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 border-b-2 ${
            tab === 'products' ? 'border-[#111111] font-semibold text-[#111111]' : 'border-transparent text-[#5A5854]'
          }`}
        >
          <Package size={14} /> Products &amp; Photos
        </button>
        <button
          onClick={() => setTab('settings')}
          className={`px-5 py-3 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 border-b-2 ${
            tab === 'settings' ? 'border-[#111111] font-semibold text-[#111111]' : 'border-transparent text-[#5A5854]'
          }`}
        >
          <QrCode size={14} /> UPI QR Settings
        </button>
        <button
          onClick={() => {
            setTab('analytics');
            loadAnalytics();
          }}
          className={`px-5 py-3 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 border-b-2 ${
            tab === 'analytics' ? 'border-[#111111] font-semibold text-[#111111]' : 'border-transparent text-[#5A5854]'
          }`}
        >
          <BarChart3 size={14} /> Analytics
        </button>
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8A82]" />
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search Order ID, Name, Mobile, UTR..."
                  className="pl-9 pr-3 py-2 text-xs bg-white border border-[#D8D2C7] w-64 outline-none"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-[#D8D2C7] outline-none"
              >
                <option value="">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="bg-white border border-[#E7E3DA] p-12 text-center text-xs text-[#5A5854]">
              No orders found.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((o) => (
                <div key={o.order_id} className="bg-white border border-[#E7E3DA] p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E3DA] pb-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-sm">{o.order_id}</span>
                        <span
                          className={`px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-medium ${
                            o.payment_verified
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                          }`}
                        >
                          {o.payment_verified ? 'Payment Verified' : 'Unverified / Pending'}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A5854] mt-1">
                        UPI Ref (UTR): <span className="font-mono font-semibold text-[#111111]">{o.upi_transaction_id}</span> · Total:{' '}
                        <span className="font-semibold text-[#111111]">{formatINR(o.total_amount)}</span>
                      </p>
                      {o.payment_proof_url && (
                        <a
                          href={o.payment_proof_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block text-[11px] text-[#7A613E] underline mt-1"
                        >
                          View Uploaded Payment Screenshot
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!o.payment_verified && (
                        <button
                          onClick={() => handleVerifyPayment(o.order_id)}
                          className="px-4 py-2 bg-emerald-700 text-white text-xs uppercase tracking-wider hover:bg-emerald-800 inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 size={14} /> Verify UPI Payment
                        </button>
                      )}
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.order_id, e.target.value)}
                        className="px-3 py-2 text-xs border border-[#D8D2C7] bg-[#FAF9F6] outline-none"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s} disabled={s !== 'Pending' && !o.payment_verified}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="uppercase tracking-wider text-[#8E8A82]">Customer &amp; Delivery Address</p>
                      <p className="font-semibold text-[#111111]">
                        {o.full_name} · {o.mobile_number}
                      </p>
                      <p className="text-[#5A5854]">
                        {o.house_number}, {o.full_address}
                      </p>
                      <p className="text-[#5A5854]">
                        {o.city}, {o.state} — {o.pin_code} (Landmark: {o.landmark})
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="uppercase tracking-wider text-[#8E8A82]">Ordered Items</p>
                      {o.items.map((item) => (
                        <p key={item.id} className="text-[#111111]">
                          {item.product_name} · Size {item.size} × {item.quantity} ({formatINR(item.unit_price)})
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8A82]" />
                <input
                  value={prodSearch}
                  onChange={(e) => {
                    setProdSearch(e.target.value);
                    setProdPage(1);
                  }}
                  placeholder="Search SKU, name, category..."
                  className="pl-9 pr-3 py-2 text-xs bg-white border border-[#D8D2C7] w-64 outline-none"
                />
              </div>
              <select
                value={prodGender}
                onChange={(e) => {
                  setProdGender(e.target.value);
                  setProdPage(1);
                }}
                className="px-3 py-2 text-xs bg-white border border-[#D8D2C7] outline-none"
              >
                <option value="">All Genders</option>
                <option value="Men">Men</option>
                <option value="Women">Women</option>
              </select>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="px-5 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 hover:bg-[#2A2A2A]"
            >
              <Plus size={14} /> Add Product &amp; Photos
            </button>
          </div>

          <div className="bg-white border border-[#E7E3DA] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E7E3DA] text-[10px] uppercase tracking-wider text-[#5A5854]">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Gender / Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Photos</th>
                  <th className="p-3">Stock (S–XXL)</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3DA]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]/60">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.primaryImage}
                          alt={p.name}
                          className="w-10 h-12 object-cover border border-[#E7E3DA] bg-[#EFECE6]"
                        />
                        <div>
                          <p className="font-medium text-[#111111]">{p.name}</p>
                          <p className="text-[10px] text-[#8E8A82] font-mono">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="font-medium">{p.gender}</span> · {p.category}
                    </td>
                    <td className="p-3 font-semibold">{formatINR(p.price)}</td>
                    <td className="p-3">{p.images?.length || 0} photos</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {(p.sizes || []).map((s) => (
                          <span
                            key={s.size}
                            className="px-1.5 py-0.5 bg-[#FAF9F6] border border-[#E7E3DA] text-[10px]"
                          >
                            {s.size}:{s.stock}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => setEditingProduct(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#D8D2C7] hover:border-[#111111]"
                      >
                        <Edit3 size={12} /> Edit / Photos
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {prodTotalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              <button
                disabled={prodPage <= 1}
                onClick={() => setProdPage((p) => p - 1)}
                className="px-4 py-1.5 text-xs border border-[#D8D2C7] bg-white disabled:opacity-40"
              >
                Prev
              </button>
              <span className="px-3 py-1.5 text-xs text-[#5A5854]">
                Page {prodPage} of {prodTotalPages}
              </span>
              <button
                disabled={prodPage >= prodTotalPages}
                onClick={() => setProdPage((p) => p + 1)}
                className="px-4 py-1.5 text-xs border border-[#D8D2C7] bg-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* ANALYTICS TAB */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl">First-Party Storefront Analytics</h2>
              <p className="text-xs text-[#5A5854]">
                Private visitor, click, and checkout funnel tracking stored in your own database (no third-party trackers).
              </p>
            </div>
            <button
              onClick={loadAnalytics}
              disabled={analyticsLoading}
              className="px-4 py-2 border border-[#D8D2C7] bg-white text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:border-[#111111]"
            >
              <RefreshCw size={13} className={analyticsLoading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {analytics && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-white border border-[#E7E3DA] p-4">
                  <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Visitors Today</p>
                  <p className="text-2xl font-semibold mt-1">{analytics.summary.uniqueVisitorsToday}</p>
                </div>
                <div className="bg-white border border-[#E7E3DA] p-4">
                  <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Total Visitors</p>
                  <p className="text-2xl font-semibold mt-1">{analytics.summary.uniqueVisitorsAll}</p>
                </div>
                <div className="bg-white border border-[#E7E3DA] p-4">
                  <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Views Today</p>
                  <p className="text-2xl font-semibold mt-1">{analytics.summary.pageViewsToday}</p>
                </div>
                <div className="bg-white border border-[#E7E3DA] p-4">
                  <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Total Page Views</p>
                  <p className="text-2xl font-semibold mt-1">{analytics.summary.pageViewsAll}</p>
                </div>
                <div className="bg-white border border-[#E7E3DA] p-4">
                  <p className="text-[10px] uppercase tracking-widest text-[#8E8A82]">Total Clicks</p>
                  <p className="text-2xl font-semibold mt-1">{analytics.summary.totalClicks}</p>
                </div>
              </div>

              {/* Conversion Funnel */}
              <div className="bg-white border border-[#E7E3DA] p-6 space-y-3">
                <h3 className="font-editorial text-xl">Visitor Conversion Funnel</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                  {[
                    ['Visited Site', analytics.funnel.visitors],
                    ['Viewed Product', analytics.funnel.productViews],
                    ['Added to Bag', analytics.funnel.addToCartClicks],
                    ['Reached Checkout', analytics.funnel.checkoutVisits],
                    ['Orders Submitted', analytics.funnel.ordersSubmitted],
                  ].map(([label, val]) => (
                    <div key={label} className="bg-[#FAF9F6] border border-[#E7E3DA] p-3">
                      <p className="text-[10px] uppercase tracking-wider text-[#5A5854]">{label}</p>
                      <p className="text-xl font-semibold mt-1">{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Pages & Top Clicks */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E7E3DA] p-6 space-y-3">
                  <h3 className="font-editorial text-xl border-b border-[#E7E3DA] pb-2">
                    Most Visited Pages
                  </h3>
                  {analytics.topPages.length === 0 ? (
                    <p className="text-xs text-[#8E8A82]">No page visits recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-[#E7E3DA] text-xs">
                      {analytics.topPages.map((p) => (
                        <div key={p.path} className="py-2 flex items-center justify-between gap-3">
                          <span className="font-mono truncate">{p.path}</span>
                          <span className="text-[#5A5854] shrink-0">
                            <strong>{p.views}</strong> views ({p.visitors} visitors)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#E7E3DA] p-6 space-y-3">
                  <h3 className="font-editorial text-xl border-b border-[#E7E3DA] pb-2">
                    Most Clicked Links &amp; Buttons
                  </h3>
                  {analytics.topClicks.length === 0 ? (
                    <p className="text-xs text-[#8E8A82]">No clicks recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-[#E7E3DA] text-xs">
                      {analytics.topClicks.map((c, idx) => (
                        <div key={idx} className="py-2 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{c.target}</p>
                            <p className="text-[10px] text-[#8E8A82] font-mono truncate">{c.path}</p>
                          </div>
                          <span className="font-semibold shrink-0">{c.clicks} clicks</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white border border-[#E7E3DA] p-6 space-y-3">
                <h3 className="font-editorial text-xl border-b border-[#E7E3DA] pb-2">
                  Recent Visitor Activity
                </h3>
                {analytics.recentEvents.length === 0 ? (
                  <p className="text-xs text-[#8E8A82]">No activity yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF9F6] text-[10px] uppercase tracking-wider text-[#5A5854]">
                        <tr>
                          <th className="p-2">Time</th>
                          <th className="p-2">Type</th>
                          <th className="p-2">Page</th>
                          <th className="p-2">Clicked / Title</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E3DA]">
                        {analytics.recentEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td className="p-2 font-mono text-[10px] text-[#8E8A82] whitespace-nowrap">
                              {ev.created_at}
                            </td>
                            <td className="p-2">
                              <span
                                className={`px-2 py-0.5 text-[10px] uppercase ${
                                  ev.event_type === 'click'
                                    ? 'bg-amber-50 text-amber-900'
                                    : 'bg-emerald-50 text-emerald-800'
                                }`}
                              >
                                {ev.event_type}
                              </span>
                            </td>
                            <td className="p-2 font-mono text-[11px]">{ev.path}</td>
                            <td className="p-2 truncate max-w-xs">{ev.label || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-editorial text-2xl border-b border-[#E7E3DA] pb-3">
            UPI QR Code &amp; Store Payment Settings
          </h2>
          <p className="text-xs text-[#5A5854]">
            Cash on Delivery (COD) is permanently disabled across WearNova. Customers pay exclusively using the UPI QR code configured below.
          </p>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
              Merchant Name
            </label>
            <input
              value={settings.merchant_name || ''}
              onChange={(e) => setSettings((s) => ({ ...s, merchant_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
              UPI ID
            </label>
            <input
              value={settings.upi_id || ''}
              onChange={(e) => setSettings((s) => ({ ...s, upi_id: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D8D2C7] bg-[#FAF9F6]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-2">
              Current Checkout UPI QR Code
            </label>
            {settings.upi_qr_url && (
              <img
                src={settings.upi_qr_url}
                alt="Store UPI QR"
                className="w-44 h-44 object-contain border border-[#D8D2C7] p-2 bg-white mb-3"
              />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#D8D2C7] bg-[#FAF9F6] text-xs cursor-pointer hover:border-[#111111]">
              <Upload size={14} /> {qrFile ? qrFile.name : 'Upload New UPI QR Image'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            className="px-6 py-3 bg-[#111111] text-[#FAF9F6] text-xs uppercase tracking-[0.18em]"
          >
            Save UPI Settings
          </button>
        </form>
      )}

      {/* CREATE PRODUCT MODAL */}
      {showCreateModal && (
        <ProductModal
          onClose={() => setShowCreateModal(false)}
          onSaved={() => {
            setShowCreateModal(false);
            loadProducts();
            loadStats();
            showToast('Product created successfully');
          }}
        />
      )}

      {/* EDIT PRODUCT & PHOTOS MODAL */}
      {editingProduct && (
        <ProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={() => {
            setEditingProduct(null);
            loadProducts();
            loadStats();
            showToast('Product updated successfully');
          }}
          onRefreshProduct={(updated) => {
            setEditingProduct(updated);
            loadProducts();
            loadStats();
          }}
        />
      )}
    </div>
  );
}

function ProductModal({ product, onClose, onSaved, onRefreshProduct }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    gender: product?.gender || 'Women',
    category: product?.category || 'Dresses & Silhouettes',
    price: product?.price || 2999,
    originalPrice: product?.original_price || '',
    fabric: product?.fabric || '100% Premium Cotton',
    color: product?.color || 'Obsidian',
    description: product?.description || '',
    featured: Boolean(product?.featured),
  });
  const [sizes, setSizes] = useState(() => {
    const map = { S: 12, M: 15, L: 15, XL: 10, XXL: 8 };
    if (product?.sizes) {
      for (const s of product.sizes) map[s.size] = s.stock;
    }
    return map;
  });
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await apiFetch(`/api/admin/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, sizes }),
        });
        if (files.length > 0) {
          const fd = new FormData();
          files.forEach((f) => fd.append('images', f));
          const res = await fetch(`/api/admin/products/${product.id}/images`, {
            method: 'POST',
            credentials: 'include',
            body: fd,
          });
          if (!res.ok) {
            const d = await res.json();
            throw new Error(d.error || 'Image upload failed');
          }
        }
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
        fd.append('sizes', JSON.stringify(sizes));
        files.forEach((f) => fd.append('images', f));
        const res = await fetch('/api/admin/products', {
          method: 'POST',
          credentials: 'include',
          body: fd,
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to create product');
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePhoto = async (imageId) => {
    try {
      const res = await apiFetch(`/api/admin/products/${product.id}/images/${imageId}`, {
        method: 'DELETE',
      });
      onRefreshProduct?.(res.product);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSetPrimary = async (imageId) => {
    try {
      const res = await apiFetch(`/api/admin/products/${product.id}/images/${imageId}/primary`, {
        method: 'PATCH',
      });
      onRefreshProduct?.(res.product);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E7E3DA] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
          <h2 className="font-editorial text-2xl">{isEdit ? 'Edit Product & Photos' : 'Add New Product'}</h2>
          <button onClick={onClose} className="p-1 text-[#5A5854] hover:text-[#111111]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-wider text-[#5A5854] mb-1">Product Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D2C7] bg-[#FAF9F6]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-wider text-[#5A5854] mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D2C7] bg-[#FAF9F6]"
              >
                <option value="Women">Women</option>
                <option value="Men">Men</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block uppercase tracking-wider text-[#5A5854] mb-1">Category *</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D2C7] bg-[#FAF9F6]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-wider text-[#5A5854] mb-1">Price (INR) *</label>
              <input
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D2C7] bg-[#FAF9F6]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-wider text-[#5A5854] mb-1">Colorway</label>
              <input
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-full px-3 py-2 border border-[#D8D2C7] bg-[#FAF9F6]"
              />
            </div>
          </div>

          <div>
            <label className="block uppercase tracking-wider text-[#5A5854] mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#D8D2C7] bg-[#FAF9F6]"
            />
          </div>

          <div>
            <label className="block uppercase tracking-wider text-[#5A5854] mb-2">
              Stock by Size (S, M, L, XL, XXL)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {SIZES.map((s) => (
                <div key={s} className="border border-[#D8D2C7] p-2 bg-[#FAF9F6]">
                  <span className="block text-[10px] font-semibold mb-1">{s}</span>
                  <input
                    type="number"
                    min={0}
                    value={sizes[s]}
                    onChange={(e) => setSizes({ ...sizes, [s]: Number(e.target.value) })}
                    className="w-full px-2 py-1 bg-white border border-[#D8D2C7]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Existing Photos (Edit mode) */}
          {isEdit && product.images?.length > 0 && (
            <div>
              <label className="block uppercase tracking-wider text-[#5A5854] mb-2">
                Current Product Photos ({product.images.length})
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {product.images.map((img) => (
                  <div key={img.id} className="relative border border-[#D8D2C7] aspect-[4/5] group">
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 p-1 flex justify-between items-center">
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(img.id)}
                        title="Set as Primary"
                        className={img.is_primary ? 'text-amber-400' : 'text-white/70 hover:text-white'}
                      >
                        <Star size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(img.id)}
                        title="Delete Photo"
                        className="text-red-300 hover:text-red-500"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload Multiple Photos */}
          <div>
            <label className="block uppercase tracking-wider text-[#5A5854] mb-1.5">
              Upload Product Photos (Supports up to 120 images at once)
            </label>
            <label className="flex items-center justify-center gap-2 p-4 border border-dashed border-[#C8C1B4] bg-[#FAF9F6] cursor-pointer hover:border-[#111111]">
              <Upload size={16} />
              <span>
                {files.length > 0
                  ? `${files.length} image(s) selected for upload`
                  : 'Click to select multiple product photos'}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800">{error}</div>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-[#D8D2C7] uppercase tracking-wider"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#111111] text-[#FAF9F6] uppercase tracking-wider disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


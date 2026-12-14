import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, QrCode, ShieldAlert, Clock, Upload, ArrowRight } from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useCart } from '../context/CartContext';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const [storeInfo, setStoreInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    houseNumber: '',
    fullAddress: '',
    city: '',
    state: '',
    pinCode: '',
    landmark: '',
    upiTransactionId: '',
  });
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(null);

  useEffect(() => {
    apiFetch('/api/store-info')
      .then(setStoreInfo)
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCopyUpi = () => {
    if (!storeInfo?.upiId) return;
    navigator.clipboard?.writeText(storeInfo.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append(
        'items',
        JSON.stringify(
          items.map((i) => ({
            productId: i.productId,
            size: i.size,
            quantity: i.quantity,
          }))
        )
      );
      if (proofFile) {
        fd.append('paymentProof', proofFile);
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit order.');
      }

      clearCart();
      setSubmittedOrder({
        ...data,
        mobileNumber: form.mobileNumber.trim(),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#E7E3DA] p-8 sm:p-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-900 text-xs uppercase tracking-wider font-medium">
            <Clock size={14} /> Status: Pending Payment Verification
          </div>

          <h1 className="font-editorial text-3xl sm:text-4xl text-[#111111]">
            Order Submitted — Awaiting Verification
          </h1>

          <p className="text-sm text-[#5A5854] leading-relaxed">
            Thank you for shopping with WearNova. Your order has been recorded and is{' '}
            <strong className="text-[#111111]">not yet confirmed</strong>. Our team will verify your
            UPI Transaction ID against our bank statement before confirming and dispatching your order.
          </p>

          <div className="bg-[#FAF9F6] border border-[#E7E3DA] p-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5A5854]">Order ID</span>
              <span className="font-mono font-semibold text-[#111111]">{submittedOrder.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A5854]">Amount Submitted</span>
              <span className="font-semibold">{formatINR(submittedOrder.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A5854]">Payment Status</span>
              <span className="text-amber-800 font-medium">Pending Verification</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/order-status?orderId=${encodeURIComponent(submittedOrder.orderId)}&mobile=${encodeURIComponent(submittedOrder.mobileNumber)}`}
              className="px-6 py-3 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.18em] uppercase inline-flex items-center gap-2 hover:bg-[#2A2A2A]"
            >
              Check Order Verification Status <ArrowRight size={14} />
            </Link>
            <Link
              to="/shop"
              className="px-6 py-3 border border-[#D8D2C7] text-xs tracking-[0.18em] uppercase hover:border-[#111111]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl mb-3">Your Shopping Bag is Empty</h1>
        <p className="text-xs text-[#5A5854] mb-6">Add items from our collection before checking out.</p>
        <Link
          to="/shop"
          className="px-7 py-3 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.18em] uppercase"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="border-b border-[#E7E3DA] pb-5 mb-8">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova Checkout</p>
        <h1 className="font-editorial text-4xl mt-1">Delivery &amp; UPI QR Payment</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Delivery Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-2xl border-b border-[#E7E3DA] pb-3">
              1. Delivery Address Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  Full Name *
                </label>
                <input
                  required
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  required
                  name="mobileNumber"
                  value={form.mobileNumber}
                  onChange={handleChange}
                  placeholder="9876543210"
                  maxLength={10}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  House / Flat Number *
                </label>
                <input
                  required
                  name="houseNumber"
                  value={form.houseNumber}
                  onChange={handleChange}
                  placeholder="402, Lotus Residency"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  Full Delivery Address (Street / Area) *
                </label>
                <input
                  required
                  name="fullAddress"
                  value={form.fullAddress}
                  onChange={handleChange}
                  placeholder="14th Cross, Indiranagar Stage 2"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  City *
                </label>
                <input
                  required
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Bengaluru"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  State *
                </label>
                <input
                  required
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="Karnataka"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                  PIN Code *
                </label>
                <input
                  required
                  name="pinCode"
                  value={form.pinCode}
                  onChange={handleChange}
                  placeholder="560038"
                  maxLength={6}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                Landmark *
              </label>
              <input
                required
                name="landmark"
                value={form.landmark}
                onChange={handleChange}
                placeholder="Near CMH Road Metro Station"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Order Items Summary */}
          <div className="bg-white border border-[#E7E3DA] p-6 space-y-4">
            <h3 className="font-editorial text-xl">Order Summary ({items.length} items)</h3>
            <div className="divide-y divide-[#E7E3DA]">
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}`} className="py-3 flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-16 object-cover border border-[#E7E3DA]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-[#5A5854]">
                      Size {item.size} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatINR(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: UPI QR Payment ONLY (No COD) */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-6 sticky top-24">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
              <h2 className="font-editorial text-2xl">2. Pay via UPI QR</h2>
              <span className="text-[10px] uppercase tracking-widest bg-[#111111] text-[#FAF9F6] px-2.5 py-1">
                UPI Only · No COD
              </span>
            </div>

            <div className="bg-[#FAF9F6] border border-[#E7E3DA] p-5 text-center space-y-3">
              <p className="text-xs uppercase tracking-[0.16em] text-[#5A5854]">
                Scan &amp; Pay Exact Amount
              </p>
              <p className="text-3xl font-semibold text-[#111111]">{formatINR(subtotal)}</p>

              {storeInfo?.upiQrUrl ? (
                <div className="inline-block p-3 bg-white border border-[#D8D2C7]">
                  <img
                    src={storeInfo.upiQrUrl}
                    alt="WearNova Official UPI QR Code"
                    className="w-52 h-52 object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="w-52 h-52 mx-auto bg-[#EFECE6] flex items-center justify-center">
                  <QrCode size={40} className="text-[#8E8A82]" />
                </div>
              )}

              {storeInfo?.upiId && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  <span className="text-xs font-mono bg-white border border-[#D8D2C7] px-3 py-1.5">
                    {storeInfo.upiId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="p-1.5 border border-[#D8D2C7] bg-white hover:border-[#111111]"
                    title="Copy UPI ID"
                  >
                    {copied ? <Check size={14} className="text-green-700" /> : <Copy size={14} />}
                  </button>
                </div>
              )}
              <p className="text-[11px] text-[#5A5854]">
                Merchant: {storeInfo?.merchantName || 'WearNova Fashion'}
              </p>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                UPI Payment Reference / Transaction ID (UTR) *
              </label>
              <input
                required
                name="upiTransactionId"
                value={form.upiTransactionId}
                onChange={handleChange}
                placeholder="e.g. 434912345678"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
              />
              <p className="text-[11px] text-[#8E8A82] mt-1">
                Enter the 12-digit UTR / UPI Reference ID from GPay, PhonePe, Paytm, or your bank app.
              </p>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
                Payment Screenshot (Optional)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 border border-dashed border-[#C8C1B4] bg-[#FAF9F6] text-xs text-[#5A5854] cursor-pointer hover:border-[#111111]">
                <Upload size={15} />
                <span className="truncate">{proofFile ? proofFile.name : 'Attach UPI receipt image (optional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-950 leading-relaxed">
              <ShieldAlert size={16} className="shrink-0 mt-0.5 text-amber-800" />
              <span>
                Uploading a screenshot or submitting a reference ID does <strong>not</strong> auto-confirm your order. Your order will be marked <strong>Payment Verified</strong> and confirmed only after genuine verification by our team. Cash on Delivery is disabled.
              </span>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Submitting Order...' : `Submit Order (${formatINR(subtotal)})`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}


import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  ShieldCheck,
  Clock,
  ArrowRight,
  ArrowLeft,
  CreditCard,
  Smartphone,
  X,
  RefreshCw,
} from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useCart } from '../context/CartContext';

const QR_TIMEOUT_SECONDS = 180; // 3 minutes

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const [storeInfo, setStoreInfo] = useState(null);

  const [step, setStep] = useState('details'); // 'details' | 'gateway'
  const [selectedGatewayMethod, setSelectedGatewayMethod] = useState('upi');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QR_TIMEOUT_SECONDS);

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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(null);

  useEffect(() => {
    apiFetch('/api/store-info')
      .then(setStoreInfo)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!qrModalOpen) return;
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [qrModalOpen, secondsLeft]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const formatTimer = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleContinueToGateway = (e) => {
    e.preventDefault();
    setError('');

    const required = [
      ['fullName', 'Full Name'],
      ['mobileNumber', 'Mobile Number'],
      ['houseNumber', 'House / Flat Number'],
      ['fullAddress', 'Full Delivery Address'],
      ['city', 'City'],
      ['state', 'State'],
      ['pinCode', 'PIN Code'],
      ['landmark', 'Landmark'],
    ];

    for (const [key, label] of required) {
      if (!form[key].trim()) {
        setError(`${label} is required.`);
        return;
      }
    }

    const mobile = form.mobileNumber.trim().replace(/\s+/g, '');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      setError('Please enter a valid 6-digit PIN Code.');
      return;
    }

    setStep('gateway');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQrPopper = () => {
    setError('');
    setSecondsLeft(QR_TIMEOUT_SECONDS);
    setQrModalOpen(true);
  };

  const getUpiDeepLink = (app) => {
    const pa = encodeURIComponent(storeInfo?.upiId || 'wearnova@upi');
    const pn = encodeURIComponent(storeInfo?.merchantName || 'WearNova Fashion');
    const am = encodeURIComponent(String(subtotal));
    const tn = encodeURIComponent('WearNova Order Payment');
    const params = `pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
    if (app === 'phonepe') return `phonepe://pay?${params}`;
    if (app === 'gpay') return `tez://upi/pay?${params}`;
    if (app === 'paytm') return `paytmmp://pay?${params}`;
    return `upi://pay?${params}`;
  };

  const handleUpiAppClick = (app) => {
    openQrPopper();
    window.location.href = getUpiDeepLink(app);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (secondsLeft <= 0) {
      setError('QR session expired. Please restart the 3-minute timer to continue.');
      return;
    }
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

      const res = await fetch('/api/orders', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit order.');
      }

      setQrModalOpen(false);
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
      {/* Header & Stepper */}
      <div className="border-b border-[#E7E3DA] pb-5 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova Checkout</p>
          <h1 className="font-editorial text-4xl mt-1">
            {step === 'details' ? 'Step 1 · Delivery Address' : 'Step 2 · Payment Gateway'}
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span
            className={`px-3 py-1 border ${
              step === 'details'
                ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                : 'bg-white text-[#5A5854] border-[#D8D2C7]'
            }`}
          >
            1. Delivery Details
          </span>
          <span className="text-[#8E8A82]">→</span>
          <span
            className={`px-3 py-1 border ${
              step === 'gateway'
                ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                : 'bg-white text-[#5A5854] border-[#D8D2C7]'
            }`}
          >
            2. Payment Gateway
          </span>
        </div>
      </div>

      {/* STEP 1: ALL DELIVERY DETAILS PAGE */}
      {step === 'details' && (
        <form onSubmit={handleContinueToGateway} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-2xl border-b border-[#E7E3DA] pb-3">
              Delivery Address Details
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

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
            )}

            <button
              type="submit"
              className="w-full py-4 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] transition-colors inline-flex items-center justify-center gap-2"
            >
              Continue to Payment Gateway <ArrowRight size={15} />
            </button>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#E7E3DA] p-6 space-y-4 sticky top-24">
              <h3 className="font-editorial text-xl border-b border-[#E7E3DA] pb-3">
                Order Summary ({items.length} items)
              </h3>
              <div className="divide-y divide-[#E7E3DA] max-h-80 overflow-y-auto">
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
              <div className="border-t border-[#E7E3DA] pt-4 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#5A5854]">Total Payable</span>
                <span className="text-xl font-semibold">{formatINR(subtotal)}</span>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* STEP 2: PAYMENT GATEWAY PAGE (UPI / CARD) */}
      {step === 'gateway' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-4">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={20} className="text-emerald-700" />
                  <div>
                    <h2 className="font-editorial text-2xl">WearNova Secure Payment Gateway</h2>
                    <p className="text-[11px] text-[#5A5854]">
                      Select your payment method below · Cash on Delivery is unavailable
                    </p>
                  </div>
                </div>
                <span className="text-lg font-semibold">{formatINR(subtotal)}</span>
              </div>

              <div className="space-y-4">
                {/* UPI Option */}
                <div
                  onClick={() => setSelectedGatewayMethod('upi')}
                  className={`border p-5 cursor-pointer transition-colors ${
                    selectedGatewayMethod === 'upi'
                      ? 'border-[#111111] bg-[#FAF9F6]'
                      : 'border-[#E7E3DA] bg-white hover:border-[#B5B0A6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#111111] text-[#FAF9F6] flex items-center justify-center shrink-0">
                        <Smartphone size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#111111]">
                          Payment via UPI
                        </p>
                        <p className="text-xs text-[#5A5854]">
                          Pay securely with PhonePe, BHIM, GPay, or Paytm
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase tracking-widest bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1">
                      Recommended
                    </span>
                  </div>

                  {selectedGatewayMethod === 'upi' && (
                    <div className="mt-5 pt-4 border-t border-[#E7E3DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpiAppClick('phonepe')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#E7E3DA] hover:border-[#5F259F] text-[11px] font-semibold text-[#5F259F] transition-colors cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#5F259F]" /> PhonePe
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpiAppClick('bhim')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#E7E3DA] hover:border-[#00796B] text-[11px] font-semibold text-[#00796B] transition-colors cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#F57C00]" /> BHIM
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpiAppClick('gpay')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#E7E3DA] hover:border-[#1A73E8] text-[11px] font-semibold text-[#1A73E8] transition-colors cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#34A853]" /> GPay
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpiAppClick('paytm')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#E7E3DA] hover:border-[#002970] text-[11px] font-semibold text-[#002970] transition-colors cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#00BAF2]" /> Paytm
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={openQrPopper}
                        className="px-8 py-3 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] inline-flex items-center justify-center gap-2 shrink-0"
                      >
                        Pay {formatINR(subtotal)}
                      </button>
                    </div>
                  )}
                </div>

                {/* Card Option */}
                <div className="border border-[#E7E3DA] bg-[#FAF9F6]/60 p-5 opacity-75">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#E7E3DA] text-[#5A5854] flex items-center justify-center shrink-0">
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#111111]">
                          Credit / Debit Card
                        </p>
                        <p className="text-xs text-[#5A5854]">
                          Visa, Mastercard, RuPay
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1">
                      Unavailable · Use UPI
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('details');
                }}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#5A5854] hover:text-[#111111]"
              >
                <ArrowLeft size={14} /> Edit Delivery Details
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="space-y-6 sticky top-24">
              <div className="bg-white border border-[#E7E3DA] p-6 space-y-4">
                <h3 className="font-editorial text-xl border-b border-[#E7E3DA] pb-3">
                  Order Summary ({items.length} items)
                </h3>
                <div className="divide-y divide-[#E7E3DA] max-h-64 overflow-y-auto">
                  {items.map((item) => (
                    <div key={`${item.productId}-${item.size}`} className="py-2.5 flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-14 object-cover border border-[#E7E3DA]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{item.name}</p>
                        <p className="text-[11px] text-[#5A5854]">
                          Size {item.size} × {item.quantity}
                        </p>
                      </div>
                      <p className="text-xs font-semibold">{formatINR(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#E7E3DA] pt-3 flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#5A5854]">Payable Amount</span>
                  <span className="text-xl font-semibold">{formatINR(subtotal)}</span>
                </div>
              </div>

              <div className="bg-white border border-[#E7E3DA] p-6 space-y-3">
                <h3 className="font-editorial text-xl border-b border-[#E7E3DA] pb-2.5">
                  Delivering To
                </h3>
                <div className="text-xs text-[#5A5854] space-y-1">
                  <p className="text-sm font-semibold text-[#111111]">
                    {form.fullName} · {form.mobileNumber}
                  </p>
                  <p>
                    {form.houseNumber}, {form.fullAddress}
                  </p>
                  <p>
                    {form.city}, {form.state} — {form.pinCode}
                  </p>
                  <p>Landmark: {form.landmark}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPI QR POPPER MODAL WITH 3-MINUTE TIMER (NO UPI ID SHOWN) */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E3DA] w-full max-w-md max-h-[92vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8A82]">
                  WearNova UPI Gateway
                </p>
                <h3 className="font-editorial text-2xl">Scan &amp; Pay {formatINR(subtotal)}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-semibold border ${
                    secondsLeft <= 30
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'
                  }`}
                >
                  <Clock size={12} /> {formatTimer(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  className="p-1 text-[#5A5854] hover:text-[#111111]"
                  aria-label="Close QR Modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {secondsLeft <= 0 ? (
              <div className="bg-[#FAF9F6] border border-[#E7E3DA] p-6 text-center space-y-4">
                <p className="text-sm font-medium text-[#111111]">
                  Your 3-minute QR payment session has expired.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSecondsLeft(QR_TIMEOUT_SECONDS);
                  }}
                  className="px-5 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs uppercase tracking-wider inline-flex items-center gap-2"
                >
                  <RefreshCw size={13} /> Restart 3:00 Timer
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-4">
                <div className="bg-[#FAF9F6] border border-[#E7E3DA] p-4 text-center space-y-2">
                  {storeInfo?.upiQrUrl ? (
                    <div className="inline-block p-2.5 bg-white border border-[#D8D2C7]">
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
                  <p className="text-[11px] text-[#5A5854]">
                    Scan QR or tap an app below to pay <strong>{formatINR(subtotal)}</strong>
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <a
                      href={getUpiDeepLink('phonepe')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E7E3DA] hover:border-[#5F259F] text-[11px] font-semibold text-[#5F259F]"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#5F259F]" /> PhonePe
                    </a>
                    <a
                      href={getUpiDeepLink('bhim')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E7E3DA] hover:border-[#00796B] text-[11px] font-semibold text-[#00796B]"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#F57C00]" /> BHIM
                    </a>
                    <a
                      href={getUpiDeepLink('gpay')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E7E3DA] hover:border-[#1A73E8] text-[11px] font-semibold text-[#1A73E8]"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#34A853]" /> GPay
                    </a>
                    <a
                      href={getUpiDeepLink('paytm')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E7E3DA] hover:border-[#002970] text-[11px] font-semibold text-[#002970]"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#00BAF2]" /> Paytm
                    </a>
                  </div>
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
                </div>

                {error && (
                  <div className="p-2.5 bg-red-50 border border-red-200 text-xs text-red-800">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Submitting Order...' : `Submit Payment & Place Order`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

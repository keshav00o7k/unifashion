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
  ShoppingCart,
  MapPin,
  Check,
  Lock,
} from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useCart } from '../context/CartContext';

const QR_TIMEOUT_SECONDS = 180; // 3 minutes

const STEP_LIST = [
  { id: 'cart', label: 'Cart', icon: ShoppingCart },
  { id: 'address', label: 'Address', icon: MapPin },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'review', label: 'Review', icon: Check },
];

const UPI_APPS = [
  { id: 'phonepe', name: 'PhonePe', color: '#5F259F', dot: '#5F259F' },
  { id: 'bhim', name: 'BHIM', color: '#00796B', dot: '#F57C00' },
  { id: 'gpay', name: 'GPay', color: '#1A73E8', dot: '#34A853' },
  { id: 'paytm', name: 'Paytm', color: '#002970', dot: '#00BAF2' },
];

export default function CheckoutPage() {
  const { items, subtotal, clearCart, setDrawerOpen } = useCart();
  const [storeInfo, setStoreInfo] = useState(null);

  const [step, setStep] = useState('address'); // 'address' | 'payment' | 'review'
  const [selectedUpiApp, setSelectedUpiApp] = useState('phonepe');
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
    if (!qrModalOpen || secondsLeft <= 0) return;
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

  const handleAddressContinue = (e) => {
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
    setStep('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePaymentContinue = () => {
    setError('');
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getUpiDeepLink = (app) => {
    const pa = encodeURIComponent(storeInfo?.upiId || 'divyadav@fam');
    const pn = encodeURIComponent(storeInfo?.merchantName || 'WearNova Fashion');
    const am = encodeURIComponent(String(subtotal));
    const tr = encodeURIComponent(`WN${Date.now()}`);
    const tn = encodeURIComponent('WearNova Order');
    const params = `pa=${pa}&pn=${pn}&am=${am}&cu=INR&tr=${tr}&tn=${tn}`;
    if (app === 'phonepe') return `phonepe://pay?${params}`;
    if (app === 'gpay') return `tez://upi/pay?${params}`;
    if (app === 'paytm') return `paytmmp://pay?${params}`;
    return `upi://pay?${params}`;
  };

  const handleCompletePurchase = () => {
    setError('');
    setSecondsLeft(QR_TIMEOUT_SECONDS);
    setQrModalOpen(true);
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      window.location.href = getUpiDeepLink(selectedUpiApp);
    }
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

  const activeStepIdx = STEP_LIST.findIndex((s) => s.id === step);
  const selectedAppObj = UPI_APPS.find((a) => a.id === selectedUpiApp) || UPI_APPS[0];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Header */}
      <div className="text-center mb-6">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova</p>
        <h1 className="font-editorial text-3xl sm:text-4xl mt-0.5">Checkout</h1>
      </div>

      {/* 4-Step Progress Bar: Cart -> Address -> Payment -> Review */}
      <div className="bg-white border border-[#E7E3DA] px-4 sm:px-8 py-5 mb-8">
        <div className="flex items-center justify-between">
          {STEP_LIST.map((s, idx) => {
            const Icon = s.icon;
            const isCompleted = idx < activeStepIdx;
            const isCurrent = idx === activeStepIdx;
            const isReviewCurrent = s.id === 'review' && isCurrent;

            return (
              <React.Fragment key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id === 'cart') setDrawerOpen(true);
                    else if (idx < activeStepIdx) setStep(s.id);
                  }}
                  disabled={idx > activeStepIdx}
                  className="flex flex-col items-center gap-1.5 group disabled:cursor-default"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                      isReviewCurrent
                        ? 'bg-emerald-600 text-white'
                        : isCompleted || isCurrent
                        ? 'bg-[#111111] text-[#FAF9F6]'
                        : 'bg-[#EFECE6] text-[#8E8A82]'
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      isReviewCurrent
                        ? 'text-emerald-700'
                        : isCurrent || isCompleted
                        ? 'text-[#111111]'
                        : 'text-[#8E8A82]'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>

                {idx < STEP_LIST.length - 1 && (
                  <div
                    className={`flex-1 h-[2px] mx-2 sm:mx-4 -mt-5 ${
                      idx < activeStepIdx ? 'bg-[#111111]' : 'bg-[#E7E3DA]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* STEP 2: ADDRESS PAGE */}
      {step === 'address' && (
        <form onSubmit={handleAddressContinue} className="bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-5">
          <h2 className="font-editorial text-2xl border-b border-[#E7E3DA] pb-3">
            Delivery Address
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
                Full Delivery Address *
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

          {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

          <button
            type="submit"
            className="w-full py-4 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] inline-flex items-center justify-center gap-2"
          >
            Continue to Payment <ArrowRight size={15} />
          </button>
        </form>
      )}

      {/* STEP 3: PAYMENT SELECTION PAGE */}
      {step === 'payment' && (
        <div className="bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
            <div>
              <h2 className="font-editorial text-2xl">Select Payment Method</h2>
              <p className="text-[11px] text-[#5A5854]">Prepaid UPI only · Cash on Delivery is unavailable</p>
            </div>
            <span className="text-lg font-semibold">{formatINR(subtotal)}</span>
          </div>

          <div className="space-y-4">
            <div className="border border-[#111111] bg-[#FAF9F6] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#111111] text-[#FAF9F6] flex items-center justify-center">
                    <Smartphone size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Payment via UPI</p>
                    <p className="text-xs text-[#5A5854]">Choose your preferred UPI app</p>
                  </div>
                </div>
                <span className="text-[10px] uppercase tracking-widest bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1">
                  Active
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {UPI_APPS.map((app) => {
                  const active = selectedUpiApp === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedUpiApp(app.id)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 border text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white border-[#111111] ring-1 ring-[#111111]'
                          : 'bg-white border-[#E7E3DA] hover:border-[#8E8A82]'
                      }`}
                      style={{ color: app.color }}
                    >
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: app.dot }} />
                      {app.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border border-[#E7E3DA] bg-[#FAF9F6]/60 p-4 opacity-70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#E7E3DA] text-[#5A5854] flex items-center justify-center">
                  <CreditCard size={16} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Credit / Debit Card</p>
                  <p className="text-xs text-[#5A5854]">Visa, Mastercard, RuPay</p>
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1">
                Unavailable
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('address')}
              className="px-6 py-3.5 border border-[#D8D2C7] text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:border-[#111111]"
            >
              <ArrowLeft size={14} /> Back to Address
            </button>
            <button
              type="button"
              onClick={handlePaymentContinue}
              className="flex-1 py-3.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] inline-flex items-center justify-center gap-2"
            >
              Continue to Review <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: REVIEW & COMPLETE PURCHASE PAGE */}
      {step === 'review' && (
        <div className="space-y-5">
          {/* Order Summary Card */}
          <div className="bg-white border border-[#E7E3DA] p-6 space-y-4">
            <h2 className="font-editorial text-2xl border-b border-[#E7E3DA] pb-3">
              Order Summary
            </h2>

            <div className="divide-y divide-[#E7E3DA]">
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}`} className="py-3 flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-20 object-cover border border-[#E7E3DA] bg-[#EFECE6]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#111111] truncate">{item.name}</p>
                    <p className="text-xs text-[#5A5854] mt-0.5">
                      Size: {item.size} · Qty: {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatINR(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E7E3DA] pt-4 space-y-2 text-xs">
              <div className="flex justify-between text-[#5A5854]">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5A5854]">
                <span>Shipping</span>
                <span className="text-emerald-700 font-medium">Free</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#E7E3DA] text-base font-semibold text-[#111111]">
                <span>Total</span>
                <span>{formatINR(subtotal)}</span>
              </div>
            </div>
          </div>

          {/* Delivering To Card */}
          <div className="bg-white border border-[#E7E3DA] p-5 flex items-start justify-between gap-4">
            <div className="space-y-1 text-xs text-[#5A5854]">
              <p className="text-[11px] uppercase tracking-wider text-[#8E8A82]">Delivering To</p>
              <p className="text-sm font-semibold text-[#111111]">
                {form.fullName} · {form.mobileNumber}
              </p>
              <p>
                {form.houseNumber}, {form.fullAddress}, {form.city}, {form.state} — {form.pinCode}
              </p>
              <p>Landmark: {form.landmark}</p>
            </div>
            <button
              type="button"
              onClick={() => setStep('address')}
              className="text-xs font-medium text-[#111111] underline shrink-0"
            >
              Edit
            </button>
          </div>

          {/* Payment Method Card */}
          <div className="bg-white border border-[#E7E3DA] p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-[#111111] text-[#FAF9F6] flex items-center justify-center">
                <Smartphone size={16} />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8E8A82]">Payment Method</p>
                <p className="text-sm font-semibold text-[#111111]">
                  UPI ({selectedAppObj.name})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('payment')}
              className="text-xs font-medium text-[#111111] underline"
            >
              Edit
            </button>
          </div>

          {/* Complete Purchase CTA */}
          <button
            type="button"
            onClick={handleCompletePurchase}
            className="w-full py-4 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Lock size={14} /> Complete Purchase · {formatINR(subtotal)}
          </button>

          <div className="flex items-center justify-center gap-2 text-xs text-[#5A5854]">
            <ShieldCheck size={15} className="text-emerald-700" />
            <span>Secure Checkout · Prepaid UPI Verified</span>
          </div>
        </div>
      )}

      {/* PURCHASE / PAYMENT QR POPPER WITH 3-MINUTE TIMER */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E3DA] w-full max-w-md max-h-[92vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8A82]">
                  WearNova UPI Payment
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
                    Scan QR with any UPI app and pay exact amount <strong>{formatINR(subtotal)}</strong>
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
                  {submitting ? 'Submitting Order...' : 'Submit Payment & Place Order'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

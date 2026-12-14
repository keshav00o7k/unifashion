import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, PackageCheck, Search, Truck, ShieldCheck } from 'lucide-react';
import { apiFetch, formatINR } from '../api';

const STEPS = ['Pending', 'Payment Verified', 'Processing', 'Shipped', 'Delivered'];

export default function OrderStatusPage() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [mobile, setMobile] = useState(searchParams.get('mobile') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (oid, mob) => {
    if (!oid || !mob) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(
        `/api/orders/track?orderId=${encodeURIComponent(oid.trim())}&mobile=${encodeURIComponent(mob.trim())}`
      );
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qId = searchParams.get('orderId');
    const qMob = searchParams.get('mobile');
    if (qId && qMob) {
      fetchOrder(qId, qMob);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchOrder(orderId, mobile);
  };

  const currentStepIdx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova Client Care</p>
        <h1 className="font-editorial text-4xl">Track Order &amp; Payment Verification</h1>
        <p className="text-xs text-[#5A5854]">
          Enter your unique Order ID and Mobile Number to check payment verification and shipping status.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E7E3DA] p-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <input
          required
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="Order ID (e.g. WN-20261214-...)"
          className="px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
        />
        <input
          required
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="10-digit Mobile Number"
          className="px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
        />
        <button
          type="submit"
          disabled={loading}
          className="py-2.5 px-5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 hover:bg-[#2A2A2A]"
        >
          <Search size={14} /> {loading ? 'Checking...' : 'Check Status'}
        </button>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}

      {order && (
        <div className="bg-white border border-[#E7E3DA] p-6 sm:p-8 space-y-6">
          {/* Official Order Confirmation ONLY when paymentVerified is true */}
          {order.paymentVerified ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 size={20} className="text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-emerald-950">
                  Order Confirmed — Payment Verified
                </h2>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Your UPI payment (Ref: {order.upiTransactionId}) has been genuinely verified by WearNova.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 flex items-start gap-3">
              <Clock size={20} className="text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-amber-950">
                  Pending Payment Verification
                </h2>
                <p className="text-xs text-amber-900 mt-0.5">
                  Your order is not yet confirmed. We are verifying UPI Ref{' '}
                  <span className="font-mono font-semibold">{order.upiTransactionId}</span>. Official order confirmation will appear here once verified.
                </p>
              </div>
            </div>
          )}

          {/* Status Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            {STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div
                  key={step}
                  className={`p-3 border text-center ${
                    reached
                      ? 'border-[#111111] bg-[#111111] text-[#FAF9F6]'
                      : 'border-[#E7E3DA] bg-[#FAF9F6] text-[#8E8A82]'
                  }`}
                >
                  <div className="flex justify-center mb-1">
                    {idx === 0 && <Clock size={15} />}
                    {idx === 1 && <ShieldCheck size={15} />}
                    {idx === 2 && <PackageCheck size={15} />}
                    {idx === 3 && <Truck size={15} />}
                    {idx === 4 && <CheckCircle2 size={15} />}
                  </div>
                  <p className="text-[11px] font-medium">{step}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#E7E3DA] text-xs">
            <div className="space-y-1.5">
              <p className="uppercase tracking-wider text-[#8E8A82]">Delivery Address</p>
              <p className="font-semibold text-sm text-[#111111]">{order.fullName}</p>
              <p className="text-[#5A5854]">
                {order.houseNumber}, {order.fullAddress}
              </p>
              <p className="text-[#5A5854]">
                {order.city}, {order.state} — {order.pinCode}
              </p>
              <p className="text-[#5A5854]">Landmark: {order.landmark}</p>
              <p className="text-[#5A5854]">Mobile: {order.mobileNumber}</p>
            </div>

            <div className="space-y-1.5">
              <p className="uppercase tracking-wider text-[#8E8A82]">Order &amp; Payment</p>
              <p>
                Order ID: <span className="font-mono font-semibold">{order.orderId}</span>
              </p>
              <p>Payment Method: UPI QR (Prepaid)</p>
              <p>
                UPI Ref ID: <span className="font-mono">{order.upiTransactionId}</span>
              </p>
              <p className="text-sm font-semibold pt-1">Total: {formatINR(order.totalAmount)}</p>
            </div>
          </div>

          <div className="border-t border-[#E7E3DA] pt-4 space-y-3">
            <p className="text-xs uppercase tracking-wider text-[#8E8A82]">Items</p>
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-xs">
                <span>
                  {item.product_name} (Size {item.size}) × {item.quantity}
                </span>
                <span className="font-semibold">{formatINR(item.unit_price * item.quantity)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


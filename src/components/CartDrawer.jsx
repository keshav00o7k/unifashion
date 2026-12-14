import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../api';

export default function CartDrawer() {
  const { items, drawerOpen, setDrawerOpen, updateQuantity, removeItem, subtotal } = useCart();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={() => setDrawerOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-md bg-[#FAF9F6] h-full flex flex-col shadow-2xl border-l border-[#E7E3DA]">
        <div className="px-6 py-5 border-b border-[#E7E3DA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={18} />
            <h2 className="font-editorial text-xl tracking-wide font-semibold">Your Shopping Bag</h2>
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            className="p-1 text-[#5A5854] hover:text-[#111111]"
            aria-label="Close bag"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag size={36} className="text-[#C8A97E] mb-3" />
              <p className="font-editorial text-xl mb-1">Your bag is empty</p>
              <p className="text-xs text-[#5A5854] mb-6">
                Explore WearNova&apos;s curated Men and Women collections.
              </p>
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.16em] uppercase hover:bg-[#2A2A2A] transition-colors"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.size}`}
                className="flex gap-4 pb-5 border-b border-[#E7E3DA]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-24 object-cover bg-[#EFECE6] border border-[#E7E3DA]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium text-[#111111] truncate">{item.name}</h3>
                    <button
                      onClick={() => removeItem(item.productId, item.size)}
                      className="text-[#8E8A82] hover:text-red-700 p-0.5"
                      aria-label="Remove item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-[#5A5854] mt-0.5">
                    {item.gender} · Size {item.size}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#D8D2C7] bg-white">
                      <button
                        onClick={() => updateQuantity(item.productId, item.size, item.quantity - 1)}
                        className="px-2 py-1 text-[#111111] hover:bg-[#F3F0EA]"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.size, item.quantity + 1)}
                        className="px-2 py-1 text-[#111111] hover:bg-[#F3F0EA]"
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <p className="text-sm font-semibold">{formatINR(item.price * item.quantity)}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E7E3DA] bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5A5854]">Subtotal</span>
              <span className="font-semibold text-base">{formatINR(subtotal)}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#5A5854] bg-[#FAF9F6] p-2.5 border border-[#E7E3DA]">
              <ShieldCheck size={15} className="text-[#C8A97E] shrink-0" />
              <span>Prepaid UPI QR payment only. Cash on Delivery is unavailable.</span>
            </div>
            <button
              onClick={() => {
                setDrawerOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#272727] transition-colors"
            >
              Proceed to UPI Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}


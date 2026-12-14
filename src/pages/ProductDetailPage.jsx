import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Check, ShieldCheck, ShoppingBag } from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useCart } from '../context/CartContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/products/${id}`)
      .then((res) => {
        const p = res.product;
        setProduct(p);
        setActiveImage(p.primaryImage || p.images?.[0]?.image_url || '');
        const firstInStock = (p.sizes || []).find((s) => s.stock > 0);
        if (firstInStock) setSelectedSize(firstInStock.size);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="aspect-[4/5] bg-[#EFECE6] animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 bg-[#EFECE6] w-2/3 animate-pulse" />
            <div className="h-6 bg-[#EFECE6] w-1/3 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl mb-3">Product Not Found</h1>
        <Link to="/shop" className="text-xs uppercase tracking-widest underline">
          Return to Collection
        </Link>
      </div>
    );
  }

  const activeSizeObj = (product.sizes || []).find((s) => s.size === selectedSize);
  const maxStock = activeSizeObj ? activeSizeObj.stock : 0;

  const handleAddToCart = () => {
    if (!selectedSize || maxStock < 1) return;
    addItem(product, selectedSize, Math.min(quantity, maxStock));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to={product.gender === 'Men' ? '/men' : '/women'}
        className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[#5A5854] hover:text-[#111111] mb-8"
      >
        <ArrowLeft size={14} /> Back to {product.gender}&apos;s Atelier
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          <div className="flex sm:flex-col gap-3 overflow-x-auto no-scrollbar">
            {(product.images || []).map((img) => (
              <button
                key={img.id}
                onClick={() => setActiveImage(img.image_url)}
                className={`w-20 h-24 shrink-0 border overflow-hidden bg-[#EFECE6] ${
                  activeImage === img.image_url ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#E7E3DA]'
                }`}
              >
                <img src={img.image_url} alt={product.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div className="flex-1 aspect-[4/5] bg-[#EFECE6] border border-[#E7E3DA] overflow-hidden">
            <img src={activeImage} alt={product.name} className="w-full h-full object-cover" />
          </div>
        </div>

        {/* Product Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-[#E7E3DA] pb-5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#8E8A82]">
              <span>
                {product.gender} · {product.category}
              </span>
              <span>SKU: {product.sku}</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#111111]">{product.name}</h1>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl font-semibold">{formatINR(product.price)}</span>
              {product.original_price && (
                <span className="text-sm text-[#8E8A82] line-through">
                  {formatINR(product.original_price)}
                </span>
              )}
              <span className="text-[11px] text-[#5A5854]">Inclusive of all taxes</span>
            </div>
          </div>

          <p className="text-sm text-[#3E3C38] leading-relaxed">{product.description}</p>

          {/* Size Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.16em] font-medium">Select Size</span>
              {activeSizeObj && (
                <span className="text-[#5A5854]">
                  {activeSizeObj.stock > 0 ? `${activeSizeObj.stock} in stock` : 'Out of stock'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(product.sizes || []).map((s) => {
                const disabled = s.stock <= 0;
                const active = selectedSize === s.size;
                return (
                  <button
                    key={s.size}
                    disabled={disabled}
                    onClick={() => {
                      setSelectedSize(s.size);
                      setQuantity(1);
                    }}
                    className={`py-2.5 text-xs font-medium border transition-colors ${
                      disabled
                        ? 'bg-[#F3F0EA] text-[#B5B0A6] border-[#E7E3DA] line-through cursor-not-allowed'
                        : active
                        ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                        : 'bg-white text-[#111111] border-[#D8D2C7] hover:border-[#111111]'
                    }`}
                  >
                    {s.size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex gap-3 pt-2">
            <div className="flex items-center border border-[#D8D2C7] bg-white">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-3 text-sm hover:bg-[#F3F0EA]"
              >
                -
              </button>
              <span className="px-4 text-xs font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                className="px-3.5 py-3 text-sm hover:bg-[#F3F0EA]"
              >
                +
              </button>
            </div>

            <button
              disabled={!selectedSize || maxStock <= 0}
              onClick={handleAddToCart}
              className="flex-1 py-3.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#2A2A2A] disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-2"
            >
              <ShoppingBag size={15} />
              {maxStock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
            </button>
          </div>

          {/* Specs & Payment Note */}
          <div className="bg-white border border-[#E7E3DA] p-4 space-y-2.5 text-xs text-[#5A5854]">
            <div className="flex items-center gap-2">
              <Check size={14} className="text-[#C8A97E]" />
              <span>Fabric: {product.fabric}</span>
            </div>
            <div className="flex items-center gap-2">
              <Check size={14} className="text-[#C8A97E]" />
              <span>Colorway: {product.color}</span>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-[#E7E3DA]">
              <ShieldCheck size={14} className="text-[#111111]" />
              <span>Prepaid UPI QR Payment Only (COD is strictly unavailable).</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


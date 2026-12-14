import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, QrCode } from 'lucide-react';
import { apiFetch } from '../api';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [menFeatured, setMenFeatured] = useState([]);
  const [womenFeatured, setWomenFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/products?gender=Men&featured=1&limit=4'),
      apiFetch('/api/products?gender=Women&featured=1&limit=4'),
    ])
      .then(([menRes, womenRes]) => {
        if (!active) return;
        setMenFeatured(menRes.products || []);
        setWomenFeatured(womenRes.products || []);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Banner - extends behind transparent navbar */}
      <section className="relative h-[88vh] min-h-[560px] max-h-[860px] overflow-hidden bg-[#1A1917]">
        <img
          src="/images/hero-banner.jpg"
          alt="WearNova Autumn Winter Atelier"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35" />
        <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-14 sm:pb-20 pt-24">
          <p className="text-[11px] tracking-[0.28em] uppercase text-[#E5D3B3] mb-3">
            WearNova Atelier · Collection 2026
          </p>
          <h1 className="font-editorial text-4xl sm:text-6xl lg:text-7xl text-[#FAF9F6] max-w-2xl leading-[1.05]">
            Sculpted Silhouettes for Modern Wardrobes
          </h1>
          <p className="text-sm sm:text-base text-[#E2DDD3] max-w-lg mt-4 leading-relaxed">
            Discover over 100+ tailored essentials across Men &amp; Women — crafted in Italian wool, mulberry silk, and heavyweight organic cotton.
          </p>
          <div className="flex flex-wrap gap-4 mt-7">
            <Link
              to="/women"
              className="px-7 py-3.5 bg-[#FAF9F6] text-[#111111] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#C8A97E] hover:text-white transition-colors inline-flex items-center gap-2"
            >
              Shop Women <ArrowRight size={14} />
            </Link>
            <Link
              to="/men"
              className="px-7 py-3.5 border border-[#FAF9F6]/70 text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#FAF9F6] hover:text-[#111111] transition-colors inline-flex items-center gap-2"
            >
              Shop Men <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Men & Women Editorial Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link to="/men" className="group relative aspect-[4/5] overflow-hidden bg-[#1A1917]">
            <img
              src="/images/men-banner.jpg"
              alt="WearNova Men Collection"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#FAF9F6]">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#C8A97E]">50+ Tailored Pieces</p>
              <h2 className="font-editorial text-4xl mt-1">Men&apos;s Atelier</h2>
              <span className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase mt-3 border-b border-[#FAF9F6]/60 pb-1">
                Explore Men <ArrowRight size={13} />
              </span>
            </div>
          </Link>

          <Link to="/women" className="group relative aspect-[4/5] overflow-hidden bg-[#1A1917]">
            <img
              src="/images/women-banner.jpg"
              alt="WearNova Women Collection"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#FAF9F6]">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#C8A97E]">50+ Curated Silhouettes</p>
              <h2 className="font-editorial text-4xl mt-1">Women&apos;s Atelier</h2>
              <span className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase mt-3 border-b border-[#FAF9F6]/60 pb-1">
                Explore Women <ArrowRight size={13} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Women's Featured */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between border-b border-[#E7E3DA] pb-4 mb-8">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">Curated Edit</p>
            <h2 className="font-editorial text-3xl sm:text-4xl mt-1">Women&apos;s New Arrivals</h2>
          </div>
          <Link
            to="/women"
            className="text-xs tracking-[0.16em] uppercase text-[#111111] hover:text-[#7A613E] inline-flex items-center gap-1.5"
          >
            View All <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[4/5] bg-[#EFECE6] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {womenFeatured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Men's Featured */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between border-b border-[#E7E3DA] pb-4 mb-8">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">Tailored Edit</p>
            <h2 className="font-editorial text-3xl sm:text-4xl mt-1">Men&apos;s New Arrivals</h2>
          </div>
          <Link
            to="/men"
            className="text-xs tracking-[0.16em] uppercase text-[#111111] hover:text-[#7A613E] inline-flex items-center gap-1.5"
          >
            View All <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[4/5] bg-[#EFECE6] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {menFeatured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Brand Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white border border-[#E7E3DA] p-8">
          <div className="space-y-2">
            <Sparkles size={20} className="text-[#C8A97E]" />
            <h3 className="font-editorial text-2xl">100+ Atelier Designs</h3>
            <p className="text-xs text-[#5A5854] leading-relaxed">
              Full size range S, M, L, XL, and XXL across Men&apos;s and Women&apos;s silhouettes with real-time stock tracking.
            </p>
          </div>
          <div className="space-y-2">
            <QrCode size={20} className="text-[#C8A97E]" />
            <h3 className="font-editorial text-2xl">Direct UPI QR Checkout</h3>
            <p className="text-xs text-[#5A5854] leading-relaxed">
              Zero Cash on Delivery. Pay securely via our official WearNova UPI QR code and submit your UTR reference ID.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck size={20} className="text-[#C8A97E]" />
            <h3 className="font-editorial text-2xl">Genuine Payment Verification</h3>
            <p className="text-xs text-[#5A5854] leading-relaxed">
              Every order undergoes manual UPI transaction verification before confirmation and dispatch.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}


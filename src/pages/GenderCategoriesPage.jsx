import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { apiFetch } from '../api';

export default function GenderCategoriesPage({ gender }) {
  const [categoryCards, setCategoryCards] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch(`/api/products?gender=${encodeURIComponent(gender)}&limit=120`)
      .then((res) => {
        if (!active) return;
        const products = res.products || [];
        setTotalCount(res.pagination?.total || products.length);

        const map = new Map();
        for (const p of products) {
          if (!map.has(p.category)) {
            map.set(p.category, {
              category: p.category,
              count: 0,
              image: p.primaryImage || p.images?.[0]?.image_url,
            });
          }
          map.get(p.category).count += 1;
        }
        setCategoryCards(Array.from(map.values()));
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [gender]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E7E3DA] pb-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#8E8A82]">
            WearNova Atelier
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl mt-1">
            {gender}&apos;s Categories
          </h1>
          <p className="text-xs text-[#5A5854] mt-2">
            Select a category to explore {totalCount} curated {gender.toLowerCase()}&apos;s pieces
          </p>
        </div>

        <Link
          to={`/shop?gender=${encodeURIComponent(gender)}`}
          className="text-xs tracking-[0.16em] uppercase text-[#111111] hover:text-[#7A613E] inline-flex items-center gap-1.5"
        >
          View All {gender}&apos;s Pieces <ArrowRight size={14} />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="aspect-[4/5] bg-[#EFECE6] animate-pulse" />
          ))}
        </div>
      ) : categoryCards.length === 0 ? (
        <div className="bg-white border border-[#E7E3DA] p-12 text-center">
          <p className="font-editorial text-2xl mb-2">No categories available</p>
          <Link to="/shop" className="text-xs uppercase tracking-widest underline">
            Browse All Collection
          </Link>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            categoryCards.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          } gap-6`}
        >
          {categoryCards.map((card) => (
            <Link
              key={card.category}
              to={`/shop?gender=${encodeURIComponent(gender)}&category=${encodeURIComponent(card.category)}`}
              className="group relative aspect-[4/5] overflow-hidden bg-[#1A1917] border border-[#E7E3DA]"
            >
              <img
                src={card.image}
                alt={`${gender} ${card.category}`}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-[#FAF9F6]">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#C8A97E]">
                  {card.count} {card.count === 1 ? 'Piece' : 'Pieces'}
                </p>
                <h2 className="font-editorial text-3xl mt-1">{card.category}</h2>
                <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase mt-3 border-b border-[#FAF9F6]/60 pb-1">
                  Explore <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}


import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatINR } from '../api';

export default function ProductCard({ product }) {
  const [hovered, setHovered] = useState(false);
  const primaryImg = product.primaryImage || product.images?.[0]?.image_url;
  const secondaryImg = product.images?.[1]?.image_url || primaryImg;
  const availableSizes = (product.sizes || []).filter((s) => s.stock > 0).map((s) => s.size);

  return (
    <Link
      to={`/product/${product.id}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group block"
    >
      <div className="relative aspect-[4/5] bg-[#EFECE6] overflow-hidden border border-[#E7E3DA]">
        <img
          src={hovered ? secondaryImg : primaryImg}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="bg-[#FAF9F6]/90 backdrop-blur px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase text-[#111111]">
            {product.gender}
          </span>
          {product.original_price && (
            <span className="bg-[#111111] text-[#FAF9F6] px-2 py-0.5 text-[10px] tracking-[0.12em] uppercase">
              Archive
            </span>
          )}
        </div>
        {product.totalStock <= 0 && (
          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
            <span className="bg-white text-[#111111] px-3 py-1 text-[10px] tracking-[0.18em] uppercase font-medium">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="pt-3 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#8E8A82] truncate">
            {product.category}
          </p>
          <p className="text-[10px] tracking-wider text-[#8E8A82]">
            {availableSizes.join(' · ')}
          </p>
        </div>
        <h3 className="text-sm font-medium text-[#111111] group-hover:text-[#7A613E] transition-colors truncate">
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[#111111]">{formatINR(product.price)}</span>
          {product.original_price && (
            <span className="text-xs text-[#8E8A82] line-through">
              {formatINR(product.original_price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}


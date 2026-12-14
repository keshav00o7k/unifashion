import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../api';
import ProductCard from '../components/ProductCard';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

export default function CatalogPage({ fixedGender = '' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [gender, setGender] = useState(fixedGender || searchParams.get('gender') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [size, setSize] = useState(searchParams.get('size') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const g = fixedGender || searchParams.get('gender') || '';
    const c = searchParams.get('category') || '';
    const s = searchParams.get('search') || '';
    setGender(g);
    setCategory(c);
    setSearch(s);
    setPage(1);
  }, [fixedGender, searchParams]);

  useEffect(() => {
    const q = gender ? `?gender=${encodeURIComponent(gender)}` : '';
    apiFetch(`/api/products/categories${q}`)
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, [gender]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (gender) params.set('gender', gender);
    if (category) params.set('category', category);
    if (size) params.set('size', size);
    if (search.trim()) params.set('search', search.trim());
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '24');

    apiFetch(`/api/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [gender, category, size, search, sort, page]);

  const resetFilters = () => {
    if (!fixedGender) setGender('');
    setCategory('');
    setSize('');
    setSearch('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const title =
    gender === 'Men'
      ? "Men's Collection"
      : gender === 'Women'
      ? "Women's Collection"
      : 'All WearNova Collection';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="border-b border-[#E7E3DA] pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova Atelier</p>
          <h1 className="font-editorial text-4xl sm:text-5xl mt-1">{title}</h1>
          <p className="text-xs text-[#5A5854] mt-2">
            Showing {products.length} of {pagination.total} curated pieces
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8A82]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, fabric, SKU..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-[#D8D2C7] outline-none focus:border-[#111111] w-56"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-[#D8D2C7] outline-none focus:border-[#111111]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-8 pb-5 border-b border-[#E7E3DA]">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#5A5854] mr-2">
          <SlidersHorizontal size={13} /> Filters
        </span>

        {!fixedGender && (
          <select
            value={gender}
            onChange={(e) => {
              setGender(e.target.value);
              setCategory('');
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-[#D8D2C7] outline-none"
          >
            <option value="">All Genders</option>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
          </select>
        )}

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 text-xs bg-white border border-[#D8D2C7] outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => {
                setSize(size === s ? '' : s);
                setPage(1);
              }}
              className={`px-2.5 py-1 text-xs border transition-colors ${
                size === s
                  ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                  : 'bg-white text-[#111111] border-[#D8D2C7] hover:border-[#111111]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {(category || size || search || (!fixedGender && gender)) && (
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs text-[#7A613E] hover:text-[#111111] ml-auto"
          >
            <X size={13} /> Clear Filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] bg-[#EFECE6] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white border border-[#E7E3DA]">
          <p className="font-editorial text-2xl mb-2">No pieces match your selection</p>
          <p className="text-xs text-[#5A5854] mb-5">Try clearing your filters or searching another term.</p>
          <button
            onClick={resetFilters}
            className="px-6 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.16em] uppercase"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-12">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 text-xs border border-[#D8D2C7] bg-white disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-4 text-xs text-[#5A5854]">
            Page {page} of {pagination.totalPages}
          </span>
          <button
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            className="px-4 py-2 text-xs border border-[#D8D2C7] bg-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}


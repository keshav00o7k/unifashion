import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Menu, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { totalCount, setDrawerOpen } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isTransparent = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setMobileOpen(false);
    }
  };

  const navLinkClass = ({ isActive }) => {
    const base = 'text-sm font-medium pb-1 border-b-2 transition-colors';
    if (isTransparent) {
      return `${base} ${
        isActive
          ? 'text-white border-white'
          : 'text-white/85 border-transparent hover:text-white'
      }`;
    }
    return `${base} ${
      isActive
        ? 'text-[#111111] border-[#111111]'
        : 'text-[#5A5854] border-transparent hover:text-[#111111]'
    }`;
  };

  return (
    <header
      className={`${isHome ? 'fixed top-0 left-0 right-0' : 'sticky top-0'} z-40 transition-all duration-300 ${
        isTransparent
          ? 'bg-gradient-to-b from-black/60 via-black/25 to-transparent text-[#FAF9F6]'
          : 'bg-[#FAF9F6]/95 backdrop-blur border-b border-[#E7E3DA] text-[#111111]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`lg:hidden p-1.5 ${isTransparent ? 'text-white' : 'text-[#111111]'}`}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link
            to="/"
            className={`font-editorial text-2xl sm:text-3xl tracking-[0.14em] font-semibold ${
              isTransparent ? 'text-white' : 'text-[#111111]'
            }`}
          >
            WEARNOVA
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-8">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/men" className={navLinkClass}>
            Men
          </NavLink>
          <NavLink to="/women" className={navLinkClass}>
            Women
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            <span className="inline-flex items-start gap-1">
              <span>New arrivals</span>
              <sup
                className={`text-[9px] tracking-[0.1em] font-semibold uppercase ${
                  isTransparent ? 'text-[#E5D3B3]' : 'text-[#5A5854]'
                }`}
              >
                NEW
              </sup>
            </span>
          </NavLink>
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          {searchOpen ? (
            <form
              onSubmit={handleSearch}
              className={`hidden sm:flex items-center border-b pb-0.5 ${
                isTransparent ? 'border-white/80' : 'border-[#111111]'
              }`}
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search WearNova..."
                autoFocus
                className={`bg-transparent text-xs outline-none w-40 md:w-52 ${
                  isTransparent ? 'text-white placeholder:text-white/70' : 'text-[#111111] placeholder:text-[#8E8A82]'
                }`}
              />
              <button
                type="submit"
                className={`ml-1 ${isTransparent ? 'text-white' : 'text-[#111111]'}`}
                aria-label="Submit Search"
              >
                <Search size={15} />
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className={`ml-1.5 ${isTransparent ? 'text-white/75 hover:text-white' : 'text-[#8E8A82] hover:text-[#111111]'}`}
              >
                <X size={14} />
              </button>
            </form>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className={`p-1.5 transition-colors ${
                isTransparent ? 'text-white hover:text-[#E5D3B3]' : 'text-[#111111] hover:text-[#C8A97E]'
              }`}
              aria-label="Search"
            >
              <Search size={18} />
            </button>
          )}

          <button
            onClick={() => setDrawerOpen(true)}
            className={`relative p-1.5 transition-colors ${
              isTransparent ? 'text-white hover:text-[#E5D3B3]' : 'text-[#111111] hover:text-[#C8A97E]'
            }`}
            aria-label="Shopping Bag"
          >
            <ShoppingBag size={19} />
            {totalCount > 0 && (
              <span
                className={`absolute -top-1 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-medium flex items-center justify-center ${
                  isTransparent ? 'bg-[#FAF9F6] text-[#111111]' : 'bg-[#111111] text-[#FAF9F6]'
                }`}
              >
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E7E3DA] bg-[#FAF9F6] text-[#111111] px-4 py-4 space-y-4">
          <form onSubmit={handleSearch} className="flex items-center border border-[#D8D2C7] bg-white px-3 py-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search WearNova..."
              className="flex-1 text-xs bg-transparent outline-none"
            />
            <button type="submit" className="text-[#111111]">
              <Search size={16} />
            </button>
          </form>
          <div className="flex flex-col gap-3">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#111111]">
              Home
            </NavLink>
            <NavLink to="/men" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#111111]">
              Men
            </NavLink>
            <NavLink to="/women" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#111111]">
              Women
            </NavLink>
            <NavLink to="/shop" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#111111]">
              New arrivals <sup className="text-[9px] text-[#5A5854] font-semibold">NEW</sup>
            </NavLink>
          </div>
        </div>
      )}
    </header>
  );
}

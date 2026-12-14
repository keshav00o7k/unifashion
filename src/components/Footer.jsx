import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#111111] text-[#FAF9F6] mt-20 border-t border-[#262626]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-3">
          <h3 className="font-editorial text-3xl tracking-[0.12em]">WEARNOVA</h3>
          <p className="text-xs text-[#A8A49C] max-w-md leading-relaxed">
            Contemporary luxury apparel crafted for effortless silhouette and enduring quality.
            Every order is fulfilled exclusively via verified UPI QR payments for secure, transparent checkout.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#C8A97E]">Collections</p>
          <ul className="space-y-2 text-xs text-[#D5D1C8]">
            <li><Link to="/shop" className="hover:text-white">All Collection</Link></li>
            <li><Link to="/men" className="hover:text-white">Men&apos;s Atelier</Link></li>
            <li><Link to="/women" className="hover:text-white">Women&apos;s Atelier</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#C8A97E]">Client Care</p>
          <ul className="space-y-2 text-xs text-[#D5D1C8]">
            <li><Link to="/order-status" className="hover:text-white">Track Order &amp; Verification</Link></li>
            <li><Link to="/admin/login" className="hover:text-white">Admin Portal</Link></li>
            <li className="text-[#8E8A82]">UPI Prepaid Only · No COD</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#242424] py-5 text-center text-[11px] tracking-[0.14em] text-[#8E8A82]">
        © {new Date().getFullYear()} WEARNOVA FASHION. ALL RIGHTS RESERVED.
      </div>
    </footer>
  );
}


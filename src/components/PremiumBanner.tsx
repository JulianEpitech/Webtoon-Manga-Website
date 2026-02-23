'use client';

import { useEffect, useRef } from 'react';

interface PremiumBannerProps {
  title: string;
  mainDescription: string;
  price: string;
  buttonText: string;
  buttonLink: string;
  featureBadge: string;
  featureTitle: string;
  featureDescription: string;
  backgroundImage?: string;
}

export default function PremiumBanner({
  title,
  mainDescription,
  price,
  buttonText,
  buttonLink,
  featureBadge,
  featureTitle,
  featureDescription,
  backgroundImage,
}: PremiumBannerProps) {
  const vantaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vantaEffect: any = null;

    const loadVanta = async () => {
      const threeScript = document.createElement('script');
      threeScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js';
      threeScript.async = true;
      document.head.appendChild(threeScript);

      threeScript.onload = () => {
        const vantaScript = document.createElement('script');
        vantaScript.src = 'https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.dots.min.js';
        vantaScript.async = true;
        document.head.appendChild(vantaScript);

        vantaScript.onload = () => {
          if ((window as any).VANTA && vantaRef.current) {
            vantaEffect = (window as any).VANTA.DOTS({
              el: vantaRef.current,
              mouseControls: true,
              touchControls: true,
              gyroControls: false,
              minHeight: 200.00,
              minWidth: 200.00,
              scale: 1.00,
              scaleMobile: 1.00,
              color: 0x2774bb,
              color2: 0x1688b9,
              backgroundColor: 0x0,
              showLines: false,
            });
          }
        };
      };
    };

    if (!backgroundImage) {
      loadVanta();
    }

    return () => {
      if (vantaEffect) vantaEffect.destroy();
    };
  }, [backgroundImage]);

  return (
    <section className="w-full px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
      <div
        ref={vantaRef}
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl max-w-7xl mx-auto"
        style={
          backgroundImage
            ? {
                backgroundImage: `url(${backgroundImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {}
        }
      >
        {/* Background gradient overlay - semi-transparent to show animation */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a1a25]/70 via-transparent to-[#0a1520]/70"></div>

        {/* Decorative glows */}
        <div className="absolute top-0 left-1/4 w-64 h-64 bg-[#3A80A3]/20 rounded-full blur-[80px] -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-1/4 w-48 h-48 bg-[#4a9bc4]/15 rounded-full blur-[60px] translate-y-1/2"></div>

        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#3A80A3] to-transparent"></div>

        {/* Content */}
        <div className="relative z-10 p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-8 items-center">

            {/* Left Side - Main content */}
            <div className="lg:col-span-3 space-y-3">
              {/* Premium badge + Title inline */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-[#3A80A3]/20 to-[#3A80A3]/10 border border-[#3A80A3]/30 rounded-full">
                  <svg className="w-3.5 h-3.5 text-[#4a9bc4]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                  </svg>
                  <span className="text-[10px] font-semibold text-[#4a9bc4] uppercase tracking-wider">Premium</span>
                </div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight">
                  {title}
                </h2>
              </div>

              {/* Description */}
              <p className="text-gray-400 text-xs sm:text-sm max-w-xl">
                <span className="text-[#4a9bc4] font-semibold">Accès premium</span>
                <span className="mx-2 text-gray-600">•</span>
                {mainDescription}
              </p>

              {/* Price and CTA */}
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                {/* Price */}
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-[#4a9bc4] to-[#3A80A3] bg-clip-text text-transparent">
                    {price.replace('€', '')}
                  </span>
                  <span className="text-lg sm:text-xl font-bold text-[#4a9bc4]">€</span>
                  <span className="text-gray-500 text-xs ml-1">/mois</span>
                </div>

                {/* CTA Button */}
                <a
                  href={buttonLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-[#3A80A3]/30 hover:shadow-[#3A80A3]/50 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span className="text-sm">{buttonText}</span>
                  <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  {/* Button glow */}
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] blur-xl opacity-50 group-hover:opacity-70 transition-opacity -z-10"></div>
                </a>
              </div>
            </div>

            {/* Right Side - Feature card */}
            <div className="lg:col-span-2 hidden sm:block">
              <div className="relative group">
                {/* Card glow effect */}
                <div className="absolute -inset-0.5 bg-gradient-to-r from-[#3A80A3]/50 to-[#4a9bc4]/50 rounded-xl blur-md opacity-30 group-hover:opacity-50 transition-opacity"></div>

                {/* Card */}
                <div className="relative bg-gradient-to-br from-[#1a2a35]/80 to-[#0f1a20]/80 backdrop-blur-xl border border-[#3A80A3]/30 rounded-xl p-4 sm:p-5 overflow-hidden">
                  {/* Corner decoration */}
                  <div className="absolute top-0 right-0 w-16 h-16">
                    <div className="absolute top-2 right-2 w-8 h-8 bg-gradient-to-br from-[#3A80A3]/30 to-transparent rounded-full blur-md"></div>
                    <svg className="absolute top-3 right-3 w-4 h-4 text-[#4a9bc4]/60" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                    </svg>
                  </div>

                  {/* Badge */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#3A80A3]/20 border border-[#3A80A3]/40 rounded-md mb-2">
                    <div className="w-1.5 h-1.5 bg-[#4a9bc4] rounded-full animate-pulse"></div>
                    <span className="text-[10px] font-bold text-[#4a9bc4] uppercase tracking-wider">{featureBadge}</span>
                  </div>

                  {/* Feature title */}
                  <h3 className="text-lg sm:text-xl font-bold text-white mb-1.5">
                    {featureTitle}
                  </h3>

                  {/* Feature description */}
                  <p className="text-gray-400 text-xs leading-relaxed">
                    {featureDescription}
                  </p>

                  {/* Bottom decoration line */}
                  <div className="absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-[#3A80A3]/50 to-transparent"></div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom accent line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#3A80A3]/50 to-transparent"></div>
      </div>
    </section>
  );
}

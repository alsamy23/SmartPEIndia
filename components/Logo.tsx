import React from 'react';
import emblemImg from '../src/assets/images/smart_pe_emblem.png';
import fullLogoImg from '../src/assets/images/smart_pe_logo_full.png';

interface LogoProps {
  className?: string;
  showText?: boolean;
  showTagline?: boolean;
  showDescriptor?: boolean;
  variant?: 'light' | 'dark' | 'color';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  layout?: 'horizontal' | 'stacked';
  customLogoUrl?: string | null;
  customSchoolName?: string | null;
}

const Logo: React.FC<LogoProps> = ({
  className = '',
  showText = true,
  showTagline = true,
  showDescriptor = false,
  variant = 'color',
  size = 'md',
  layout = 'horizontal',
  customLogoUrl,
  customSchoolName
}) => {
  const isLight = variant === 'light';

  const emblemSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const stackedSizes = {
    sm: 'w-24 h-24',
    md: 'w-32 h-32',
    lg: 'w-40 h-40',
    xl: 'w-48 h-48'
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl md:text-2xl'
  };

  const taglineSizes = {
    sm: 'text-[8px] min-[360px]:text-[8.5px] sm:text-[9px]',
    md: 'text-[8.5px] min-[360px]:text-[9px] sm:text-[10px]',
    lg: 'text-[9.5px] min-[360px]:text-[10px] sm:text-[11px]',
    xl: 'text-[11px] sm:text-xs'
  };

  const emblemPixels = {
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64
  };

  const stackedPixels = {
    sm: 96,
    md: 128,
    lg: 160,
    xl: 192
  };

  const hasCustomLogo = Boolean(customLogoUrl);
  const displayName = customSchoolName || 'SMART PE INDIA';

  if (layout === 'stacked' && !hasCustomLogo) {
    return (
      <div
        className={`inline-flex items-center justify-center select-none rounded-2xl bg-white overflow-hidden ${
          isLight ? 'p-2 border-2 border-[#D4A017] shadow-[0_4px_18px_rgba(13,43,82,0.28)]' : 'p-1'
        } ${stackedSizes[size]} ${className}`}
      >
        <img
          src={fullLogoImg}
          alt="SmartPE India Logo - Plan Smarter. Teach Better."
          width={stackedPixels[size]}
          height={stackedPixels[size]}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none min-w-0 max-w-full ${className}`}>
      <div
        className={`relative flex items-center justify-center flex-shrink-0 rounded-lg bg-white overflow-hidden ${emblemSizes[size]}`}
      >
        <img
          src={hasCustomLogo ? customLogoUrl! : emblemImg}
          alt={hasCustomLogo ? `${displayName} - SmartPE India Logo` : 'SmartPE India Logo - Plan Smarter. Teach Better.'}
          width={emblemPixels[size]}
          height={emblemPixels[size]}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="w-full h-full object-contain rounded-lg"
        />
      </div>

      {showText && (
        <div className="flex flex-col justify-center leading-tight min-w-0 flex-1 overflow-hidden">
          <div className={`font-display font-black tracking-[0.01em] truncate ${textSizes[size]} ${isLight ? 'text-white' : 'text-[#0D2B52]'}`}>
            {displayName}
          </div>
          {showTagline && (
            <p className={`flex items-center gap-1.5 font-bold tracking-normal mt-0.5 leading-snug whitespace-nowrap ${taglineSizes[size]} ${isLight ? 'text-white/90' : 'text-[#0D2B52]'}`}>
              {!customSchoolName && <span aria-hidden="true" className="h-px w-3 shrink-0 bg-[#D4A017]" />}
              <span>{customSchoolName ? 'Your Digital PE Department' : 'Plan Smarter. Teach Better.'}</span>
            </p>
          )}
          {showDescriptor && !customSchoolName && (
            <p className={`text-[10px] font-semibold mt-0.5 leading-snug truncate ${isLight ? 'text-white/90' : 'text-[#333333]/80'}`}>
              Your Digital PE Department
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;

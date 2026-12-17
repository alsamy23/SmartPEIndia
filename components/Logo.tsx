import React from 'react';
import logoImg from '../src/assets/images/smart_pe_logo_1784962262385.jpg';

interface LogoProps {
  className?: string;
  showText?: boolean;
  showDescriptor?: boolean;
  variant?: 'light' | 'dark' | 'color';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  customLogoUrl?: string | null;
  customSchoolName?: string | null;
}

const Logo: React.FC<LogoProps> = ({
  className = '',
  showText = true,
  showDescriptor = false,
  variant = 'color',
  size = 'md',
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

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl md:text-2xl'
  };

  const taglineSizes = {
    sm: 'text-[8.5px] sm:text-[9px]',
    md: 'text-[9px] sm:text-[10px]',
    lg: 'text-[10px] sm:text-[11px]',
    xl: 'text-xs'
  };

  const hasCustomLogo = Boolean(customLogoUrl);
  const displayName = customSchoolName || 'SmartPE India';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none min-w-0 max-w-full overflow-hidden ${className}`}>
      <div
        className={`relative flex items-center justify-center flex-shrink-0 rounded-xl bg-white p-0.5 border-2 border-[#D4AF37] shadow-[0_0_14px_rgba(212,175,55,0.38)] overflow-hidden ${emblemSizes[size]}`}
      >
        {hasCustomLogo ? (
          <img
            src={customLogoUrl!}
            alt={`${displayName} - SmartPE India Logo`}
            className="w-full h-full object-contain rounded-lg brightness-[1.10] contrast-[1.06] saturate-[1.08]"
          />
        ) : logoImg ? (
          <img
            src={logoImg}
            alt="SmartPE India Logo - Plan Smarter Teach Better"
            className="w-full h-full object-contain rounded-lg scale-[1.06] brightness-[1.14] contrast-[1.08] saturate-[1.14]"
          />
        ) : (
          <svg viewBox="0 0 100 115" className="w-full h-full brightness-[1.10]" aria-label="SmartPE India Logo - Plan Smarter Teach Better">
            <path d="M 50,4 L 92,18 V 58 C 92,84 72,104 50,111 C 28,104 8,84 8,58 V 18 Z" fill="#0B192C" stroke="#D4AF37" strokeWidth="6" />
            <path d="M 54,26 C 56.5,26 58.5,24 58.5,21.5 C 58.5,19 56.5,17 54,17 C 51.5,17 49.5,19 49.5,21.5 C 49.5,24 51.5,26 54,26 Z M 68,36 L 57,32 L 51,26 C 49.5,24.5 47,24.5 45.5,26 L 37,34.5 C 36,35.5 36,37 37,38 C 38,39 39.5,39 40.5,38 L 47,31.5 L 45,43 L 34,49 C 32.5,49.8 32,51.5 32.8,53 C 33.6,54.5 35.3,55 36.8,54.2 L 47,48.5 L 53.5,68 C 54,69.5 55.5,70.5 57,70 C 58.5,69.5 59.5,68 59,66.5 L 53.5,49.5 L 61,42 L 67,53 C 67.8,54.5 69.5,55 71,54.2 C 72.5,53.4 73,51.7 72.2,50.2 L 65.5,38 Z" fill="#D4AF37" />
          </svg>
        )}
      </div>

      {showText && (
        <div className="flex flex-col justify-center leading-tight min-w-0 flex-1 overflow-hidden">
          <div className={`font-black tracking-tight truncate ${textSizes[size]} ${isLight ? 'text-white' : 'text-[#0B192C]'}`}>
            {displayName}
          </div>
          <p className={`font-extrabold uppercase tracking-[0.04em] sm:tracking-wider mt-0.5 leading-snug truncate ${taglineSizes[size]} ${isLight ? 'text-[#D4AF37]' : 'text-[#0B192C]'}`}>
            {customSchoolName ? 'Your Digital PE Department' : 'PLAN SMARTER. TEACH BETTER.'}
          </p>
          {showDescriptor && !customSchoolName && (
            <p className={`text-[10px] font-semibold mt-0.5 leading-snug truncate ${isLight ? 'text-white/90' : 'text-[#0B192C]/80'}`}>
              Your Digital PE Department
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;

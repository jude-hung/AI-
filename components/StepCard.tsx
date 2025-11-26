import React from 'react';

interface StepCardProps {
  step: number;
  title: string;
  subtitle: string;
  isActive: boolean;
  imageSrc?: string;
  onClick: () => void;
  disabled?: boolean;
}

const StepCard: React.FC<StepCardProps> = ({
  step,
  title,
  subtitle,
  isActive,
  imageSrc,
  onClick,
  disabled
}) => {
  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={`
        relative overflow-hidden rounded-2xl h-40 transition-all duration-500 cursor-pointer border
        ${disabled ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-105'}
        ${isActive 
          ? 'w-3/5 shadow-2xl border-primary/50 transform rotate-0 z-10 bg-white ring-2 ring-primary ring-offset-2' 
          : 'w-2/5 shadow-md border-gray-200 bg-gray-50 text-gray-400 transform scale-95 z-0'
        }
        ${!isActive && step === 1 ? 'rotate-[-3deg] origin-bottom-right' : ''}
        ${!isActive && step === 2 ? 'rotate-[3deg] origin-bottom-left' : ''}
      `}
    >
      {/* Background Image Preview */}
      {imageSrc && (
        <div className="absolute inset-0 z-0">
            <img src={imageSrc} alt="preview" className="w-full h-full object-cover opacity-20" />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent" />
        </div>
      )}

      <div className="relative z-10 p-6 flex flex-col justify-between h-full">
        <div className="flex justify-between items-start">
          <span className={`text-4xl font-black ${isActive ? 'text-primary' : 'text-gray-300'}`}>
            0{step}
          </span>
          {isActive && (
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          )}
        </div>
        
        <div>
          <h3 className={`font-bold text-lg leading-tight ${isActive ? 'text-gray-900' : 'text-gray-500'}`}>
            {title}
          </h3>
          <p className={`text-xs mt-1 ${isActive ? 'text-gray-500' : 'text-gray-400'}`}>
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};

export default StepCard;
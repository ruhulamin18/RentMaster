import React from 'react';

interface AdminRestrictedCardProps {
  badge: string;
  title: string;
  description: string;
  buttonLabel: string;
  icon: React.ReactNode;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const AdminRestrictedCard: React.FC<AdminRestrictedCardProps> = ({
  badge,
  title,
  description,
  buttonLabel,
  icon,
  onSignIn,
}) => {
  return (
    <div className="py-12 sm:py-16 px-4 text-center space-y-6 max-w-xl mx-auto">
      <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
        {icon}
      </div>
      <div>
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200/60">
          {badge}
        </span>
        <h3 className="text-2xl font-black text-slate-900 tracking-tight mt-3">{title}</h3>
        <p className="text-slate-500 font-medium text-xs sm:text-sm mt-2">{description}</p>
      </div>
      <button
        type="button"
        onClick={onSignIn}
        className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3.5 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all inline-flex items-center gap-2"
      >
        {buttonLabel}
      </button>
    </div>
  );
};

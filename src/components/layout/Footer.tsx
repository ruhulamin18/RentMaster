import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-12 sm:mt-20 pb-12 sm:pb-20 text-center no-print px-4 sm:px-6">
      <div className="max-w-6xl mx-auto border-t border-slate-200 pt-6 sm:pt-10 flex flex-col items-center gap-3 sm:gap-4">
        <p className="text-slate-400 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.3em] sm:tracking-[0.4em]">
          Digital Property Asset Management &bull; Enterprise Edition
        </p>
        <div className="flex items-center gap-3">
          <div className="h-px w-8 bg-slate-200"></div>
          <p className="text-slate-800 text-sm font-black tracking-tighter">
            Developed by <span className="text-indigo-600">Md. Ruhul Amin</span>
          </p>
          <div className="h-px w-8 bg-slate-200"></div>
        </div>
      </div>
    </footer>
  );
};

import React from 'react';
import { ProfileCardData } from '../types';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

interface CardDetailsProps {
  card: ProfileCardData;
  onBack: () => void;
}

export default function CardDetails({ card, onBack }: CardDetailsProps) {
  return (
    <motion.div 
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="absolute inset-0 bg-white z-50 flex flex-col overflow-hidden"
    >
      {/* Top Header */}
      <div className="p-6 flex items-center justify-between border-b border-slate-100 shrink-0">
        <h2 className="text-xl font-bold text-slate-800">تفاصيل الحساب</h2>
        <button 
          onClick={onBack}
          className="w-10 h-10 bg-slate-100 text-slate-700 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors"
          title="رجوع"
        >
          <ArrowRight size={20} />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="flex flex-col items-center text-center">
          {/* Profile Photo */}
          <div className="w-28 h-28 rounded-2xl border-4 border-slate-50 shadow-md bg-white overflow-hidden mb-4">
            {card.profilePhoto ? (
              <img src={card.profilePhoto} alt={card.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-full h-full bg-slate-200 flex items-center justify-center text-slate-400 text-3xl font-bold">
                {card.name ? card.name.charAt(0) : '?'}
              </div>
            )}
          </div>
          
          {/* Name & Subtitles */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center justify-center gap-1.5">
              {card.name}
              {card.isVerified && (
                <span className="text-blue-500 text-base">✓</span>
              )}
            </h1>
            {(!card.cardType || card.cardType === 'platform') && card.username && (
              <p className="text-indigo-600 font-medium mt-1">{card.username}</p>
            )}
            {card.cardType === 'email' && card.emailAddress && (
              <p className="text-rose-600 font-medium mt-1">{card.emailAddress}</p>
            )}
            {card.cardType === 'phone' && card.phoneNumber && (
              <p className="text-emerald-600 font-medium mt-1">{card.phoneNumber}</p>
            )}
          </div>

          {/* Stats Grid */}
          {(!card.cardType || card.cardType === 'platform') && (
            <div className="flex items-center justify-center gap-8 mt-6 py-4 px-6 bg-slate-50 rounded-2xl border border-slate-100/50 w-full max-w-sm">
              <div className="text-center">
                <div className="text-lg font-bold text-slate-900">{card.followers || '0'}</div>
                <div className="text-xs text-slate-400">متابع</div>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div className="text-center">
                <div className="text-lg font-bold text-slate-900">{card.following || '0'}</div>
                <div className="text-xs text-slate-400">يتابع</div>
              </div>
              {card.posts && (
                <>
                  <div className="h-8 w-px bg-slate-200" />
                  <div className="text-center">
                    <div className="text-lg font-bold text-slate-900">{card.posts}</div>
                    <div className="text-xs text-slate-400">منشور</div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Bio */}
          <div className="mt-8 text-right w-full max-w-md">
            <h2 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">النبذة التعريفية</h2>
            <p className="text-slate-600 leading-relaxed text-sm bg-slate-50/50 p-4 rounded-xl border border-slate-100/40 text-center">
              {card.bio || 'لا توجد نبذة حالياً.'}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

import React from 'react';
import { ProfileCardData } from '../types';
import { Phone, Download, Copy, Check, Mail } from 'lucide-react';

interface ProfileCardUIProps {
  card: ProfileCardData;
  showTopIcon?: boolean;
}

export default function ProfileCardUI({ card, showTopIcon = true }: ProfileCardUIProps) {
  const [copied, setCopied] = React.useState(false);

  const fallbackCopyToClipboard = (text: string): boolean => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.width = "2em";
    textArea.style.height = "2em";
    textArea.style.padding = "0";
    textArea.style.border = "none";
    textArea.style.outline = "none";
    textArea.style.boxShadow = "none";
    textArea.style.background = "transparent";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    let success = false;
    try {
      success = document.execCommand('copy');
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
    document.body.removeChild(textArea);
    return success;
  };

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (card.emailAddress) {
      const email = card.emailAddress.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email)
          .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          })
          .catch(() => {
            if (fallbackCopyToClipboard(email)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          });
      } else {
        if (fallbackCopyToClipboard(email)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }
      }
    }
  };

  const handleDownloadVCF = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    const fullName = (card.name || '').trim();
    const nameParts = fullName.split(/\s+/);
    let firstName = fullName;
    let lastName = '';
    if (nameParts.length > 1) {
      lastName = nameParts[nameParts.length - 1];
      firstName = nameParts.slice(0, -1).join(' ');
    }

    const vcardLines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN;CHARSET=UTF-8:${fullName}`,
      `N;CHARSET=UTF-8:${lastName};${firstName};;;`,
    ];

    if (card.phoneNumber) {
      const cleanPhone = card.phoneNumber.trim();
      vcardLines.push(`TEL;TYPE=CELL,VOICE:${cleanPhone}`);
    }

    if (card.whatsappNumber) {
      const cleanWA = card.whatsappNumber.trim();
      vcardLines.push(`TEL;TYPE=WORK,CELL,VOICE:${cleanWA}`);
    }

    if (card.emailAddress) {
      vcardLines.push(`EMAIL;TYPE=PREF,INTERNET:${card.emailAddress.trim()}`);
    }

    if (card.bio) {
      const escapedBio = card.bio
        .replace(/\r?\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');
      vcardLines.push(`NOTE;CHARSET=UTF-8:${escapedBio}`);
    }

    if (card.profilePhoto && card.profilePhoto.startsWith('data:image/')) {
      const match = card.profilePhoto.match(/^data:image\/(\w+);base64,(.+)$/);
      if (match) {
        const imgType = match[1].toUpperCase();
        const base64Str = match[2].replace(/\s/g, '');
        const chunks = base64Str.match(/.{1,72}/g) || [];
        vcardLines.push(`PHOTO;TYPE=${imgType};ENCODING=b:\r\n ${chunks.join('\r\n ')}`);
      }
    }

    vcardLines.push('END:VCARD');

    const vcardString = vcardLines.join('\r\n');
    const blob = new Blob(['\uFEFF' + vcardString], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const safeFilename = fullName.replace(/[\/\\?%*:|"<>\s]/g, '_') || 'contact';
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${safeFilename}.vcf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-[230px] h-[360px] sm:w-[270px] sm:h-[400px] relative mx-auto select-none">
      {/* Card Top Icon - Rectangular, transparent background, supports PNG */}
      {showTopIcon && (
        <div className="absolute -top-26 left-1/2 -translate-x-1/2 h-24 w-56 flex items-center justify-center z-20 overflow-hidden">
          {card.topIcon ? (
            <img src={card.topIcon} alt="Icon" className="max-h-full max-w-full object-contain" draggable={false} />
          ) : (
            <div className="px-5 py-2 bg-indigo-600 text-white text-base font-bold rounded-xl shadow-md">
              ⭐
            </div>
          )}
        </div>
      )}

      {/* Main Card Body */}
      <div className="w-full h-full bg-white rounded-2xl border border-slate-100 shadow-xl flex flex-col overflow-hidden transition-all duration-300">
        {/* Top Profile Photo Area (Generous Padding, Centered, No Cover Photo) */}
        <div className="pt-10 pb-4 flex flex-col items-center shrink-0">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-slate-50 bg-slate-100 overflow-hidden shadow-sm flex items-center justify-center shrink-0">
             {card.profilePhoto ? (
                <img src={card.profilePhoto} alt={card.name} className="w-full h-full object-cover" draggable={false} referrerPolicy="no-referrer" />
             ) : (
                <div className="text-slate-800 text-2xl sm:text-3xl font-bold bg-slate-100 w-full h-full flex items-center justify-center">
                  {card.name ? card.name.charAt(0).toUpperCase() : '?'}
                </div>
             )}
          </div>
        </div>

        {/* Bottom Content */}
        <div className="pt-2 px-4 sm:px-6 flex-1 flex flex-col items-center text-center relative overflow-hidden pb-6">
          {/* Name & Subtitle */}
          <div className="flex flex-col items-center mb-3 shrink-0 w-full">
            <div className="flex items-center gap-1.5 justify-center">
              <h2 className="text-sm sm:text-base font-bold text-slate-800 tracking-tight line-clamp-1">{card.name}</h2>
            </div>
            {(!card.cardType || card.cardType === 'platform') && card.username && (
              <p className="text-indigo-600 font-medium text-[10px] sm:text-xs">{card.username}</p>
            )}
            {card.cardType === 'email' && card.emailAddress && (
              <p className="text-rose-600 font-medium text-[10px] sm:text-xs">{card.emailAddress}</p>
            )}
            {card.cardType === 'phone' && card.phoneNumber && (
              <p className="text-emerald-600 font-medium text-[10px] sm:text-xs">{card.phoneNumber}</p>
            )}
            {card.cardType === 'pdf' && card.username && (
              <p className="text-amber-600 font-medium text-[10px] sm:text-xs">{card.username}</p>
            )}
          </div>

          {/* Bio */}
          {card.cardType !== 'phone' && (
            <p className={`text-slate-500 text-[10px] sm:text-[11px] leading-relaxed mb-3 flex-1 overflow-y-auto px-1 text-center w-full ${(card.cardType === 'email' || card.cardType === 'pdf') ? 'max-h-[50px] sm:max-h-[70px]' : 'max-h-[100px] sm:max-h-[120px]'}`}>
              {card.bio}
            </p>
          )}

          {/* Action Buttons for Email Card */}
          {card.cardType === 'email' && (
            <div className="w-full flex flex-col gap-1.5 mt-auto">
              <button 
                onClick={handleCopyEmail}
                className="flex items-center justify-center gap-1.5 w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl font-bold text-xs sm:text-sm transition-all border border-slate-100"
              >
                {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                <span>{copied ? 'تم نسخ البريد!' : 'نسخ البريد الإلكتروني'}</span>
              </button>
            </div>
          )}

          {/* Action Buttons for PDF Card */}
          {card.cardType === 'pdf' && (
            <div className="w-full flex flex-col gap-1.5 mt-auto shrink-0">
              <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-amber-50/50 border border-amber-100/30 rounded-xl text-amber-800 text-[10px] sm:text-xs font-bold truncate">
                <span>📄</span>
                <span className="truncate">{card.pdfName || 'ملف PDF'}</span>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  if (card.pdfUrl) {
                    const link = document.createElement('a');
                    link.href = card.pdfUrl;
                    link.setAttribute('download', `${card.name || 'document'}.pdf`);
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }
                }}
                disabled={!card.pdfUrl}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-40 disabled:hover:bg-amber-600 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm"
              >
                <Download size={14} />
                <span>تحميل الملف</span>
              </button>
            </div>
          )}

          {/* Action Buttons for Phone Card */}
          {card.cardType === 'phone' && (
            <div className="w-full flex flex-col gap-2 mt-auto">
              <a 
                href={`tel:${card.phoneNumber || ''}`} 
                onClick={(e) => e.stopPropagation()} 
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-xl font-bold text-xs sm:text-sm transition-all border border-emerald-100/50"
              >
                <Phone size={14} />
                <span>الاتصال بالهاتف</span>
              </a>
              <button 
                onClick={handleDownloadVCF}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-600 rounded-xl font-bold text-xs sm:text-sm transition-all border border-sky-100/50"
              >
                <Download size={14} />
                <span>تحميل جهة الاتصال</span>
              </button>
            </div>
          )}

          {/* Stats */}
          {(!card.cardType || card.cardType === 'platform') && (
            <div className="grid grid-cols-3 gap-1 py-3 border-t border-slate-100 shrink-0 w-full mt-auto">
              {card.posts && (
                <div className="text-center">
                  <p className="text-xs sm:text-sm font-bold text-slate-800">{card.posts}</p>
                  <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">منشور</p>
                </div>
              )}
              <div className="text-center">
                <p className="text-xs sm:text-sm font-bold text-slate-800">{card.following}</p>
                <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">نتابعهم</p>
              </div>
              <div className="text-center">
                <p className="text-xs sm:text-sm font-bold text-slate-800">{card.followers}</p>
                <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">متابع</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

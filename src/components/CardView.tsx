import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ProfileCardData } from '../types';
import ProfileCardUI from './ProfileCardUI';
import { Copy } from 'lucide-react';

interface CardViewProps {
  cards: ProfileCardData[];
  onEdit: (index: number) => void;
  onAdd: () => void;
  onOpenDetails: () => void;
  onSettingsRequest: () => void;
  currentIndex: number;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
  cardsStyle: 'stack' | 'grid' | 'list' | 'carousel';
}

function useWindowSize() {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  useEffect(() => {
    function handleResize() {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }
    
    window.addEventListener("resize", handleResize);
    handleResize();
    
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return windowSize;
}

const getWhatsAppLink = (number: string) => {
  if (!number) return '';
  if (number.startsWith('http')) return number;
  const cleanNumber = number.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanNumber}`;
};

export default function CardView({ cards, onEdit, onAdd, onOpenDetails, onSettingsRequest, currentIndex, setCurrentIndex, cardsStyle }: CardViewProps) {
  const { width } = useWindowSize();
  const isMobile = width < 640;
  const isTablet = width >= 640 && width < 1024;

  const [tapCount, setTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [copyClickCount, setCopyClickCount] = useState(0);
  const [lastCopyClickTime, setLastCopyClickTime] = useState(0);
  const [showToast, setShowToast] = useState(false);

  const handleCopyCard = () => {
    const now = Date.now();
    if (now - lastCopyClickTime < 500) {
      const newCount = copyClickCount + 1;
      setCopyClickCount(newCount);
      if (newCount >= 9) { // 9 + 1 = 10 clicks total including the first one
        onSettingsRequest();
        setCopyClickCount(0);
      }
    } else {
      setCopyClickCount(1);
    }
    setLastCopyClickTime(now);

    const currentCard = cards[currentIndex];
    if (!currentCard) return;
    
    let textToCopy = '';
    if (currentCard.cardType === 'phone') {
      textToCopy = `📋 جهة اتصال: ${currentCard.name}
📞 رقم الهاتف: ${currentCard.phoneNumber || 'غير محدد'}
💬 واتساب: ${currentCard.whatsappNumber || 'غير محدد'}
✍️ النبذة: ${currentCard.bio || 'لا توجد'}`;
    } else if (currentCard.cardType === 'email') {
      textToCopy = `📋 جهة اتصال: ${currentCard.name}
✉️ البريد الإلكتروني: ${currentCard.emailAddress || 'غير محدد'}
✍️ النبذة: ${currentCard.bio || 'لا توجد'}`;
    } else if (currentCard.cardType === 'pdf') {
      textToCopy = `📋 مستند: ${currentCard.name}
📄 نوع الملف: ${currentCard.pdfName || 'ملف PDF'}
🔗 رابط التحميل: ${currentCard.pdfUrl ? (currentCard.pdfUrl.startsWith('data:') ? 'مرفق داخل الكارت' : currentCard.pdfUrl) : 'غير محدد'}
✍️ النبذة: ${currentCard.bio || 'لا توجد'}`;
    } else {
      textToCopy = `📋 بطاقة شخصية: ${currentCard.name}
👤 اسم المستخدم: ${currentCard.username || 'غير محدد'}
✍️ النبذة: ${currentCard.bio || 'لا توجد'}
🔗 الرابط: ${currentCard.followLink || currentCard.visitLink || 'لا يوجد'}`;
    }

    const fallbackCopyTextToClipboard = (text: string): boolean => {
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
        if (success) {
          setShowToast(true);
          setTimeout(() => setShowToast(false), 2000);
        }
      } catch (err) {
        console.error('Fallback copy failed', err);
      }
      document.body.removeChild(textArea);
      return success;
    };

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      fallbackCopyTextToClipboard(textToCopy);
      return;
    }

    navigator.clipboard.writeText(textToCopy)
      .then(() => {
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
      })
      .catch(() => {
        fallbackCopyTextToClipboard(textToCopy);
      });
  };

  const handleCardTap = () => {
    const now = Date.now();
    if (now - lastTapTime < 400) { // 400ms window for rapid taps
      const newTapCount = tapCount + 1;
      setTapCount(newTapCount);
      if (newTapCount >= 10) { // 10th tap
        onEdit(currentIndex);
        setTapCount(0);
      }
    } else {
      setTapCount(1);
    }
    setLastTapTime(now);
  };

  const swipeConfidenceThreshold = 5000;
  const swipePower = (offset: number, velocity: number) => {
    return Math.abs(offset) * velocity;
  };

  const paginate = (newDirection: number) => {
    setCurrentIndex((prevIndex) => {
       let nextIndex = prevIndex + newDirection;
       if (nextIndex < 0) nextIndex = cards.length - 1;
       if (nextIndex >= cards.length) nextIndex = 0;
       return nextIndex;
    });
  };

  if (cards.length === 0) {
    return (
      <div className="flex items-center justify-center h-full flex-col">
        <p className="text-gray-500 mb-6">لا توجد بطاقات حتى الآن.</p>
      </div>
    );
  }

  const getCardOffset = (index: number) => {
    let diff = index - currentIndex;
    const half = cards.length / 2;
    if (diff > half) diff -= cards.length;
    if (diff < -half) diff += cards.length;
    return diff;
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center gap-6 py-6 px-4">
       
       <div 
         className="relative w-full max-w-full h-[448px] sm:h-[488px] mt-8 translate-y-4 flex items-center justify-center perspective-[1200px]"
       >
          {cards.map((card, index) => {
            const diff = getCardOffset(index);
            
            // Only render cards that are close to the current index
            const absDiff = Math.abs(diff);
            if (absDiff > 4) return null;
 
            const isCenter = diff === 0;
            const sign = Math.sign(diff) || 1;
            
            let offsetMultiplier = isMobile ? 0.6 : (isTablet ? 0.8 : 1);
 
            let scale = 1.0;
            let opacity = 1;
            let xOffset = 0;
            let yOffset = 0;
            let rotate = 0;

            if (cardsStyle === 'stack') {
              rotate = diff * -5;
              if (absDiff === 1) {
                scale = 0.9;
                xOffset = sign * -200 * offsetMultiplier;
                rotate = sign * -12;
              } else if (absDiff === 2) {
                scale = 0.8;
                xOffset = sign * -350 * offsetMultiplier;
                rotate = sign * -18;
              } else if (absDiff === 3) {
                scale = 0.7;
                xOffset = sign * -480 * offsetMultiplier;
                rotate = sign * -22;
              } else if (absDiff === 4) {
                scale = 0.6;
                opacity = 0;
                xOffset = sign * -600 * offsetMultiplier;
                rotate = sign * -25;
              }
            } else if (cardsStyle === 'carousel') {
              if (absDiff === 1) {
                scale = 0.85;
                xOffset = sign * -320 * offsetMultiplier;
              } else if (absDiff === 2) {
                scale = 0.7;
                xOffset = sign * -550 * offsetMultiplier;
              } else if (absDiff === 3) {
                scale = 0.55;
                xOffset = sign * -750 * offsetMultiplier;
                opacity = 0.5;
              } else if (absDiff === 4) {
                scale = 0.4;
                opacity = 0;
                xOffset = sign * -900 * offsetMultiplier;
              }
            } else if (cardsStyle === 'list') {
              if (absDiff === 1) {
                scale = 0.9;
                yOffset = sign * 180;
                opacity = 0.8;
              } else if (absDiff === 2) {
                scale = 0.8;
                yOffset = sign * 340;
                opacity = 0.6;
              } else if (absDiff === 3) {
                scale = 0.7;
                yOffset = sign * 480;
                opacity = 0;
              } else if (absDiff === 4) {
                opacity = 0;
              }
            } else if (cardsStyle === 'grid') {
              // 2x2 grid logic (0, 1, 2, 3)
              if (diff >= 0 && diff <= 3) {
                scale = 0.45;
                opacity = 1;
                const row = Math.floor(diff / 2); // 0 or 1
                const col = diff % 2; // 0 or 1
                // For RTL: col 0 is right, col 1 is left
                xOffset = col === 0 ? 160 * offsetMultiplier : -160 * offsetMultiplier;
                yOffset = row === 0 ? -120 : 160;
              } else {
                opacity = 0;
                scale = 0;
              }
            }
 
            return (
              <motion.div
                key={card.id}
                className="absolute"
                initial={false}
                animate={{
                  x: xOffset,
                  y: yOffset,
                  scale: scale,
                  opacity: opacity,
                  rotateY: rotate,
                  zIndex: 50 - absDiff
                }}
                transition={{ type: "spring", stiffness: 350, damping: 35 }}
                drag={isCenter ? true : false}
                dragDirectionLock={true}
                dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                dragElastic={{ 
                  top: 0.6, 
                  bottom: (
                    (card.cardType === 'phone' && card.whatsappNumber && card.whatsappNumber.trim()) ||
                    (card.cardType === 'email' && card.emailAddress && card.emailAddress.trim()) ||
                    (card.cardType === 'pdf' && card.pdfUrl && card.pdfUrl.trim()) ||
                    (card.cardType !== 'phone' && card.cardType !== 'email' && card.cardType !== 'pdf' && card.visitLink && card.visitLink.trim())
                  ) ? 0.6 : 0, 
                  left: 0.6, 
                  right: 0.6 
                }}
                onDragEnd={(e, { offset, velocity }) => {
                  const swipeX = swipePower(offset.x, velocity.x);
                  const swipeY = swipePower(offset.y, velocity.y);
                  
                  if (swipeY < -swipeConfidenceThreshold && Math.abs(offset.y) > Math.abs(offset.x)) {
                    // Swipe up -> open details
                    onOpenDetails();
                  } else if (swipeY > swipeConfidenceThreshold && Math.abs(offset.y) > Math.abs(offset.x)) {
                    // Swipe down -> Open WhatsApp link / compose email / visit link / download PDF
                    if (card.cardType === 'phone' && card.whatsappNumber && card.whatsappNumber.trim()) {
                      const link = getWhatsAppLink(card.whatsappNumber);
                      window.open(link, '_blank', 'noopener,noreferrer');
                    } else if (card.cardType === 'email' && card.emailAddress && card.emailAddress.trim()) {
                      window.location.href = `mailto:${card.emailAddress}`;
                    } else if (card.cardType === 'pdf' && card.pdfUrl && card.pdfUrl.trim()) {
                      const link = document.createElement('a');
                      link.href = card.pdfUrl;
                      link.setAttribute('download', `${card.name || 'document'}.pdf`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } else if (card.cardType !== 'phone' && card.cardType !== 'email' && card.cardType !== 'pdf' && card.visitLink && card.visitLink.trim()) {
                      window.open(card.visitLink, '_blank', 'noopener,noreferrer');
                    }
                  } else if (swipeX < -swipeConfidenceThreshold) {
                    paginate(-1); // Swipe left -> prev
                  } else if (swipeX > swipeConfidenceThreshold) {
                    paginate(1); // Swipe right -> next
                  }
                }}
                onClick={() => {
                  if (!isCenter) {
                    paginate(diff);
                  } else {
                    handleCardTap();
                  }
                }}
                style={{ cursor: isCenter ? 'grab' : 'pointer' }}
              >
                <div className={`relative ${isCenter ? "" : "pointer-events-none"}`}>
                  <ProfileCardUI card={card} showTopIcon={isCenter} />
                  {!isCenter && (
                    <div 
                      className="absolute inset-0 bg-white rounded-2xl pointer-events-none transition-all duration-300 z-30"
                      style={{ 
                        opacity: absDiff === 1 ? 0.48 : 
                                 absDiff === 2 ? 0.72 : 
                                 absDiff === 3 ? 0.88 : 0.96 
                      }}
                    />
                  )}
                </div>
              </motion.div>
            );
          })}
       </div>

       {/* Bottom Buttons: السابق، نسخ، التالي */}
       <div className="flex items-center gap-3 mt-6 sm:mt-10 z-50">
         <button 
           onClick={() => paginate(-1)}
           className="px-6 py-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-indigo-600 font-bold rounded-xl border border-slate-200/80 shadow-sm transition-all text-sm flex items-center gap-1 active:scale-95"
         >
           السابق
         </button>

         <button 
           onClick={handleCopyCard}
           className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md  hover:shadow-lg transition-all text-sm flex items-center gap-1.5 active:scale-95 touch-none select-none"
         >
           <Copy size={16} />
           <span>نسخ</span>
         </button>

         <button 
           onClick={() => paginate(1)}
           className="px-6 py-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-indigo-600 font-bold rounded-xl border border-slate-200/80 shadow-sm transition-all text-sm flex items-center gap-1 active:scale-95"
         >
           التالي
         </button>
       </div>

       {/* Copy Toast Notification */}
       <AnimatePresence>
         {showToast && (
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0, y: 10 }}
             className="absolute bottom-24 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg z-50 flex items-center gap-1.5"
           >
             <span>✅</span>
             <span>تم نسخ معلومات البطاقة بنجاح!</span>
           </motion.div>
         )}
       </AnimatePresence>
    </div>
  );
}

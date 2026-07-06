import React, { useState, useEffect } from 'react';
import { ProfileCardData } from '../types';
import ProfileCardUI from './ProfileCardUI';
import { db } from '../lib/firebase';
import { doc, writeBatch } from 'firebase/firestore';
import { 
  User, 
  Image as ImageIcon,
  Phone,
  Mail, 
  Upload, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Plus, 
  X, 
  Save,
  CheckCircle2,
  FileText,
  Check,
  CheckSquare,
  Square,
  ArrowLeft
} from 'lucide-react';

interface CardsManagerProps {
  cards: ProfileCardData[];
  onCardsChange: (newCards: ProfileCardData[]) => void;
  onSaveCard: (card: ProfileCardData, index: number | null) => void;
  onDeleteCard: (index: number) => void | Promise<boolean>;
  onClose: () => void;
}

const emptyCard: ProfileCardData = {
  id: '',
  name: '',
  username: '',
  bio: '',
  followers: '',
  following: '',
  coverPhoto: '',
  profilePhoto: '',
  followLink: '',
  visitLink: '',
  isVerified: false,
  socialLinks: {},
};

export default function CardsManager({ cards, onCardsChange, onSaveCard, onDeleteCard, onClose }: CardsManagerProps) {
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState<ProfileCardData>(emptyCard);
  const [isSaved, setIsSaved] = useState(false);
  const [isSelectingType, setIsSelectingType] = useState(false);
  
  // Bulk selection states
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleteMode, setIsBulkDeleteMode] = useState(false);

  useEffect(() => {
    if (selectedCardIndex !== null && cards[selectedCardIndex]) {
      setFormData(cards[selectedCardIndex]);
      setIsSelectingType(false);
    } else {
      setFormData({ ...emptyCard, cardType: undefined });
      setIsSelectingType(true);
    }
    setIsSaved(false);
  }, [selectedCardIndex, cards]);

  const handleSelectCard = (index: number | null) => {
    setSelectedCardIndex(index);
  };

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      const newCards = [...cards];
      const temp = newCards[index];
      newCards[index] = newCards[index - 1];
      newCards[index - 1] = temp;
      onCardsChange(newCards);
      if (selectedCardIndex === index) setSelectedCardIndex(index - 1);
      else if (selectedCardIndex === index - 1) setSelectedCardIndex(index);
    }
  };

  const handleMoveDown = (index: number) => {
    if (index < cards.length - 1) {
      const newCards = [...cards];
      const temp = newCards[index];
      newCards[index] = newCards[index + 1];
      newCards[index + 1] = temp;
      onCardsChange(newCards);
      if (selectedCardIndex === index) setSelectedCardIndex(index + 1);
      else if (selectedCardIndex === index + 1) setSelectedCardIndex(index);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setIsSaved(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldName: keyof ProfileCardData) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, [fieldName]: reader.result as string }));
        setIsSaved(false);
      };
      reader.readAsDataURL(file);
    }
  };

  // PDF file upload handler
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
        alert('يرجى اختيار ملف PDF صالح فقط!');
        return;
      }
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        alert('حجم الملف كبير جداً! الحد الأقصى هو 2 ميجابايت لضمان استقرار التخزين السحابي.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ 
          ...prev, 
          pdfUrl: reader.result as string,
          pdfName: prev.pdfName || file.name.replace('.pdf', '')
        }));
        setIsSaved(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onSaveCard(formData, selectedCardIndex);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleDelete = async () => {
    if (selectedCardIndex !== null) {
      const deleted = await onDeleteCard(selectedCardIndex);
      if (deleted !== false) {
        setSelectedCardIndex(null);
      }
    }
  };

  // Bulk selection functions
  const handleToggleSelectCard = (e: React.MouseEvent, cardId: string) => {
    e.stopPropagation();
    const newSelected = new Set(selectedIds);
    if (newSelected.has(cardId)) {
      newSelected.delete(cardId);
    } else {
      newSelected.add(cardId);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === cards.length) {
      setSelectedIds(new Set());
    } else {
      const allIds = cards.map((c, i) => c.id || String(i));
      setSelectedIds(new Set(allIds));
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    const confirmDelete = window.confirm(`هل أنت متأكد من حذف ${selectedIds.size} بطاقات محددة نهائياً من العرض وإرسالها لسلة المهملات؟`);
    if (!confirmDelete) return;

    try {
      const cardsToRemove: ProfileCardData[] = [];
      const remainingCards: ProfileCardData[] = [];

      cards.forEach((card, index) => {
        const id = card.id || String(index);
        if (selectedIds.has(id)) {
          cardsToRemove.push(card);
        } else {
          remainingCards.push(card);
        }
      });

      // Update Parent State
      onCardsChange(remainingCards);

      // Save to Recycle Bin (local storage)
      try {
        const deletedCardsStr = localStorage.getItem("deleted_cards") || "[]";
        const deletedCards = JSON.parse(deletedCardsStr);
        const now = new Date().toISOString();
        cardsToRemove.forEach(card => {
          deletedCards.push({ ...card, deletedAt: now });
        });
        localStorage.setItem("deleted_cards", JSON.stringify(deletedCards));
      } catch (err) {
        console.error("Error saving to recycle bin:", err);
      }

      // Delete from Firestore
      const batch = writeBatch(db);
      cardsToRemove.forEach(card => {
        if (card.id) {
          const docRef = doc(db, "cards", card.id);
          batch.delete(docRef);
        }
      });
      await batch.commit();

      setSelectedIds(new Set());
      setSelectedCardIndex(null);
      setIsBulkDeleteMode(false);
      alert('تم حذف البطاقات المحددة بنجاح.');
    } catch (e) {
      console.error("Bulk delete error:", e);
      alert('حدث خطأ أثناء محاولة الحذف الجماعي.');
    }
  };

  return (
    <div className="w-full h-full bg-slate-50 flex overflow-hidden text-slate-800 font-sans" dir="rtl">
      
      {/* Right Sidebar - Card List (Monochrome Style) */}
      <div className="w-1/4 min-w-[240px] max-w-[320px] bg-white border-l border-slate-200/60 flex flex-col h-full shadow-[2px_0_10px_rgba(0,0,0,0.01)] z-10 relative">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">قائمة البطاقات</h2>
            <p className="text-[10px] sm:text-xs text-slate-400">إدارة وترتيب البطاقات الحالية</p>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-slate-50 hover:bg-slate-900 text-slate-500 hover:text-white rounded-full transition-colors border border-slate-200/30"
            title="إغلاق"
          >
            <X size={16} />
          </button>
        </div>

        {/* Bulk Action Controls */}
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between gap-2">
          <button 
            onClick={() => {
              setIsBulkDeleteMode(!isBulkDeleteMode);
              setSelectedIds(new Set());
            }}
            className={`text-xs font-bold py-1.5 px-3 rounded-lg border transition-all ${isBulkDeleteMode ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200/80 hover:bg-slate-50'}`}
          >
            {isBulkDeleteMode ? 'إلغاء التحديد الجماعي' : 'تحديد متعدد للحذف'}
          </button>

          {isBulkDeleteMode && cards.length > 0 && (
            <button 
              onClick={handleSelectAll}
              className="text-[11px] font-bold text-slate-600 hover:text-slate-900 transition-colors"
            >
              {selectedIds.size === cards.length ? 'إلغاء الكل' : 'تحديد الكل'}
            </button>
          )}
        </div>

        {/* Create New Card Button */}
        <div className="p-4 border-b border-slate-50">
           <button 
             onClick={() => handleSelectCard(null)}
             className={`w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all text-xs border ${selectedCardIndex === null ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'}`}
           >
             <Plus size={15} /> إنشاء بطاقة تعريف
           </button>
        </div>

        {/* List of Cards */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 pb-20">
          {cards.map((card, index) => {
            const id = card.id || String(index);
            const isSelectedForEdit = selectedCardIndex === index;
            const isChecked = selectedIds.has(id);

            return (
              <div 
                key={id}
                className={`p-3 rounded-xl border transition-all cursor-pointer group flex items-center gap-3 relative ${isSelectedForEdit ? 'border-slate-900 bg-slate-50/50' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                onClick={() => {
                  if (isBulkDeleteMode) {
                    const newSelected = new Set(selectedIds);
                    if (newSelected.has(id)) newSelected.delete(id);
                    else newSelected.add(id);
                    setSelectedIds(newSelected);
                  } else {
                    handleSelectCard(index);
                  }
                }}
              >
                {/* Selection Checkbox */}
                {isBulkDeleteMode && (
                  <button 
                    onClick={(e) => handleToggleSelectCard(e, id)}
                    className="text-slate-400 hover:text-slate-900 shrink-0 transition-colors"
                  >
                    {isChecked ? (
                      <CheckSquare size={18} className="text-slate-900" />
                    ) : (
                      <Square size={18} />
                    )}
                  </button>
                )}

                <div className="w-9 h-9 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200/50 flex items-center justify-center">
                   {card.profilePhoto ? (
                     <img src={card.profilePhoto} alt={card.name} className="w-full h-full object-cover" />
                   ) : (
                     <div className="text-xs font-bold text-slate-500">
                       {card.name ? card.name.charAt(0).toUpperCase() : '?'}
                     </div>
                   )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs text-slate-900 truncate">{card.name || 'بدون اسم'}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {card.cardType === 'phone' ? 'رقم هاتف' : card.cardType === 'email' ? 'بريد إلكتروني' : card.cardType === 'pdf' ? (card.pdfName || 'ملف PDF') : '@username'}
                  </div>
                </div>

                {/* Micro Drag & Move Order helper (if not in bulk mode) */}
                {!isBulkDeleteMode && (
                  <span className="text-[9px] font-mono text-slate-300 group-hover:text-slate-400 font-bold">
                    #{index + 1}
                  </span>
                )}
              </div>
            );
          })}
          
          {cards.length === 0 && (
             <div className="text-center py-12 text-slate-400 text-xs">
                لا توجد بطاقات حالياً
             </div>
          )}
        </div>

        {/* Floating Bulk Delete Action Bar */}
        {isBulkDeleteMode && selectedIds.size > 0 && (
          <div className="absolute bottom-4 left-4 right-4 p-3 bg-slate-900 text-white rounded-xl shadow-lg border border-slate-800 flex items-center justify-between gap-2 animate-fade-in z-20">
            <span className="text-xs font-bold font-mono">{selectedIds.size} بطاقات محددة</span>
            <button 
              onClick={handleDeleteSelected}
              className="py-1 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Trash2 size={13} />
              <span>حذف المحدد</span>
            </button>
          </div>
        )}
      </div>

      {/* Middle Content - Form & Select Area (Monochrome Redesign) */}
      <div className="flex-1 border-l border-slate-200/60 bg-white h-full overflow-y-auto flex flex-col relative z-0">
        <div className="p-6 sm:p-10 flex-1 w-full max-w-3xl mx-auto flex flex-col justify-start">
          
          {/* Header of Form Section */}
          <div className="flex items-center justify-between mb-8 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              {/* Back Button to clear selection and go back to new list creation or cards view */}
              {selectedCardIndex !== null && (
                <button 
                  onClick={() => handleSelectCard(null)}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition-all border border-slate-200/20"
                  title="العودة لإنشاء بطاقة جديدة"
                >
                  <ArrowLeft size={16} />
                </button>
              )}
              <div>
                 <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                   {selectedCardIndex !== null ? 'تعديل بيانات البطاقة' : 'إنشاء بطاقة تعريفية'}
                 </h2>
                 <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                   {selectedCardIndex !== null ? 'قم بتحديث وتحرير الحقول المخصصة للبطاقة المحددة.' : 'اختر نوع البطاقة واملأ البيانات لإنشاء كارت تعريف جديد.'}
                 </p>
              </div>
            </div>

            {selectedCardIndex !== null && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 border border-slate-200/60 p-1 bg-slate-50/50 rounded-lg">
                   <button 
                     onClick={() => handleMoveUp(selectedCardIndex)}
                     disabled={selectedCardIndex === 0}
                     className="p-1.5 text-slate-600 hover:bg-white rounded-md disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                     title="تحريك لأعلى"
                   >
                     <ChevronUp size={14} />
                   </button>
                   <button 
                     onClick={() => handleMoveDown(selectedCardIndex)}
                     disabled={selectedCardIndex === cards.length - 1}
                     className="p-1.5 text-slate-600 hover:bg-white rounded-md disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                     title="تحريك لأسفل"
                   >
                     <ChevronDown size={14} />
                   </button>
                </div>
                <button 
                  onClick={handleDelete}
                  className="p-2 text-rose-600 hover:bg-rose-50 border border-rose-100 hover:border-rose-200 rounded-lg transition-colors"
                  title="حذف البطاقة"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Core Navigation/State Area */}
          {isSelectingType ? (
            <div className="flex flex-col items-center justify-center py-8 animate-fade-in">
               <h3 className="text-sm sm:text-base font-bold text-slate-800 mb-6 text-center">اختر نمط ونوع بطاقة العرض الرقمية الجديدة:</h3>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl">
                  {/* Option 1: Platform Card */}
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'platform' })); setIsSelectingType(false); }}
                     className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 hover:shadow-sm transition-all group text-right cursor-pointer"
                  >
                     <div className="w-11 h-11 bg-slate-50 text-slate-800 rounded-xl flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition-all shrink-0 border border-slate-200/30">
                        <User size={20} />
                     </div>
                     <div className="min-w-0">
                       <span className="block font-bold text-xs sm:text-sm text-slate-900">منصة تواصل</span>
                       <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">روابط وإحصائيات تواصل اجتماعي مخصصة.</span>
                     </div>
                  </button>

                  {/* Option 2: Email Card */}
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'email' })); setIsSelectingType(false); }}
                     className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 hover:shadow-sm transition-all group text-right cursor-pointer"
                  >
                     <div className="w-11 h-11 bg-slate-50 text-slate-800 rounded-xl flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition-all shrink-0 border border-slate-200/30">
                        <Mail size={20} />
                     </div>
                     <div className="min-w-0">
                       <span className="block font-bold text-xs sm:text-sm text-slate-900">بريد إلكتروني</span>
                       <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">كارت مخصص للمراسلات المباشرة والبريد.</span>
                     </div>
                  </button>

                  {/* Option 3: Phone Card */}
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'phone' })); setIsSelectingType(false); }}
                     className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 hover:shadow-sm transition-all group text-right cursor-pointer"
                  >
                     <div className="w-11 h-11 bg-slate-50 text-slate-800 rounded-xl flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition-all shrink-0 border border-slate-200/30">
                        <Phone size={20} />
                     </div>
                     <div className="min-w-0">
                       <span className="block font-bold text-xs sm:text-sm text-slate-900">رقم هاتف وواتساب</span>
                       <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">اتصال ومحادثات ومزامنة جهة اتصال VCF.</span>
                     </div>
                  </button>

                  {/* Option 4: PDF Card (CV, Catalog, Company Profile) */}
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'pdf', pdfName: 'سيرة ذاتية (CV)' })); setIsSelectingType(false); }}
                     className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 hover:shadow-sm transition-all group text-right cursor-pointer"
                  >
                     <div className="w-11 h-11 bg-slate-50 text-slate-800 rounded-xl flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition-all shrink-0 border border-slate-200/30">
                        <FileText size={20} />
                     </div>
                     <div className="min-w-0">
                       <span className="block font-bold text-xs sm:text-sm text-slate-900">ملف ومستند PDF</span>
                       <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">سيرة ذاتية (CV)، كتالوج، أو ملف تعريف شركة.</span>
                     </div>
                  </button>
               </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6 w-full animate-fade-in">
              {/* Back button within form to change card style if creating a new card */}
              {selectedCardIndex === null && (
                <button 
                  onClick={() => setIsSelectingType(true)}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900 self-start flex items-center gap-1 border border-slate-200/60 bg-slate-50/50 py-1 px-2.5 rounded-lg transition-all"
                >
                  <ArrowLeft size={12} />
                  <span>تغيير نوع البطاقة المحددة</span>
                </button>
              )}

              {/* Form Content Area */}
              <div className="bg-white border border-slate-200/60 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-2.5 mb-2 pb-3 border-b border-slate-100">
                  <div className="p-1.5 bg-slate-50 border border-slate-200/30 rounded-lg text-slate-700">
                    <User size={15} />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">البيانات الأساسية للبطاقة</h3>
                </div>

                <div className="space-y-4">
                  {/* Name Input */}
                  <div>
                    <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">الاسم الكامل</label>
                    <input 
                      type="text" 
                      name="name" 
                      value={formData.name} 
                      onChange={handleChange} 
                      className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all font-medium" 
                      placeholder="مثال: المهندس أحمد الحربي" 
                      required 
                    />
                  </div>

                  {/* Username Field: Only for platform and PDF cards */}
                  {(!formData.cardType || formData.cardType === 'platform' || formData.cardType === 'pdf') && (
                    <div>
                      <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">المعرف (Username)</label>
                      <input 
                        type="text" 
                        name="username" 
                        value={formData.username} 
                        onChange={handleChange} 
                        className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all font-mono" 
                        placeholder="@username" 
                        dir="ltr" 
                      />
                    </div>
                  )}

                  {/* Email Field: Only for Email cards */}
                  {formData.cardType === 'email' && (
                    <div>
                      <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">عنوان البريد الإلكتروني</label>
                      <input 
                        type="email" 
                        name="emailAddress" 
                        value={formData.emailAddress || ''} 
                        onChange={handleChange} 
                        className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all font-sans text-right" 
                        placeholder="example@email.com" 
                        dir="ltr" 
                        required
                      />
                    </div>
                  )}

                  {/* Phone / Contact Fields: Only for Phone cards */}
                  {formData.cardType === 'phone' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">رقم الهاتف (للإتصال المباشر)</label>
                        <input 
                          type="tel" 
                          name="phoneNumber" 
                          value={formData.phoneNumber || ''} 
                          onChange={handleChange} 
                          className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all font-mono" 
                          placeholder="+966500000000" 
                          dir="ltr" 
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">رقم الواتساب (للسحب للأسفل)</label>
                        <input 
                          type="tel" 
                          name="whatsappNumber" 
                          value={formData.whatsappNumber || ''} 
                          onChange={handleChange} 
                          className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all font-mono" 
                          placeholder="مثال: 966500000000" 
                          dir="ltr" 
                        />
                      </div>
                    </div>
                  )}

                  {/* PDF Document Options: Only for PDF Cards */}
                  {formData.cardType === 'pdf' && (
                    <div className="space-y-4 p-4 bg-slate-50/50 border border-slate-200/50 rounded-xl">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Type of PDF selection */}
                        <div>
                          <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">تصنيف مستند الـ PDF</label>
                          <select 
                            name="pdfName"
                            value={formData.pdfName || 'سيرة ذاتية (CV)'}
                            onChange={handleChange}
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 transition-all font-bold"
                          >
                            <option value="سيرة ذاتية (CV)">سيرة ذاتية (CV)</option>
                            <option value="كتالوج المنتجات">كتالوج المنتجات</option>
                            <option value="ملف تعريف الشركة">ملف تعريف الشركة</option>
                            <option value="بروفايل أعمالي">بروفايل أعمالي</option>
                            <option value="أخرى">أخرى (مستند مخصص)</option>
                          </select>
                        </div>

                        {/* Custom PDF label if "أخرى" is selected */}
                        {formData.pdfName === 'أخرى' && (
                          <div>
                            <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">اسم المستند المخصص</label>
                            <input 
                              type="text" 
                              value={formData.pdfName === 'أخرى' ? '' : formData.pdfName} 
                              onChange={(e) => setFormData(prev => ({ ...prev, pdfName: e.target.value }))}
                              className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 transition-all font-medium"
                              placeholder="مثال: كتيب العروض"
                            />
                          </div>
                        )}
                      </div>

                      {/* PDF Uploader */}
                      <div>
                        <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">ملف الـ PDF المرفق</label>
                        <div className="flex flex-col gap-3">
                          {formData.pdfUrl ? (
                            <div className="flex items-center justify-between p-3 bg-white border border-slate-200/80 rounded-xl text-xs">
                              <span className="flex items-center gap-1.5 font-bold text-emerald-700">
                                <span className="text-sm">✓</span>
                                <span>تم إرفاق مستند PDF بنجاح</span>
                              </span>
                              <button 
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, pdfUrl: '' }))}
                                className="text-rose-600 hover:text-rose-800 font-bold"
                              >
                                إزالة الملف
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <label className="w-full py-3.5 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition-colors cursor-pointer flex items-center justify-center gap-2">
                                <Upload size={16} /> 
                                <span>اضغط لرفع ملف PDF من جهازك</span>
                                <input 
                                  type="file" 
                                  accept="application/pdf" 
                                  onChange={handlePdfUpload} 
                                  className="hidden" 
                                />
                              </label>
                            </div>
                          )}
                          
                          <div className="text-[10px] text-slate-400 font-medium">
                            أو الصق رابط مباشر لملف PDF مخزن سحابياً:
                          </div>
                          <input 
                            type="url" 
                            name="pdfUrl" 
                            value={formData.pdfUrl && !formData.pdfUrl.startsWith('data:') ? formData.pdfUrl : ''} 
                            onChange={handleChange} 
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-mono" 
                            placeholder="https://example.com/document.pdf" 
                            dir="ltr" 
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bio Description Area */}
                  <div>
                    <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">النبذة التعريفية (Bio)</label>
                    <textarea 
                      name="bio" 
                      value={formData.bio} 
                      onChange={handleChange} 
                      className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all h-24 resize-none leading-relaxed" 
                      placeholder="اكتب نبذة شخصية تصف تخصصك وخبرتك واهتماماتك..." 
                    />
                  </div>

                  {/* Link action if platform card */}
                  {formData.cardType !== 'phone' && formData.cardType !== 'email' && formData.cardType !== 'pdf' && (
                    <div>
                      <label className="block text-[11px] sm:text-xs font-bold text-slate-600 mb-1.5">رابط السحب للأسفل (Visit Link)</label>
                      <input 
                        type="url" 
                        name="visitLink" 
                        value={formData.visitLink || ''} 
                        onChange={handleChange} 
                        className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-slate-800 focus:bg-white transition-all font-mono" 
                        placeholder="https://yourwebsite.com" 
                        dir="ltr" 
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Section 2: Stats (only for platform cards) */}
              {(!formData.cardType || formData.cardType === 'platform') && (
                <div className="bg-white border border-slate-200/60 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <span className="text-sm">📊</span>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">إحصائيات العرض</h3>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">المنشورات</label>
                      <input type="text" name="posts" value={formData.posts || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" placeholder="312" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">المتابعون</label>
                      <input type="text" name="followers" value={formData.followers || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" placeholder="12.5K" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">يتابع</label>
                      <input type="text" name="following" value={formData.following || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" placeholder="840" />
                    </div>
                  </div>
                </div>
              )}

              {/* Section 3: Profile & Media Uploads */}
              <div className="bg-white border border-slate-200/60 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="p-1.5 bg-slate-50 border border-slate-200/30 rounded-lg text-slate-700">
                    <ImageIcon size={15} />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">الهوية البصرية للملف والشعار</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Profile Photo */}
                  <div className="space-y-3">
                    <label className="block text-[11px] sm:text-xs font-bold text-slate-600">صورة الحساب الشخصية</label>
                    <div className="flex items-center gap-3">
                      {formData.profilePhoto && (
                        <div className="w-12 h-12 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                          <img src={formData.profilePhoto} alt="Profile preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex-1 flex gap-2">
                        <input 
                          type="url" 
                          name="profilePhoto" 
                          value={formData.profilePhoto || ''} 
                          onChange={handleChange} 
                          className="flex-1 p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs" 
                          placeholder="أدخل رابط صورة..." 
                          dir="ltr" 
                        />
                        <label className="px-3 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center shrink-0">
                          <Upload size={13} />
                          <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'profilePhoto')} className="hidden" />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Top Logo Icon */}
                  <div className="space-y-3">
                    <label className="block text-[11px] sm:text-xs font-bold text-slate-600">أيقونة أعلى الكارت (لوجو)</label>
                    <div className="flex items-center gap-3">
                      {formData.topIcon && (
                        <div className="w-12 h-12 rounded-xl border border-slate-200 p-1.5 bg-slate-50 flex items-center justify-center shrink-0">
                          <img src={formData.topIcon} alt="Logo preview" className="max-h-full max-w-full object-contain" />
                        </div>
                      )}
                      <div className="flex-1 flex gap-2">
                        <input 
                          type="url" 
                          name="topIcon" 
                          value={formData.topIcon || ''} 
                          onChange={handleChange} 
                          className="flex-1 p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs" 
                          placeholder="أدخل رابط لوجو PNG..." 
                          dir="ltr" 
                        />
                        <label className="px-3 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center shrink-0">
                          <Upload size={13} />
                          <input type="file" accept="image/png, image/svg+xml" onChange={(e) => handleFileUpload(e, 'topIcon')} className="hidden" />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Save Action Block */}
              <div className="pt-2 pb-10">
                 <button 
                    onClick={handleSave} 
                    className={`w-full py-3 sm:py-3.5 rounded-2xl text-white font-bold text-sm sm:text-base transition-all shadow-md flex items-center justify-center gap-2 ${isSaved ? 'bg-slate-800' : 'bg-slate-900 hover:bg-black'}`}
                 >
                    {isSaved ? (
                       <>
                          <CheckCircle2 size={18} />
                          <span>تم حفظ بيانات البطاقة بنجاح!</span>
                       </>
                    ) : (
                       <>
                          <Save size={18} />
                          <span>حفظ البطاقة ونشرها للعملاء</span>
                       </>
                    )}
                 </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Left Content - Live Preview (Monochrome Stage) */}
      <div className="w-1/4 min-w-[260px] max-w-[320px] bg-slate-50 border-r border-slate-200/60 flex flex-col items-center p-6 justify-center relative overflow-hidden shrink-0">
        <div className="absolute top-4 right-4 text-[10px] font-bold tracking-widest text-slate-400 font-mono">
          معاينة حية للبطاقة
        </div>
        
        <div className="w-full flex items-center justify-center relative z-10">
           <div className="pointer-events-none transform scale-[0.75] xl:scale-[0.80] transition-all origin-center w-full flex justify-center">
              <ProfileCardUI card={formData} />
           </div>
        </div>
      </div>
    </div>
  );
}

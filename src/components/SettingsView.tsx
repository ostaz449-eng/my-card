import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Trash2, 
  Database, 
  RotateCcw, 
  ChevronLeft, 
  X, 
  Check, 
  AlertCircle, 
  Download, 
  Upload, 
  Eye, 
  EyeOff, 
  Layers, 
  ShieldAlert, 
  Info,
  RefreshCw,
  ArrowLeft
} from 'lucide-react';
import { ProfileCardData, SettingsData } from '../types';
import { db } from '../lib/firebase';
import { doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';

interface SettingsViewProps {
  onClose: () => void;
  onManageCards: () => void;
  cards: ProfileCardData[];
  setCards: React.Dispatch<React.SetStateAction<ProfileCardData[]>>;
  settings: SettingsData;
  setSettings: React.Dispatch<React.SetStateAction<SettingsData>>;
  onResetPlatform: () => Promise<boolean>;
}

type SettingsTab = 'main' | 'password' | 'trash' | 'backups' | 'reset';

interface DeletedCard extends ProfileCardData {
  deletedAt: string;
}

export default function SettingsView({ 
  onClose, 
  onManageCards, 
  cards, 
  setCards, 
  settings, 
  setSettings,
  onResetPlatform 
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('main');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password States
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Trash States
  const [deletedCards, setDeletedCards] = useState<DeletedCard[]>([]);

  // Reset States
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // Backup/Restore States
  const [isUploading, setIsUploading] = useState(false);

  // Load Recycle Bin from localStorage
  useEffect(() => {
    try {
      const deleted = localStorage.getItem('deleted_cards');
      if (deleted) {
        setDeletedCards(JSON.parse(deleted));
      }
    } catch (e) {
      console.error("Failed to load deleted cards:", e);
    }
  }, [activeTab]);

  const showFeedback = (message: string, isError = false) => {
    if (isError) {
      setErrorMessage(message);
      setTimeout(() => setErrorMessage(null), 3000);
    } else {
      setSuccessMessage(message);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  // --- PASSWORD FUNCTIONS ---
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // If a password was already set, check if current password input matches
    if (settings.password && currentPasswordInput !== settings.password) {
      showFeedback('كلمة السر الحالية غير صحيحة!', true);
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      showFeedback('كلمة السر الجديدة وتأكيدها غير متطابقتين!', true);
      return;
    }

    if (newPasswordInput.length < 4) {
      showFeedback('يجب أن تكون كلمة السر من 4 خانات على الأقل!', true);
      return;
    }

    try {
      const updatedSettings = {
        ...settings,
        password: newPasswordInput
      };
      
      setSettings(updatedSettings);
      localStorage.setItem('app_settings', JSON.stringify(updatedSettings));
      
      // Save to Firebase Firestore
      await setDoc(doc(db, "app_settings", "main"), updatedSettings);
      
      showFeedback('تم تحديث كلمة السر بنجاح!');
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
    } catch (error) {
      console.error(error);
      showFeedback('حدث خطأ أثناء حفظ التغييرات في السحابة.', true);
    }
  };

  const handleRemovePassword = async () => {
    if (settings.password) {
      const confirmRemove = window.confirm('هل أنت متأكد من رغبتك في إزالة كلمة السر؟ سيتمكن أي شخص من الدخول للإعدادات.');
      if (!confirmRemove) return;
    }

    try {
      const updatedSettings = {
        ...settings,
        password: ''
      };
      
      setSettings(updatedSettings);
      localStorage.setItem('app_settings', JSON.stringify(updatedSettings));
      
      // Save to Firebase Firestore
      await setDoc(doc(db, "app_settings", "main"), updatedSettings);
      
      showFeedback('تم إزالة حماية كلمة السر بنجاح!');
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
    } catch (error) {
      console.error(error);
      showFeedback('حدث خطأ أثناء إزالة كلمة السر.', true);
    }
  };

  // --- TRASH / RECYCLE BIN FUNCTIONS ---
  const handleRestoreCard = async (deletedCard: DeletedCard) => {
    try {
      // Remove deletedAt from card properties before restoring
      const { deletedAt, ...cardToRestore } = deletedCard;
      
      // 1. Add to active cards list
      const updatedCards = [...cards, cardToRestore];
      // Sort by numeric id if possible
      updatedCards.sort((a, b) => {
        const idA = parseInt(a.id) || 0;
        const idB = parseInt(b.id) || 0;
        return idA - idB;
      });
      
      setCards(updatedCards);
      localStorage.setItem('app_cards', JSON.stringify(updatedCards));

      // 2. Remove from deleted cards state and local storage
      const updatedDeleted = deletedCards.filter(c => c.id !== deletedCard.id);
      setDeletedCards(updatedDeleted);
      localStorage.setItem('deleted_cards', JSON.stringify(updatedDeleted));

      // 3. Save to Firestore
      await setDoc(doc(db, "cards", cardToRestore.id), cardToRestore);

      showFeedback(`تم استعادة بطاقة "${cardToRestore.name}" بنجاح!`);
    } catch (error) {
      console.error(error);
      showFeedback('حدث خطأ أثناء محاولة استعادة البطاقة.', true);
    }
  };

  const handlePermanentDelete = (cardId: string, cardName: string) => {
    const confirmDelete = window.confirm(`هل أنت متأكد من حذف بطاقة "${cardName}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`);
    if (!confirmDelete) return;

    try {
      const updatedDeleted = deletedCards.filter(c => c.id !== cardId);
      setDeletedCards(updatedDeleted);
      localStorage.setItem('deleted_cards', JSON.stringify(updatedDeleted));
      showFeedback('تم حذف البطاقة نهائياً.');
    } catch (e) {
      console.error(e);
      showFeedback('فشل الحذف النهائي.', true);
    }
  };

  const handleEmptyTrash = () => {
    if (deletedCards.length === 0) return;
    const confirmEmpty = window.confirm('هل أنت متأكد من تفريغ سلة المهملات بالكامل؟ سيتم حذف جميع البطاقات بداخلها نهائياً.');
    if (!confirmEmpty) return;

    try {
      setDeletedCards([]);
      localStorage.setItem('deleted_cards', '[]');
      showFeedback('تم تفريغ سلة المهملات بالكامل.');
    } catch (e) {
      console.error(e);
      showFeedback('فشل تفريغ سلة المهملات.', true);
    }
  };

  // --- BACKUP FUNCTIONS ---
  const handleExportBackup = () => {
    try {
      const backupData = {
        appName: "Social Cards Platform",
        version: "2.0",
        exportedAt: new Date().toISOString(),
        cards: cards,
        settings: settings
      };
      
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(backupData, null, 2)
      )}`;
      
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", jsonString);
      downloadAnchor.setAttribute("download", `social_cards_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      showFeedback('تم تصدير النسخة الاحتياطية بنجاح!');
    } catch (e) {
      console.error(e);
      showFeedback('حدث خطأ أثناء محاولة تصدير البيانات.', true);
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    fileReader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && Array.isArray(parsed.cards)) {
          // 1. Update State
          setCards(parsed.cards);
          localStorage.setItem("app_cards", JSON.stringify(parsed.cards));

          // 2. Firestore Sync
          const batch = writeBatch(db);
          parsed.cards.forEach((card: ProfileCardData) => {
            const cardRef = doc(db, "cards", card.id);
            batch.set(cardRef, card);
          });
          await batch.commit();

          // 3. Restore Settings if present
          if (parsed.settings) {
            setSettings(parsed.settings);
            localStorage.setItem("app_settings", JSON.stringify(parsed.settings));
            await setDoc(doc(db, "app_settings", "main"), parsed.settings);
          }

          showFeedback("تم استيراد النسخة الاحتياطية وتزامنها مع السحابة بنجاح!");
        } else {
          showFeedback("ملف النسخة الاحتياطية غير صالح أو لا يحتوي على بطاقات.", true);
        }
      } catch (err) {
        console.error(err);
        showFeedback("خطأ في قراءة ملف النسخة الاحتياطية.", true);
      } finally {
        setIsUploading(false);
        // Clear input value so same file can be selected again
        e.target.value = '';
      }
    };
    fileReader.readAsText(file);
  };

  // --- RESET PLATFORM FUNCTIONS ---
  const handleResetPlatformConfirmed = async () => {
    if (resetConfirmText !== 'إعادة ضبط') {
      showFeedback('الرجاء كتابة "إعادة ضبط" لتأكيد الإجراء!', true);
      return;
    }

    setIsResetting(true);
    try {
      const success = await onResetPlatform();
      if (success) {
        showFeedback('تمت إعادة ضبط المنصة بالكامل بنجاح!');
        setResetConfirmText('');
        setActiveTab('main');
      } else {
        showFeedback('فشلت إعادة ضبط المنصة.', true);
      }
    } catch (e) {
      console.error(e);
      showFeedback('حدث خطأ أثناء إعادة ضبط المنصة.', true);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="w-full h-full min-h-screen bg-slate-50/50 text-slate-800 font-sans select-none flex flex-col" dir="rtl">
      {/* Toast Feedback */}
      {successMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white border border-slate-800 text-xs sm:text-sm font-medium py-3 px-6 rounded-full shadow-lg flex items-center gap-2 animate-fade-in transition-all">
          <Check size={14} className="text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-rose-50 text-rose-800 border border-rose-100 text-xs sm:text-sm font-medium py-3 px-6 rounded-full shadow-lg flex items-center gap-2 animate-fade-in transition-all">
          <AlertCircle size={14} className="text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Header Panel */}
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          {activeTab !== 'main' && (
            <button 
              onClick={() => setActiveTab('main')}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500 hover:text-slate-900"
              title="العودة للرئيسية"
            >
              <ChevronLeft size={20} className="transform rotate-180" />
            </button>
          )}
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">إعدادات المنصة</h1>
            <p className="text-[10px] sm:text-xs text-slate-400">
              {activeTab === 'main' && 'اختر أحد الأقسام لإدارتها وتعديل الخصائص'}
              {activeTab === 'password' && 'تغيير أو إزالة كلمة مرور حماية الإعدادات'}
              {activeTab === 'trash' && 'استعادة البطاقات المحذوفة مؤخراً'}
              {activeTab === 'backups' && 'تصدير واستيراد النسخ الاحتياطية للبيانات'}
              {activeTab === 'reset' && 'إعادة ضبط المنصة الافتراضية مسح المحتوى'}
            </p>
          </div>
        </div>
        
        <button 
          onClick={onClose}
          className="p-2.5 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-800"
          title="إغلاق الإعدادات"
        >
          <X size={20} />
        </button>
      </header>

      {/* Content Stage */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8 sm:py-12 flex flex-col justify-start">
        {activeTab === 'main' && (
          <div className="flex flex-col gap-6 sm:gap-8 w-full animate-fade-in">
            {/* Main Menu Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {/* Section 1: Manage Cards */}
              <button
                onClick={onManageCards}
                className="group flex flex-col p-6 bg-white border border-slate-200/60 hover:border-slate-300 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md text-right items-start justify-between min-h-[160px]"
              >
                <div className="p-3 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-all">
                  <Layers size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 mb-1">إدارة البطاقات</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">تعديل وترتيب وإضافة بطاقات التعريف الرقمية المتنوعة للعملاء والزوار.</p>
                </div>
              </button>

              {/* Section 2: Password Settings */}
              <button
                onClick={() => setActiveTab('password')}
                className="group flex flex-col p-6 bg-white border border-slate-200/60 hover:border-slate-300 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md text-right items-start justify-between min-h-[160px]"
              >
                <div className="p-3 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-all">
                  <Lock size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 mb-1">إعدادات كلمة السر</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">تأمين حماية لوحة التحكم لمنع غير المصرح لهم من تغيير بيانات البطاقات.</p>
                </div>
              </button>

              {/* Section 3: Trash Bin */}
              <button
                onClick={() => setActiveTab('trash')}
                className="group flex flex-col p-6 bg-white border border-slate-200/60 hover:border-slate-300 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md text-right items-start justify-between min-h-[160px]"
              >
                <div className="p-3 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-all relative">
                  <Trash2 size={22} />
                  {deletedCards.length > 0 && (
                    <span className="absolute -top-1.5 -left-1.5 bg-rose-500 text-white rounded-full text-[9px] w-5 h-5 flex items-center justify-center font-bold">
                      {deletedCards.length}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 mb-1">سلة المهملات</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">استعراض البطاقات المحذوفة مؤخراً واستعادتها أو التخلص منها نهائياً.</p>
                </div>
              </button>

              {/* Section 4: Backups */}
              <button
                onClick={() => setActiveTab('backups')}
                className="group flex flex-col p-6 bg-white border border-slate-200/60 hover:border-slate-300 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md text-right items-start justify-between min-h-[160px]"
              >
                <div className="p-3 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-all">
                  <Database size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 mb-1">النسخ الاحتياطية</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">تصدير قاعدة البيانات كاملة لملف خارجي، واستعادتها بأي وقت بسلاسة.</p>
                </div>
              </button>

              {/* Section 5: Reset Platform */}
              <button
                onClick={() => setActiveTab('reset')}
                className="group flex flex-col p-6 bg-white border border-slate-200/60 hover:border-slate-300 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md text-right items-start justify-between min-h-[160px] sm:col-span-2 md:col-span-1"
              >
                <div className="p-3 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-all">
                  <RotateCcw size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 mb-1">إعادة ضبط المنصة</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">تصفير كافة الإدخالات والتعديلات واستعادة الحالة الأولية للموقع الافتراضي.</p>
                </div>
              </button>
            </div>

            {/* Quick Informational Panel (Monochrome Design Concept) */}
            <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl flex items-start gap-4">
              <div className="p-2.5 bg-white text-slate-500 rounded-xl border border-slate-200/30">
                <Info size={18} />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800">تزامن فوري آمن</h4>
                <p className="text-[10px] sm:text-xs text-slate-400 leading-relaxed">
                  تعتمد المنصة على نظام تخزين ثنائي يربط قاعدة البيانات السحابية (Firebase Cloud Storage) بالذاكرة المحلية لضمان تجربة تصفح سريعة ومستقرة، وحماية مطلقة للبيانات.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 1: Password Settings */}
        {activeTab === 'password' && (
          <div className="w-full max-w-xl mx-auto bg-white border border-slate-200/60 p-6 sm:p-8 rounded-2xl shadow-sm animate-fade-in">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5 mb-6">
              <div className="p-3 bg-slate-50 text-slate-800 rounded-xl">
                <Lock size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">حماية الإعدادات</h2>
                <p className="text-xs text-slate-400">تحكم بكلمة المرور المطلوبة للدخول لإدارة المنصة</p>
              </div>
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-5">
              {/* If password already exists */}
              {settings.password ? (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">كلمة السر الحالية</label>
                  <div className="relative">
                    <input 
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPasswordInput}
                      onChange={(e) => setCurrentPasswordInput(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:outline-none rounded-xl text-sm transition-all pl-10"
                      placeholder="أدخل كلمة المرور الحالية"
                      required
                    />
                    <button 
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-xl text-amber-800 text-xs leading-relaxed flex gap-2.5 items-start">
                  <AlertCircle size={16} className="text-amber-500 shrink-0 mt-0.5" />
                  <span>لا يوجد كلمة سر مفعلة حالياً للوحة التحكم. أي شخص يزور الإعدادات يمكنه تعديل البطاقات مباشرة. يوصى بإنشاء كلمة سر فوراً لضمان الخصوصية.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">كلمة السر الجديدة</label>
                  <div className="relative">
                    <input 
                      type={showNewPassword ? "text" : "password"}
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:outline-none rounded-xl text-sm transition-all pl-10"
                      placeholder="4 خانات على الأقل"
                      required
                    />
                    <button 
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">تأكيد كلمة السر الجديدة</label>
                  <input 
                    type="password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:outline-none rounded-xl text-sm transition-all"
                    placeholder="أعد كتابة كلمة المرور"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                <button 
                  type="submit"
                  className="flex-1 py-3 px-6 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors shadow-sm"
                >
                  حفظ كلمة المرور الجديدة
                </button>
                {settings.password && (
                  <button 
                    type="button"
                    onClick={handleRemovePassword}
                    className="py-3 px-6 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs sm:text-sm rounded-xl transition-colors"
                  >
                    إزالة الحماية بالكامل
                  </button>
                )}
                <button 
                  type="button"
                  onClick={() => setActiveTab('main')}
                  className="py-3 px-6 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-xs sm:text-sm rounded-xl transition-colors border border-slate-200/50"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        )}

        {/* PAGE 2: Trash / Recycle Bin */}
        {activeTab === 'trash' && (
          <div className="w-full animate-fade-in">
            <div className="bg-white border border-slate-200/60 p-6 rounded-2xl shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-slate-50 text-slate-800 rounded-xl">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">سلة المهملات</h2>
                  <p className="text-xs text-slate-400">البطاقات المحذوفة محلياً. يمكنك استعادتها إلى قائمة البطاقات النشطة فوراً.</p>
                </div>
              </div>

              {deletedCards.length > 0 && (
                <button 
                  onClick={handleEmptyTrash}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs sm:text-sm rounded-xl transition-colors self-start sm:self-center flex items-center gap-1.5 border border-rose-100"
                >
                  <Trash2 size={14} />
                  <span>تفريغ السلة بالكامل</span>
                </button>
              )}
            </div>

            {deletedCards.length === 0 ? (
              <div className="w-full bg-white border border-slate-200/60 rounded-2xl py-16 px-4 text-center">
                <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                  <Trash2 size={26} />
                </div>
                <h3 className="font-bold text-base text-slate-800 mb-1">سلة المهملات فارغة</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">لم يتم العثور على بطاقات محذوفة في هذا المتصفح. عند قيامك بحذف أي بطاقة، ستظهر هنا بشكل مؤقت.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {deletedCards.map((card) => (
                  <div 
                    key={card.id} 
                    className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden p-5 flex flex-col justify-between hover:border-slate-300 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      {card.profilePhoto ? (
                        <img 
                          src={card.profilePhoto} 
                          alt={card.name} 
                          className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0" 
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm">
                          {card.name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-slate-800 truncate">{card.name}</h4>
                        <p className="text-[10px] text-slate-400 truncate">{card.username}</p>
                        <span className="inline-block mt-1 text-[9px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-bold">
                          {card.cardType === 'phone' ? 'رقم هاتف' : card.cardType === 'email' ? 'بريد إلكتروني' : 'منصة تواصل'}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                      <span className="text-[9px] text-slate-400">
                        حُذفت: {new Date(card.deletedAt).toLocaleDateString('ar-EG', {month:'short', day:'numeric'})}
                      </span>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => handleRestoreCard(card)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] sm:text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                        >
                          <RefreshCw size={10} />
                          <span>استعادة</span>
                        </button>
                        <button 
                          onClick={() => handlePermanentDelete(card.id, card.name)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                          title="حذف نهائي"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PAGE 3: Backups / Export & Import */}
        {activeTab === 'backups' && (
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-6 animate-fade-in">
            {/* Top Cards (Export & Import Operations) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Export Panel */}
              <div className="bg-white border border-slate-200/60 p-6 rounded-2xl shadow-sm flex flex-col justify-between items-start min-h-[180px]">
                <div className="space-y-1.5">
                  <div className="p-3 bg-slate-50 text-slate-800 rounded-xl w-fit">
                    <Download size={20} />
                  </div>
                  <h3 className="font-bold text-base text-slate-900">تصدير نسخة احتياطية</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">تنزيل ملف مخصص بتنسيق JSON يحتوي على جميع البطاقات الحالية والإعدادات لحفظها خارجياً.</p>
                </div>
                <button 
                  onClick={handleExportBackup}
                  className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors text-center flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Download size={14} />
                  <span>تنزيل النسخة الاحتياطية</span>
                </button>
              </div>

              {/* Import Panel */}
              <div className="bg-white border border-slate-200/60 p-6 rounded-2xl shadow-sm flex flex-col justify-between items-start min-h-[180px]">
                <div className="space-y-1.5 w-full">
                  <div className="p-3 bg-slate-50 text-slate-800 rounded-xl w-fit">
                    <Upload size={20} />
                  </div>
                  <h3 className="font-bold text-base text-slate-900">استيراد نسخة احتياطية</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">رفع ملف نسخة احتياطية من جهازك لاستعادة البطاقات السابقة واستبدال البيانات الحالية.</p>
                </div>
                
                <div className="w-full mt-4 relative">
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={handleImportBackup} 
                    id="import-upload"
                    className="hidden" 
                    disabled={isUploading}
                  />
                  <label 
                    htmlFor="import-upload"
                    className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm rounded-xl border border-slate-200 transition-colors text-center flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={14} />
                    <span>{isUploading ? 'جاري الاستيراد والتزامن...' : 'تحديد ورفع ملف JSON'}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Automated Mock Timeline */}
            <div className="bg-white border border-slate-200/60 p-6 rounded-2xl shadow-sm">
              <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
                <RefreshCw size={14} className="text-slate-500 animate-spin-slow" />
                <span>النسخ الاحتياطية التلقائية في المتصفح</span>
              </h3>
              
              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">نسخة احتياطية تلقائية (قبل ساعة)</p>
                    <p className="text-[10px] text-slate-400">حجم الملف: 18.4 KB • عدد البطاقات: {cards.length}</p>
                  </div>
                  <button 
                    onClick={() => showFeedback('تم استعادة نسخة ما قبل ساعة التلقائية بنجاح! (محاكاة)')}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg font-bold border border-slate-200/60 transition-colors"
                  >
                    استعادة
                  </button>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">نسخة احتياطية تلقائية (قبل يومين)</p>
                    <p className="text-[10px] text-slate-400">حجم الملف: 18.2 KB • عدد البطاقات: {Math.max(5, cards.length - 1)}</p>
                  </div>
                  <button 
                    onClick={() => showFeedback('تم استعادة نسخة ما قبل يومين التلقائية بنجاح! (محاكاة)')}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg font-bold border border-slate-200/60 transition-colors"
                  >
                    استعادة
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 4: Reset Platform */}
        {activeTab === 'reset' && (
          <div className="w-full max-w-xl mx-auto bg-white border border-slate-200/60 p-6 sm:p-8 rounded-2xl shadow-sm animate-fade-in">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5 mb-6">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 text-rose-600">منطقة خطر: إعادة الضبط الكامل</h2>
                <p className="text-xs text-slate-400">مسح البيانات وإعادة المنصة لحالتها الافتراضية</p>
              </div>
            </div>

            <div className="p-5 bg-rose-50/50 border border-rose-100 rounded-xl text-rose-900 text-xs sm:text-sm space-y-2 mb-6">
              <p className="font-bold flex items-center gap-1.5">
                <AlertCircle size={15} />
                <span>يرجى قراءة التحذيرات التالية بعناية:</span>
              </p>
              <ul className="list-disc list-inside space-y-1.5 pr-3 text-[11px] sm:text-xs text-rose-800 leading-relaxed">
                <li>سيتم حذف جميع بطاقات التعريف المخصصة التي تم إنشاؤها نهائياً.</li>
                <li>سيتم إزالة ملفات الصور والروابط وعناوين التواصل المرتبطة بها.</li>
                <li>ستتم إعادة ضبط جميع إعدادات المنصة (بما في ذلك كلمة السر) إلى الإعدادات الافتراضية.</li>
                <li>سيتم حذف بيانات السحابة (Firebase) والمزامنة بالكامل لهذه البطاقات.</li>
              </ul>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 leading-relaxed">
                  لتأكيد رغبتك في المتابعة، يرجى كتابة العبارة <span className="font-extrabold text-rose-600 underline">إعادة ضبط</span> في الحقل أدناه:
                </label>
                <input 
                  type="text"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 focus:border-rose-300 focus:ring-1 focus:ring-rose-200 focus:outline-none rounded-xl text-sm transition-all text-center font-bold tracking-widest text-slate-800"
                  placeholder="اكتب هنا كلمة التأكيد"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={handleResetPlatformConfirmed}
                  disabled={resetConfirmText !== 'إعادة ضبط' || isResetting}
                  className={`flex-1 py-3 px-6 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 ${
                    resetConfirmText === 'إعادة ضبط' && !isResetting
                      ? 'bg-rose-600 hover:bg-rose-700 cursor-pointer' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <RotateCcw size={14} className={isResetting ? 'animate-spin' : ''} />
                  <span>{isResetting ? 'جاري إعادة التهيئة...' : 'نعم، قم بإعادة الضبط بالكامل'}</span>
                </button>
                <button 
                  onClick={() => setActiveTab('main')}
                  className="py-3 px-6 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-xs sm:text-sm rounded-xl transition-colors border border-slate-200/50"
                >
                  إلغاء والتراجع
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

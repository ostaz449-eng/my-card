/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ProfileCardData, SettingsData } from './types';
import CardView from './components/CardView';
import CardDetails from './components/CardDetails';
import SettingsView from './components/SettingsView';
import CardsManager from './components/CardsManager';
import { db } from './lib/firebase';
import { collection, getDocs, setDoc, doc, writeBatch, deleteDoc, getDoc } from 'firebase/firestore';

const baseCards: ProfileCardData[] = [
  {
    id: '1',
    name: 'أحمد المطور',
    username: '@ahmed_dev_24',
    bio: 'منصة بطاقاتي الاجتماعية هي مساحة إبداعية لتصميم وعرض هويتك الرقمية بطريقة احترافية وعصرية.',
    followers: '12.5K',
    following: '840',
    posts: '312',
    coverPhoto: '',
    profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop',
    socialLinks: {},
    followLink: '',
    isVerified: true,
    topIcon: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&h=100&fit=crop'
  },
  {
    id: '2',
    name: 'سارة ديزاين',
    username: '@sara_uiux',
    bio: 'مصممة واجهات وتجربة مستخدم. أهتم بتحويل الأفكار المعقدة إلى واجهات بسيطة وجميلة.',
    followers: '45K',
    following: '120',
    posts: '156',
    coverPhoto: '',
    profilePhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop',
    socialLinks: {},
    followLink: '',
    isVerified: true,
    topIcon: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=100&h=100&fit=crop'
  },
  {
    id: '3',
    name: 'طارق فوتو',
    username: '@tareq_lens',
    bio: 'مصور فوتوغرافي، صائد لحظات. أسافر حول العالم لتوثيق الجمال في كل شيء.',
    followers: '89K',
    following: '430',
    posts: '420',
    coverPhoto: '',
    profilePhoto: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=200&h=200&fit=crop',
    socialLinks: {},
    followLink: '',
    isVerified: false,
    topIcon: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=100&h=100&fit=crop'
  },
  {
    id: '4',
    name: 'نورة كود',
    username: '@noura_codes',
    bio: 'مهندسة برمجيات وشغوفة بتطوير تطبيقات الويب. أحب مشاركة المعرفة مع المجتمع.',
    followers: '21K',
    following: '340',
    posts: '89',
    coverPhoto: '',
    profilePhoto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop',
    socialLinks: {},
    followLink: '',
    isVerified: true,
    topIcon: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=100&h=100&fit=crop'
  },
  {
    id: '5',
    name: 'خالد ماركتينج',
    username: '@khaled_growth',
    bio: 'خبير تسويق رقمي ونمو. أساعد الشركات الناشئة على الوصول لجمهورها المستهدف.',
    followers: '10K',
    following: '800',
    posts: '210',
    coverPhoto: '',
    profilePhoto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop',
    socialLinks: {},
    followLink: '',
    isVerified: false,
    topIcon: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=100&h=100&fit=crop'
  }
];

const initialCards: ProfileCardData[] = Array.from({ length: 50 }).map((_, index) => {
  const baseCard = baseCards[index % baseCards.length];
  return {
    ...baseCard,
    id: String(index + 1),
    name: `${baseCard.name} ${index + 1}`
  };
});

const defaultSettings: SettingsData = {
  cardsStyle: 'stack'
};

const getInitialSettings = (): SettingsData => {
  try {
    const cached = localStorage.getItem("app_settings");
    return cached ? JSON.parse(cached) : defaultSettings;
  } catch {
    return defaultSettings;
  }
};

const getInitialCards = (): ProfileCardData[] => {
  try {
    const cached = localStorage.getItem("app_cards");
    return cached ? JSON.parse(cached) : initialCards;
  } catch {
    return initialCards;
  }
};

export default function App() {
  const [cards, setCards] = useState<ProfileCardData[]>(getInitialCards);
  const [settings, setSettings] = useState<SettingsData>(getInitialSettings);
  const [mode, setMode] = useState<'view' | 'details' | 'settings' | 'cardsManager'>('view');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');

  const activeBg = cards[currentIndex]
      ? {
          bgType: cards[currentIndex].bgType || 'none',
          bgColor: cards[currentIndex].bgColor || '#6366f1',
          bgImage: cards[currentIndex].bgImage || '',
          bgOpacity: cards[currentIndex].bgOpacity ?? 15,
        }
      : { bgType: 'none' as const, bgColor: '#6366f1', bgImage: '', bgOpacity: 15 };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch Settings
        const settingsSnap = await getDoc(doc(db, "app_settings", "main"));
        let fetchedSettings = defaultSettings;
        if (settingsSnap.exists()) {
          fetchedSettings = settingsSnap.data() as SettingsData;
          setSettings(fetchedSettings);
        } else {
          await setDoc(doc(db, "app_settings", "main"), defaultSettings);
        }
        localStorage.setItem("app_settings", JSON.stringify(fetchedSettings));

        // Fetch Cards
        const querySnapshot = await getDocs(collection(db, "cards"));
        if (querySnapshot.empty) {
          const batch = writeBatch(db);
          initialCards.forEach((card) => {
            const cardRef = doc(db, "cards", card.id);
            batch.set(cardRef, card);
          });
          await batch.commit();
          setCards(initialCards);
          localStorage.setItem("app_cards", JSON.stringify(initialCards));
        } else {
          const loadedCards: ProfileCardData[] = [];
          querySnapshot.forEach((docSnap) => {
            loadedCards.push(docSnap.data() as ProfileCardData);
          });
          loadedCards.sort((a, b) => {
            const idA = parseInt(a.id) || 0;
            const idB = parseInt(b.id) || 0;
            if (idA !== idB) return idA - idB;
            return a.id.localeCompare(b.id);
          });
          setCards(loadedCards);
          localStorage.setItem("app_cards", JSON.stringify(loadedCards));
        }
      } catch (error) {
        console.warn("Error fetching data from Firestore (falling back to LocalStorage):", error);
        
        // Load Settings fallback
        try {
          const cachedSettings = localStorage.getItem("app_settings");
          if (cachedSettings) {
            setSettings(JSON.parse(cachedSettings));
          } else {
            setSettings(defaultSettings);
          }
        } catch (e) {
          console.error("Failed to parse cached settings:", e);
          setSettings(defaultSettings);
        }

        // Load Cards fallback
        try {
          const cachedCards = localStorage.getItem("app_cards");
          if (cachedCards) {
            setCards(JSON.parse(cachedCards));
          } else {
            setCards(initialCards);
          }
        } catch (e) {
          console.error("Failed to parse cached cards:", e);
          setCards(initialCards);
        }
      }
    };

    fetchData();
  }, []);

  // Synchronize state with localStorage automatically whenever they change
  useEffect(() => {
    if (cards && cards.length > 0) {
      try {
        localStorage.setItem("app_cards", JSON.stringify(cards));
      } catch (e) {
        console.error("Failed to sync cards to localStorage:", e);
      }
    }
  }, [cards]);

  useEffect(() => {
    if (settings) {
      try {
        localStorage.setItem("app_settings", JSON.stringify(settings));
      } catch (e) {
        console.error("Failed to sync settings to localStorage:", e);
      }
    }
  }, [settings]);

  const handleEdit = (index: number) => {
    setEditingIndex(index);
    setMode('edit');
  };

  const handleAdd = () => {
    setEditingIndex(null);
    setMode('edit');
  };

  const handleOpenDetails = () => {
    setMode('details');
  };

  const handleSettingsRequest = () => {
    if (settings.password) {
      setShowPasswordPrompt(true);
      setPasswordInput('');
    } else {
      setMode('settings');
    }
  };

  const submitPassword = () => {
    if (passwordInput === settings.password) {
      setShowPasswordPrompt(false);
      setMode('settings');
    } else {
      alert('كلمة السر غير صحيحة');
    }
  };

  const handleSaveSettings = async (newSettings: SettingsData) => {
    try {
      setSettings(newSettings);
      setMode('view');
      await setDoc(doc(db, "app_settings", "main"), newSettings);
    } catch (error) {
      console.warn("Firestore sync warning for settings:", error);
    }
  };

  const handleDeleteCurrentCard = async () => {
    await handleDeleteCardByIndex(currentIndex);
  };

  const handleDeleteCardByIndex = async (index: number) => {
    if (cards.length === 0 || index >= cards.length) return;
    const cardToDelete = cards[index];
    const confirmDelete = window.confirm(`هل أنت متأكد من حذف بطاقة ${cardToDelete.name}؟`);
    if (confirmDelete) {
      try {
        const newCards = cards.filter((c, i) => i !== index);
        setCards(newCards);
        localStorage.setItem("app_cards", JSON.stringify(newCards));
        if (currentIndex >= newCards.length) {
          setCurrentIndex(Math.max(0, newCards.length - 1));
        }

        // Save to Recycle Bin (localStorage)
        try {
          const deletedCardsStr = localStorage.getItem("deleted_cards") || "[]";
          const deletedCards = JSON.parse(deletedCardsStr);
          deletedCards.push({ ...cardToDelete, deletedAt: new Date().toISOString() });
          localStorage.setItem("deleted_cards", JSON.stringify(deletedCards));
        } catch (err) {
          console.error("Error saving to recycle bin:", err);
        }

        await deleteDoc(doc(db, "cards", cardToDelete.id));
        return true;
      } catch (error) {
        console.warn("Firestore sync warning for card deletion:", error);
        return true; // Return true because it succeeded locally
      }
    }
    return false;
  };

  const handleCardsReorder = async (newCards: ProfileCardData[]) => {
    try {
      setCards(newCards);
      const batch = writeBatch(db);
      newCards.forEach((card) => {
        const cardRef = doc(db, "cards", card.id);
        batch.set(cardRef, card, { merge: true });
      });
      await batch.commit();
    } catch (error) {
      console.warn("Firestore sync warning for reordering:", error);
    }
  };

  const handleResetPlatform = async () => {
    try {
      // Clear Firestore collections
      const querySnapshot = await getDocs(collection(db, "cards"));
      const batch = writeBatch(db);
      querySnapshot.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      // Add initial cards back
      initialCards.forEach((card) => {
        const cardRef = doc(db, "cards", card.id);
        batch.set(cardRef, card);
      });
      // Set settings back
      const settingsRef = doc(db, "app_settings", "main");
      batch.set(settingsRef, defaultSettings);
      await batch.commit();

      // Reset local state
      setCards(initialCards);
      setSettings(defaultSettings);
      setCurrentIndex(0);

      // Reset local storage
      localStorage.setItem("app_cards", JSON.stringify(initialCards));
      localStorage.setItem("app_settings", JSON.stringify(defaultSettings));
      localStorage.removeItem("deleted_cards");
      return true;
    } catch (error) {
      console.warn("Firestore sync warning for reset:", error);
      // Fallback local reset
      setCards(initialCards);
      setSettings(defaultSettings);
      setCurrentIndex(0);
      localStorage.setItem("app_cards", JSON.stringify(initialCards));
      localStorage.setItem("app_settings", JSON.stringify(defaultSettings));
      localStorage.removeItem("deleted_cards");
      return true;
    }
  };

  const handleSaveFromManager = async (card: ProfileCardData, index: number | null) => {
    try {
      if (index !== null) {
        const updatedCard = { ...card };
        const newCards = [...cards];
        newCards[index] = updatedCard;
        setCards(newCards);
        
        // Save to Firestore (resolves immediately to cache if offline)
        await setDoc(doc(db, "cards", updatedCard.id), updatedCard);
      } else {
        const newId = Date.now().toString();
        const newCard = { ...card, id: newId };
        setCards([...cards, newCard]);
        
        // Save to Firestore (resolves immediately to cache if offline)
        await setDoc(doc(db, "cards", newId), newCard);
      }
    } catch (error) {
      console.warn("Firestore sync warning for card save from manager:", error);
    }
  };

  const handleSave = async (card: ProfileCardData) => {
    try {
      if (editingIndex !== null) {
        const updatedCard = { ...card };
        const newCards = [...cards];
        newCards[editingIndex] = updatedCard;
        setCards(newCards);
        
        // Save to Firestore (resolves immediately to cache if offline)
        await setDoc(doc(db, "cards", updatedCard.id), updatedCard);
      } else {
        const newId = Date.now().toString();
        const newCard = { ...card, id: newId };
        setCards([...cards, newCard]);
        
        // Save to Firestore (resolves immediately to cache if offline)
        await setDoc(doc(db, "cards", newId), newCard);
      }
    } catch (error) {
      console.warn("Firestore sync warning for card save:", error);
    }
    setMode('view');
  };

  const emptyCard: ProfileCardData = {
    id: '',
    name: 'ملف جديد',
    username: '@اسم_المستخدم',
    bio: 'أضف نبذة عنك هنا.',
    followers: '0',
    following: '0',
    coverPhoto: '',
    profilePhoto: '',
    socialLinks: {},
    followLink: '',
    isVerified: false,
    topIcon: ''
  };

  return (
    <div className="h-screen bg-[#eef2f6] flex flex-col overflow-hidden font-sans text-slate-800 relative" dir="rtl">
      {/* Dynamic Smooth Crossfading Background */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={`bg-${currentIndex}-${activeBg.bgType}-${activeBg.bgColor}-${activeBg.bgImage ? 'img' : 'no-img'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full"
          >
            {activeBg.bgType === 'none' ? (
              <div className="absolute inset-0 w-full h-full bg-[#eef2f6]">
                <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-400 rounded-full blur-[120px] opacity-20"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-emerald-400 rounded-full blur-[100px] opacity-20"></div>
              </div>
            ) : activeBg.bgType === 'color' ? (
              <div 
                className="absolute inset-0 w-full h-full bg-[#eef2f6] transition-all duration-300"
                style={{ 
                  backgroundColor: activeBg.bgColor
                }}
              >
                <div 
                  className="absolute inset-0 w-full h-full transition-all duration-300" 
                  style={{ 
                    backgroundColor: activeBg.bgColor, 
                    opacity: activeBg.bgOpacity / 100 
                  }}
                />
              </div>
            ) : activeBg.bgType === 'image' ? (
              <div className="absolute inset-0 w-full h-full bg-[#eef2f6]">
                <div 
                  className="absolute inset-0 w-full h-full bg-cover bg-center transition-all duration-300"
                  style={{ 
                    backgroundImage: `url(${activeBg.bgImage})`,
                    opacity: activeBg.bgOpacity / 100 
                  }}
                />
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>



      <main className="flex-1 flex overflow-hidden relative z-10">
        <div className="w-full h-full flex items-center justify-center">
             {mode === 'view' ? (
               <CardView 
                  cards={cards} 
                  onEdit={handleEdit} 
                  onAdd={handleAdd}
                  onOpenDetails={handleOpenDetails}
                  onSettingsRequest={handleSettingsRequest}
                  currentIndex={currentIndex}
                  setCurrentIndex={setCurrentIndex}
                  cardsStyle={settings.cardsStyle}
               />
             ) : mode === 'settings' ? (
               <div className="absolute inset-0 z-50 w-full h-full bg-white">
                 <SettingsView 
                    onClose={() => setMode('view')}
                    onManageCards={() => setMode('cardsManager')}
                    cards={cards}
                    setCards={setCards}
                    settings={settings}
                    setSettings={setSettings}
                    onResetPlatform={handleResetPlatform}
                 />
               </div>
             ) : mode === 'cardsManager' ? (
               <div className="absolute inset-0 z-50 w-full h-full bg-white">
                 <CardsManager 
                    cards={cards}
                    onCardsChange={handleCardsReorder}
                    onSaveCard={handleSaveFromManager}
                    onDeleteCard={handleDeleteCardByIndex}
                    onClose={() => setMode('settings')}
                 />
               </div>
             ) : null}
          </div>
          
          <AnimatePresence>
            {mode === 'details' && (
              <CardDetails
                card={cards[currentIndex]}
                onBack={() => setMode('view')}
              />
            )}
          </AnimatePresence>

          {/* Password Prompt Overlay */}
          <AnimatePresence>
            {showPasswordPrompt && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                dir="rtl"
              >
                <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-sm">
                  <h3 className="text-xl font-bold text-slate-800 mb-4 text-center">كلمة سر الإعدادات</h3>
                  <input 
                    type="password" 
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') submitPassword();
                    }}
                    placeholder="أدخل كلمة السر..."
                    className="w-full p-3 mb-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 text-center"
                    autoFocus
                  />
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowPasswordPrompt(false)}
                      className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                    >
                      إلغاء
                    </button>
                    <button 
                      onClick={submitPassword}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-colors"
                    >
                      دخول
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
      </main>
    </div>
  );
}

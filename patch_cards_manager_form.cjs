const fs = require('fs');
let content = fs.readFileSync('src/components/CardsManager.tsx', 'utf8');

const typeSelectionUI = `
          {isSelectingType ? (
            <div className="flex flex-col items-center justify-center py-12">
               <h3 className="text-xl font-bold text-slate-800 mb-8">اختر نوع البطاقة التي تريد إنشاءها:</h3>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl">
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'platform' })); setIsSelectingType(false); }}
                     className="flex flex-col items-center justify-center p-8 bg-white border-2 border-indigo-100 rounded-3xl hover:border-indigo-500 hover:shadow-md transition-all group"
                  >
                     <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <User size={32} />
                     </div>
                     <span className="font-bold text-lg text-slate-800">منصة تواصل</span>
                     <span className="text-sm text-slate-500 mt-2 text-center">بطاقة تحتوي على روابط وإحصائيات لمنصات التواصل الاجتماعي</span>
                  </button>
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'email' })); setIsSelectingType(false); }}
                     className="flex flex-col items-center justify-center p-8 bg-white border-2 border-rose-100 rounded-3xl hover:border-rose-500 hover:shadow-md transition-all group"
                  >
                     <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Mail size={32} />
                     </div>
                     <span className="font-bold text-lg text-slate-800">بريد إلكتروني</span>
                     <span className="text-sm text-slate-500 mt-2 text-center">بطاقة مخصصة للتواصل المباشر عبر البريد الإلكتروني</span>
                  </button>
                  <button 
                     onClick={() => { setFormData(prev => ({ ...prev, cardType: 'phone' })); setIsSelectingType(false); }}
                     className="flex flex-col items-center justify-center p-8 bg-white border-2 border-emerald-100 rounded-3xl hover:border-emerald-500 hover:shadow-md transition-all group"
                  >
                     <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Phone size={32} />
                     </div>
                     <span className="font-bold text-lg text-slate-800">رقم هاتف / واتساب</span>
                     <span className="text-sm text-slate-500 mt-2 text-center">بطاقة مخصصة للاتصال المباشر والمحادثات</span>
                  </button>
               </div>
            </div>
          ) : (
            <div className="flex flex-col gap-8 w-full">`;

content = content.replace('<div className="flex flex-col gap-8 w-full">', typeSelectionUI);

// Close the conditional block right before "Left Content"
content = content.replace(
  `          </div>
        </div>
      </div>

      {/* Left Content - Live Preview (20%) */}`,
  `            </div>
          )}
        </div>
      </div>

      {/* Left Content - Live Preview (20%) */}`
);

fs.writeFileSync('src/components/CardsManager.tsx', content);

const fs = require('fs');
let content = fs.readFileSync('src/components/ProfileCardUI.tsx', 'utf8');

// Add Mail and Phone icons to imports
content = content.replace(
  "import { Instagram, Twitter, Facebook, Linkedin, Github } from 'lucide-react';",
  "import { Instagram, Twitter, Facebook, Linkedin, Github, Mail, Phone } from 'lucide-react';"
);

// Conditional Social Icons
content = content.replace(
  '<div className="absolute top-3 right-4 flex items-center gap-2 text-white bg-slate-900 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm">',
  `{(!card.cardType || card.cardType === 'platform') && (
        <div className="absolute top-3 right-4 flex items-center gap-2 text-white bg-slate-900 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm">`
);
content = content.replace(
  `        </div>
      </div>
      {/* Bottom Content */}`,
  `        </div>
        )}
      </div>
      {/* Bottom Content */}`
);

// Subtitle under Name (Username / Email / Phone)
content = content.replace(
  '<p className="text-indigo-600 font-medium text-[10px] sm:text-xs">{card.username}</p>',
  `{(!card.cardType || card.cardType === 'platform') && <p className="text-indigo-600 font-medium text-[10px] sm:text-xs">{card.username}</p>}
          {card.cardType === 'email' && <p className="text-rose-600 font-medium text-[10px] sm:text-xs">{card.emailAddress}</p>}
          {card.cardType === 'phone' && <p className="text-emerald-600 font-medium text-[10px] sm:text-xs">{card.phoneNumber}</p>}`
);

// Conditionally render Stats or Action buttons
content = content.replace(
  `        {/* Stats */}
        <div className="grid grid-cols-3 gap-1 py-2 border-t border-slate-100 mb-2 shrink-0 w-full">`,
  `        {/* Stats */}
        {(!card.cardType || card.cardType === 'platform') && (
        <div className="grid grid-cols-3 gap-1 py-2 border-t border-slate-100 mb-2 shrink-0 w-full">`
);

content = content.replace(
  `          <div className="text-center">
            <p className="text-xs sm:text-sm font-bold text-slate-800">{card.followers}</p>
            <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">متابع</p>
          </div>
        </div>`,
  `          <div className="text-center">
            <p className="text-xs sm:text-sm font-bold text-slate-800">{card.followers}</p>
            <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">متابع</p>
          </div>
        </div>
        )}
        
        {card.cardType === 'email' && (
           <div className="w-full py-2 border-t border-slate-100 mb-2 shrink-0">
              <a href={\`mailto:\${card.emailAddress}\`} className="flex items-center justify-center gap-2 w-full py-2 bg-rose-50 text-rose-600 rounded-xl font-bold text-xs sm:text-sm hover:bg-rose-100 transition-colors">
                 <Mail size={16} /> مراسلة عبر البريد
              </a>
           </div>
        )}

        {card.cardType === 'phone' && (
           <div className="w-full py-2 border-t border-slate-100 mb-2 shrink-0 flex gap-2">
              <a href={\`tel:\${card.phoneNumber}\`} className="flex items-center justify-center gap-2 flex-1 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs sm:text-sm hover:bg-slate-200 transition-colors">
                 <Phone size={16} /> اتصال
              </a>
              <a href={\`https://wa.me/\${card.phoneNumber?.replace(/[^0-9]/g, '')}\`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 flex-1 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-xs sm:text-sm hover:bg-emerald-100 transition-colors">
                 واتساب
              </a>
           </div>
        )}`
);


fs.writeFileSync('src/components/ProfileCardUI.tsx', content);

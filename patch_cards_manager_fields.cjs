const fs = require('fs');
let content = fs.readFileSync('src/components/CardsManager.tsx', 'utf8');

// Update Basic Info section to include email/phone specific fields
const basicInfoRegex = /<div className="flex-1">\s*<label className="block text-sm font-bold text-slate-700 mb-2">المعرف \(Username\)<\/label>[\s\S]*?<\/div>/;

const newBasicInfoFields = `
                    <div className="flex-1">
                      {(!formData.cardType || formData.cardType === 'platform') && (
                         <>
                           <label className="block text-sm font-bold text-slate-700 mb-2">المعرف (Username)</label>
                           <input type="text" name="username" value={formData.username} onChange={handleChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" placeholder="@username" dir="ltr" />
                         </>
                      )}
                      {formData.cardType === 'email' && (
                         <>
                           <label className="block text-sm font-bold text-slate-700 mb-2">البريد الإلكتروني</label>
                           <input type="email" name="emailAddress" value={formData.emailAddress || ''} onChange={handleChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all" placeholder="example@email.com" dir="ltr" />
                         </>
                      )}
                      {formData.cardType === 'phone' && (
                         <>
                           <label className="block text-sm font-bold text-slate-700 mb-2">رقم الهاتف / واتساب</label>
                           <input type="tel" name="phoneNumber" value={formData.phoneNumber || ''} onChange={handleChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" placeholder="+966500000000" dir="ltr" />
                         </>
                      )}
                    </div>`;

content = content.replace(basicInfoRegex, newBasicInfoFields);

// Conditionally render Stats Section
const statsSectionStart = '{/* Section 2: Stats */}';
content = content.replace(statsSectionStart, `
            {(!formData.cardType || formData.cardType === 'platform') && (
            <>
            {/* Section 2: Stats */}`);

const statsSectionEnd = `               </div>
            </div>`;
// Replace the first occurrence of statsSectionEnd after statsSectionStart
const parts = content.split('            {/* Section 3: Images */}');
parts[0] = parts[0].replace(statsSectionEnd, statsSectionEnd + '\n            </>\n            )}');
content = parts.join('            {/* Section 3: Images */}');


// Conditionally render Links Section
const linksSectionStart = '{/* Section 5: Links */}';
content = content.replace(linksSectionStart, `
            {(!formData.cardType || formData.cardType === 'platform') && (
            <>
            {/* Section 5: Links */}`);

// We find "Save Button" and put the close tag right before it
content = content.replace('{/* Save Button */}', `            </>\n            )}\n\n            {/* Save Button */}`);

fs.writeFileSync('src/components/CardsManager.tsx', content);

const fs = require('fs');
let content = fs.readFileSync('src/components/CardsManager.tsx', 'utf8');

// remove lines 270 and 271:
//             </>
//             )}
content = content.replace("               </div>\n            </div>\n            </>\n            )}\n          ) : (", "               </div>\n            </div>\n          ) : (");

// we still need to close Section 2 and Section 5 properly.
// Let's do it carefully.
// Find Section 3 start, and put </>\n)} before the closing div of section 2.
// The end of Section 2 is right before {/* Section 3: Images */}
content = content.replace(
  `               </div>\n            </div>\n\n            {/* Section 3: Images */}`,
  `               </div>\n            </div>\n            </>\n            )}\n\n            {/* Section 3: Images */}`
);

fs.writeFileSync('src/components/CardsManager.tsx', content);

const fs = require('fs');
const lines = fs.readFileSync('src/components/CardsManager.tsx', 'utf8').split('\n');
for (let i = 508; i < 530; i++) {
  if (lines[i]) {
    console.log(`${i + 1}: ${JSON.stringify(lines[i])}`);
  }
}

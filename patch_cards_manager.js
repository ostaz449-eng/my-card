const fs = require('fs');
let content = fs.readFileSync('src/components/CardsManager.tsx', 'utf8');

// 1. Add Phone, Mail to imports
content = content.replace(
  "import { \n  User, \n  Image as ImageIcon,",
  "import { \n  User, \n  Image as ImageIcon,\n  Phone,\n  Mail,"
);

// 2. Add isSelectingType state and update useEffect
content = content.replace(
  "  const [isSaved, setIsSaved] = useState(false);\n\n  useEffect(() => {\n    if (selectedCardIndex !== null && cards[selectedCardIndex]) {\n      setFormData(cards[selectedCardIndex]);\n    } else {\n      setFormData(emptyCard);\n    }\n    setIsSaved(false);\n  }, [selectedCardIndex, cards]);",
  `  const [isSaved, setIsSaved] = useState(false);
  const [isSelectingType, setIsSelectingType] = useState(false);

  useEffect(() => {
    if (selectedCardIndex !== null && cards[selectedCardIndex]) {
      setFormData(cards[selectedCardIndex]);
      setIsSelectingType(false);
    } else {
      setFormData({ ...emptyCard, cardType: undefined });
      setIsSelectingType(true);
    }
    setIsSaved(false);
  }, [selectedCardIndex, cards]);`
);

fs.writeFileSync('src/components/CardsManager.tsx', content);

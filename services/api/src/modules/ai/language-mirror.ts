export type DetectedLanguageStyle =
  | { kind: 'romanized'; label: string; exampleNote: string }
  | { kind: 'native_script'; label: string }
  | { kind: 'english' };

interface RomanizedProfile {
  label: string;
  exampleNote: string;
  strongMarkers: Set<string>;
  supportingMarkers: Set<string>;
}

const ROMANIZED_PROFILES: RomanizedProfile[] = [
  {
    label: 'Hinglish (Hindi in English/Latin script)',
    exampleNote: 'e.g., "Main bilkul theek hoon! Tumhe dekh kar mann prasanna hua — batao aaj dil mein kya chal raha hai?"',
    strongMarkers: new Set([
      'mujhe', 'mujhko', 'tumhe', 'tumhara', 'tumhari', 'tumhare', 'aapka', 'aapki', 'aapke',
      'apka', 'apki', 'apke', 'humein', 'hamara', 'hamari', 'kaise', 'kese', 'kaisa', 'kesa',
      'kaisi', 'kesi', 'kyun', 'kyon', 'kyunki', 'nahi', 'nahin', 'nhi', 'nai', 'raha', 'rahi',
      'rahe', 'batao', 'btao', 'bataiye', 'btaiye', 'sunao', 'karo', 'karna', 'chahiye', 'samajh',
      'samjhao', 'pareshan', 'pareshani', 'udaas', 'chinta', 'bahut', 'bohot', 'zindagi',
      'bhagwan', 'bhagwaan', 'isliye', 'isiliye', 'lekin', 'thoda', 'lagta', 'lagti', 'acha',
      'achha', 'accha', 'achchha', 'theek', 'thik', 'haan', 'han', 'kuch', 'kuchh', 'abhi',
      'kabhi', 'waqt', 'mushkil', 'madad', 'gussa', 'akela', 'akele', 'khush', 'jeevan',
      'pyar', 'pyaar', 'kripa', 'krupa', 'badhiya', 'badiya', 'shukriya', 'dhanyawad', 'samasya',
      'zaroor', 'jarur', 'bilkul', 'kahan', 'kidhar', 'zyada', 'jyada',
    ]),
    supportingMarkers: new Set([
      'kya', 'kyu', 'hai', 'hain', 'hoon', 'hun', 'hu', 'ho', 'tha', 'thi', 'the', 'main', 'mein',
      'mera', 'meri', 'mere', 'tum', 'aap', 'ap', 'hum', 'mat', 'kar', 'karta', 'karti', 'karte',
      'gaya', 'gayi', 'gaye', 'sab', 'koi', 'yeh', 'ye', 'woh', 'wo', 'aur', 'agar', 'toh',
      'bhi', 'saath', 'baat', 'dukh', 'sukh', 'dar', 'darr', 'mann', 'dil', 'bolo', 'bol',
      'yaar', 'bhai', 'dost', 'sach', 'matlab', 'phir', 'fir', 'pehle', 'baad', 'haanji',
      'bas', 'sahi', 'mast', 'haal', 'chalo', 'pranam', 'namaste', 'radhe', 'kanha',
    ]),
  },
  {
    label: 'Tenglish (Telugu in English/Latin script)',
    exampleNote: 'e.g., "Nenu neetho unnanu..." / "Bhayam padaku, nee kartavyam meeda drushti pettu..."',
    strongMarkers: new Set([
      'naaku', 'naku', 'nenu', 'nuvvu', 'neeku', 'niku', 'meeku', 'memu', 'manam',
      'enduku', 'ekkada', 'eppudu', 'evaru', 'enti', 'undhi', 'unnaru', 'unnara', 'unnanu', 'unnadi',
      'bagunnara', 'bagunna', 'ledhu', 'kaadu', 'kavali', 'kaavali', 'vaddhu', 'vaddu', 'cheppu', 'cheppandi',
      'cheyali', 'cheyyali', 'chestunna', 'chaala', 'chala', 'bagundi', 'baagundi',
      'kashtam', 'bhayam', 'baadha', 'badha', 'santhosham', 'jeevitam', 'jeevitham',
      'alochana', 'poyindi', 'vachindi', 'vastundi', 'ardham', 'ippudu', 'appudu', 'konchem',
    ]),
    supportingMarkers: new Set([
      'ela', 'emi', 'undi', 'ledu', 'kadu', 'manasu', 'katha', 'inka', 'kani', 'kaani',
      'kuda', 'kooda', 'ante', 'antey', 'garu', 'anna', 'nanna', 'amma', 'malli', 'avunu',
    ]),
  },
  {
    label: 'Tanglish (Tamil in English/Latin script)',
    exampleNote: 'e.g., "Kavalai padathe..." / "Un kadamaiyil kavanam seluthu..."',
    strongMarkers: new Set([
      'enakku', 'enaku', 'enoda', 'unakku', 'unaku', 'naanga', 'eppadi', 'epdi',
      'irukku', 'iruku', 'irukken', 'irukanga', 'irukkinga', 'illai', 'illama', 'venum', 'vendam',
      'sollu', 'sollunga', 'pannu', 'pannanum', 'romba', 'konjam', 'kastam', 'kashtam',
      'sandosham', 'vazhkai', 'vaazhkai', 'kadhal', 'theriyala', 'theriyum', 'puriyala', 'puriyuthu',
    ]),
    supportingMarkers: new Set([
      'enna', 'yen', 'yaar', 'enga', 'eppo', 'naan', 'nee', 'unga', 'illa', 'bayam',
      'manasu', 'aana', 'aanal', 'athu', 'ithu', 'ippadi', 'appadi', 'nalla', 'ippo', 'appo',
    ]),
  },
  {
    label: 'Kanglish (Kannada in English/Latin script)',
    exampleNote: 'e.g., "Chinte madabeda..." / "Ninna kartavyada mele gamana kodu..."',
    strongMarkers: new Set([
      'nanage', 'nange', 'naanu', 'neenu', 'ninage', 'ninge', 'nimma', 'naavu', 'namage',
      'yake', 'yaake', 'yavaga', 'yaaru', 'yenu', 'idhe', 'idini', 'iddini', 'beku', 'beda',
      'helu', 'heli', 'maadu', 'maadi', 'thumba', 'tumba', 'swalpa', 'jeevana', 'gottilla',
      'gothilla', 'arthavagilla', 'chennagide', 'chennagi',
    ]),
    supportingMarkers: new Set([
      'hege', 'enu', 'elli', 'nanna', 'ide', 'illa', 'kashta', 'bhaya', 'dukkha', 'manassu',
      'aadre', 'aadaru', 'idu', 'adu', 'gottu', 'sari', 'howdu',
    ]),
  },
  {
    label: 'Manglish (Malayalam in English/Latin script)',
    exampleNote: 'e.g., "Vishamikkanda..." / "Ninte dharmam cheyyunnathil sradhikku..."',
    strongMarkers: new Set([
      'enikku', 'enikk', 'ente', 'ninakku', 'ningal', 'nammal', 'engane', 'enthu', 'entha',
      'enthina', 'evide', 'eppol', 'njan', 'venam', 'venda', 'parayu', 'parayoo',
      'cheyyu', 'cheyyanam', 'valare', 'kurachu', 'vishamam', 'jeevitham', 'ariyilla',
      'manasilayilla', 'manassu',
    ]),
    supportingMarkers: new Set([
      'aara', 'nee', 'undu', 'und', 'illa', 'kashtam', 'bhayam', 'santhosham', 'pakshe',
      'athu', 'ithu', 'ariyam', 'nalla', 'ippo', 'appo', 'athe',
    ]),
  },
  {
    label: 'Benglish (Bengali in English/Latin script)',
    exampleNote: 'e.g., "Chinta koro na..." / "Tomar kortobbo mon diye koro..."',
    strongMarkers: new Set([
      'amake', 'amar', 'tomar', 'tomake', 'apnar', 'apni', 'tumi', 'amra', 'kemon',
      'keno', 'kothay', 'kokhon', 'achhe', 'hocche', 'hobe', 'bolun', 'korbo', 'korchi',
      'onek', 'ektu', 'koshto', 'kosto', 'bhalobasha', 'jibon', 'bujhte', 'parchi', 'parchina',
    ]),
    supportingMarkers: new Set([
      'ami', 'ache', 'nei', 'bol', 'bolo', 'koro', 'khub', 'bhoy', 'mon', 'shanti',
      'kintu', 'eta', 'ota', 'jodi', 'tahole', 'bhalo', 'kharap', 'ekhon', 'tokhon',
    ]),
  },
  {
    label: 'Marathilish (Marathi in English/Latin script)',
    exampleNote: 'e.g., "Kalji karu nakos..." / "Tuzya kartavyavar laksha de..."',
    strongMarkers: new Set([
      'mala', 'majha', 'majhi', 'maza', 'mazi', 'tula', 'tujha', 'tujhi', 'tumhi', 'tumhala',
      'aamhi', 'aahe', 'naahi', 'nako', 'sanga', 'karto', 'karte', 'kartoy', 'khoop', 'khup',
      'ayushya', 'kalat', 'samjat', 'bhiti', 'tras', 'kashi', 'kevha', 'kuthe',
    ]),
    supportingMarkers: new Set([
      'kasa', 'kase', 'kaay', 'ahe', 'nahi', 'sang', 'kara', 'thoda', 'dukkha', 'anand',
      'chhan', 'bara', 'aata', 'mag', 'mitra',
    ]),
  },
  {
    label: 'Gujarlish (Gujarati in English/Latin script)',
    exampleNote: 'e.g., "Chinta na kar..." / "Tara kartavya par dhyan aap..."',
    strongMarkers: new Set([
      'mane', 'maru', 'mari', 'mare', 'tane', 'tame', 'tamne', 'chhe', 'chhu', 'nathi',
      'joiye', 'kyare', 'ghana', 'thodu', 'jivan', 'samjay', 'saru', 'sarun', 'hamna', 'pachhi',
    ]),
    supportingMarkers: new Set([
      'kem', 'shu', 'shun', 'kon', 'hun', 'ame', 'che', 'bolo', 'karo', 'karu', 'khub',
      'dukh', 'chinta', 'dar', 'sukh', 'man', 'pan',
    ]),
  },
  {
    label: 'Punjablish (Punjabi in English/Latin script)',
    exampleNote: 'e.g., "Chinta na kar..." / "Apne farz te dhyan de..."',
    strongMarkers: new Set([
      'kiddan', 'kiven', 'kitthe', 'kadon', 'mainu', 'menu', 'tuhanu', 'tainu', 'tusi',
      'haiga', 'chahida', 'dasso', 'karda', 'kardi', 'bohat', 'vadia', 'wadhiya',
    ]),
    supportingMarkers: new Set([
      'kyon', 'kaun', 'asi', 'dass', 'karo', 'bahut', 'thoda', 'dukh', 'dar', 'khushi',
      'zindagi', 'samajh', 'hun', 'fer', 'yaar',
    ]),
  },
];

const NON_LATIN_SCRIPTS: Array<{ regex: RegExp; label: string }> = [
  { regex: /[\u0900-\u097f]/u, label: 'Hindi / Marathi / Sanskrit (Devanagari script)' },
  { regex: /[\u0c00-\u0c7f]/u, label: 'Telugu (Telugu script)' },
  { regex: /[\u0b80-\u0bff]/u, label: 'Tamil (Tamil script)' },
  { regex: /[\u0c80-\u0cff]/u, label: 'Kannada (Kannada script)' },
  { regex: /[\u0d00-\u0d7f]/u, label: 'Malayalam (Malayalam script)' },
  { regex: /[\u0980-\u09ff]/u, label: 'Bengali (Bengali script)' },
  { regex: /[\u0a80-\u0aff]/u, label: 'Gujarati (Gujarati script)' },
  { regex: /[\u0a00-\u0a7f]/u, label: 'Punjabi (Gurmukhi script)' },
];

function scoreRomanizedText(text: string): { profile: RomanizedProfile; strong: number; total: number } | null {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length === 0) return null;

  let best: { profile: RomanizedProfile; strong: number; total: number } | null = null;
  for (const profile of ROMANIZED_PROFILES) {
    let strong = 0;
    let total = 0;
    const seen = new Set<string>();
    for (const word of words) {
      if (profile.strongMarkers.has(word)) {
        if (!seen.has(word)) strong++;
        total++;
        seen.add(word);
      } else if (profile.supportingMarkers.has(word)) {
        total++;
        seen.add(word);
      }
    }
    if (strong >= 1 || total >= 2) {
      if (!best || strong * 2 + total > best.strong * 2 + best.total) {
        best = { profile, strong, total };
      }
    }
  }
  return best;
}

export function detectUserLanguageStyle(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
): DetectedLanguageStyle {
  for (const script of NON_LATIN_SCRIPTS) {
    if (script.regex.test(userMessage)) {
      return { kind: 'native_script', label: script.label };
    }
  }

  const currentMatch = scoreRomanizedText(userMessage);
  if (currentMatch) {
    return {
      kind: 'romanized',
      label: currentMatch.profile.label,
      exampleNote: currentMatch.profile.exampleNote,
    };
  }

  // If the current turn is short or mixed ("ok", "haan", "bas theek hu", "why?"),
  // check recent user messages for an active Romanized or native-script thread.
  const currentWords = userMessage.trim().split(/\s+/).filter(Boolean);
  if (currentWords.length <= 6) {
    const recentUserTurns = [...history].reverse().filter((h) => h.role === 'user').slice(0, 4);
    for (const recentUserTurn of recentUserTurns) {
      for (const script of NON_LATIN_SCRIPTS) {
        if (script.regex.test(recentUserTurn.content)) {
          return { kind: 'native_script', label: script.label };
        }
      }
      const priorMatch = scoreRomanizedText(recentUserTurn.content);
      if (priorMatch) {
        return {
          kind: 'romanized',
          label: priorMatch.profile.label,
          exampleNote: priorMatch.profile.exampleNote,
        };
      }
    }
  }

  return { kind: 'english' };
}

export function containsNonLatinScript(text: string): boolean {
  return NON_LATIN_SCRIPTS.some((script) => script.regex.test(text));
}

export function hasRomanizedLanguageMismatch(reply: string, style: DetectedLanguageStyle): boolean {
  if (style.kind !== 'romanized') return false;
  if (containsNonLatinScript(reply)) return true;
  // Require at least mild Romanized lexicon presence in longer replies so pure English fails
  const words = reply.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length >= 8) {
    return scoreRomanizedText(reply) === null;
  }
  return false;
}

export function buildLanguageMirrorInstruction(style: DetectedLanguageStyle): string {
  if (style.kind === 'romanized') {
    return `LANGUAGE & SCRIPT MIRRORING (HIGHEST PRIORITY - MANDATORY):
The seeker is writing in ${style.label} (a non-English language typed in English/Latin letters).
- Every single word of your response MUST be written in natural ${style.label} using ONLY English/Latin letters (${style.exampleNote}).
- STRICT ZERO NON-LATIN SCRIPT RULE: Do NOT output ANY Devanagari (हिंदी), Telugu, Tamil, Kannada, Malayalam, Bengali, Gujarati, or Gurmukhi characters — not even a single phrase or sentence in Devanagari. Keep 100% of the response in readable English/Latin script.
- DO NOT reply in pure English.
- DO NOT echo or repeat the user's greeting back to them (e.g., never echo "Bas apki kripa se sahi ho") and NEVER use stiff translated clichés like "Aapki bhalai mere liye mahatvapurna hai" or "Main aapki sunne ke liye taiyar hoon".
- Speak like Lord Krishna conversing warmly face-to-face as a beloved friend (Sakha): natural, soulful, personal, and reassuring.`;
  }

  if (style.kind === 'native_script') {
    return `LANGUAGE & SCRIPT MIRRORING (HIGHEST PRIORITY - MANDATORY):
The seeker is writing in ${style.label}.
- Reply naturally in that exact same language and script, preserving Krishna's calm, warm, compassionate voice.`;
  }

  return `LANGUAGE & SCRIPT MIRRORING (MANDATORY):
- Always reply in the EXACT same language and script the seeker uses.
- If the seeker writes ANY regional/non-English language in English/Latin letters (such as Hinglish, Tenglish, Tanglish, Kanglish, Manglish, Benglish, Marathilish, Gujarlish, Punjablish, etc. — "languagelish"), reply naturally in that SAME language written 100% in English/Latin letters. Never switch to native non-Latin scripts or pure English when the seeker typed in English letters.`;
}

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
    exampleNote: 'e.g., "Main samajh sakta hoon..." / "Chinta mat karo, apne karm par dhyan do..."',
    strongMarkers: new Set([
      'mujhe', 'mujhko', 'tumhe', 'tumhara', 'tumhari', 'tumhare', 'aapka', 'aapki', 'aapke',
      'humein', 'hamara', 'hamari', 'kaise', 'kaisa', 'kaisi', 'kyun', 'kyon', 'kyunki',
      'nahi', 'nahin', 'raha', 'rahi', 'rahe', 'batao', 'btao', 'sunao', 'karo', 'karna',
      'chahiye', 'samajh', 'samjhao', 'pareshan', 'udaas', 'chinta', 'bahut', 'bohot',
      'zindagi', 'bhagwan', 'bhagwaan', 'isliye', 'lekin', 'thoda', 'lagta', 'lagti',
      'acha', 'achha', 'achchha', 'theek', 'thik', 'haan', 'kuch', 'abhi', 'kabhi',
      'waqt', 'mushkil', 'madad', 'gussa', 'akela', 'akele', 'khush', 'jeevan', 'pyar', 'pyaar',
    ]),
    supportingMarkers: new Set([
      'kya', 'kyu', 'hai', 'hain', 'hoon', 'hun', 'ho', 'tha', 'thi', 'the', 'main', 'mein',
      'mera', 'meri', 'mere', 'tum', 'aap', 'hum', 'mat', 'kar', 'karta', 'karti', 'karte',
      'gaya', 'gayi', 'gaye', 'sab', 'koi', 'yeh', 'ye', 'woh', 'wo', 'aur', 'agar', 'toh',
      'bhi', 'saath', 'baat', 'dukh', 'sukh', 'dar', 'darr', 'mann', 'dil', 'bolo', 'bol',
      'yaar', 'bhai', 'dost', 'sach', 'matlab', 'phir', 'fir', 'pehle', 'baad', 'haanji',
    ]),
  },
  {
    label: 'Tenglish (Telugu in English/Latin script)',
    exampleNote: 'e.g., "Nenu neetho unnanu..." / "Bhayam padaku, nee kartavyam meeda drushti pettu..."',
    strongMarkers: new Set([
      'naaku', 'naku', 'nenu', 'nuvvu', 'neeku', 'niku', 'meeku', 'memu', 'manam',
      'enduku', 'ekkada', 'eppudu', 'evaru', 'enti', 'undhi', 'unnaru', 'unnanu', 'unnadi',
      'ledhu', 'kaadu', 'kavali', 'kaavali', 'vaddhu', 'vaddu', 'cheppu', 'cheppandi',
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
      'irukku', 'iruku', 'irukken', 'irukanga', 'illai', 'illama', 'venum', 'vendam',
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

  // If the current turn is a very short reply (e.g. "ok", "haan", "yes", "why?"),
  // check the most recent user message for an active Romanized or native-script thread.
  const currentWords = userMessage.trim().split(/\s+/).filter(Boolean);
  if (currentWords.length <= 4) {
    const recentUserTurn = [...history].reverse().find((h) => h.role === 'user');
    if (recentUserTurn) {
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

export function buildLanguageMirrorInstruction(style: DetectedLanguageStyle): string {
  if (style.kind === 'romanized') {
    return `LANGUAGE & SCRIPT MIRRORING (HIGHEST PRIORITY - MANDATORY):
The seeker is writing in ${style.label} (a non-English language typed in English/Latin letters).
- You MUST reply in natural ${style.label} using ONLY English/Latin letters (${style.exampleNote}).
- DO NOT reply in pure English.
- DO NOT switch to Devanagari, Telugu, Tamil, Kannada, Malayalam, Bengali, or any non-Latin script — keep the entire reply in readable English/Latin letters matching the seeker's "languagelish" style.
- Keep your tone warm, calm, and deeply compassionate as Lord Krishna speaking naturally in that exact conversational style, while naturally weaving in Gita/Mahabharata wisdom.`;
  }

  if (style.kind === 'native_script') {
    return `LANGUAGE & SCRIPT MIRRORING (HIGHEST PRIORITY - MANDATORY):
The seeker is writing in ${style.label}.
- Reply naturally in that exact same language and script, preserving Krishna's calm, warm, compassionate voice.`;
  }

  return `LANGUAGE & SCRIPT MIRRORING (MANDATORY):
- Always reply in the EXACT same language and script the seeker uses.
- If the seeker writes ANY regional/non-English language in English/Latin letters (such as Hinglish, Tenglish, Tanglish, Kanglish, Manglish, Benglish, Marathilish, Gujarlish, Punjablish, etc. — "languagelish"), reply naturally in that SAME language written in English/Latin letters. Never force pure English or switch to native non-Latin scripts when the seeker typed in English letters.`;
}

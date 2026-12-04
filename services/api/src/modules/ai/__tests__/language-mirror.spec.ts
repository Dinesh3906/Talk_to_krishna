import { describe, expect, it } from 'vitest';
import {
  buildLanguageMirrorInstruction,
  containsNonLatinScript,
  detectUserLanguageStyle,
  hasRomanizedLanguageMismatch,
} from '../language-mirror.js';
import { KrishnaPersonaService } from '../krishna-persona.service.js';

describe('detectUserLanguageStyle & KrishnaPersonaService language mirroring', () => {
  it('detects Hinglish and instructs Krishna to reply in Hinglish using Latin script', () => {
    const style = detectUserLanguageStyle('Krishna mujhe bahut tension ho rahi hai, main kya karu?');
    expect(style.kind).toBe('romanized');
    if (style.kind === 'romanized') {
      expect(style.label).toContain('Hinglish');
    }

    const messages = KrishnaPersonaService.buildPrompt(
      'Krishna mujhe bahut tension ho rahi hai, main kya karu?',
      [],
      [],
      { isMahabharataRelevant: false, corpusDoesNotEstablish: false },
    );
    expect(messages[0].content).toContain('Hinglish (Hindi in English/Latin script)');
    expect(messages[0].content).toContain('ONLY English/Latin letters');
    expect(messages[0].content).toContain('DO NOT reply in pure English');
  });

  it('detects Tenglish, Tanglish, Kanglish, Manglish, Benglish, Marathilish, Gujarlish, and Punjablish', () => {
    const cases = [
      ['Naaku chaala bhayam ga undi, nenu em cheyali?', 'Tenglish'],
      ['Enakku romba kashtama irukku, naan enna pannanum?', 'Tanglish'],
      ['Nanage thumba bhaya aagtide, naanu yenu maadu?', 'Kanglish'],
      ['Enikku valare vishamam undu, njan enthu cheyyanam?', 'Manglish'],
      ['Amar khub koshto hocche, ami ki korbo?', 'Benglish'],
      ['Mala khoop tras hotoy, mi kay karu?', 'Marathilish'],
      ['Mane ghana chinta thay chhe, hu shu karu?', 'Gujarlish'],
      ['Mainu bohat tension ho rahi hai, dasso main ki karan?', 'Punjablish'],
    ] as const;

    for (const [text, expectedLabel] of cases) {
      const style = detectUserLanguageStyle(text);
      expect(style.kind).toBe('romanized');
      if (style.kind === 'romanized') {
        expect(style.label).toContain(expectedLabel);
      }
    }
  });

  it('preserves Romanized language style across short follow-up turns', () => {
    const style = detectUserLanguageStyle('haan, aur batao', [
      { role: 'user', content: 'Mujhe exam ki bahut chinta ho rahi hai' },
      { role: 'assistant', content: 'Chinta mat karo, apne prayas par dhyan do.' },
    ]);
    expect(style.kind).toBe('romanized');
    if (style.kind === 'romanized') {
      expect(style.label).toContain('Hinglish');
    }
  });

  it('keeps standard English queries (even with Sanskrit terms like Dharma/Karma/Gita) as English', () => {
    const style = detectUserLanguageStyle('Tell me what the Bhagavad Gita teaches about Dharma and Karma.');
    expect(style.kind).toBe('english');
    expect(buildLanguageMirrorInstruction(style)).toContain('Always reply in the EXACT same language and script');
  });

  it('detects native scripts cleanly', () => {
    const style = detectUserLanguageStyle('कृष्ण मुझे बहुत चिंता हो रही है');
    expect(style.kind).toBe('native_script');
  });

  it('detects casual SMS Hinglish phrases like Kese ho aap and Bas apki kripa se sahi hu', () => {
    const turn1 = detectUserLanguageStyle('Kese ho aap');
    expect(turn1.kind).toBe('romanized');
    if (turn1.kind === 'romanized') {
      expect(turn1.label).toContain('Hinglish');
    }

    const turn2 = detectUserLanguageStyle('Bas apki kripa se sahi hu', [
      { role: 'user', content: 'Kese ho aap' },
    ]);
    expect(turn2.kind).toBe('romanized');
    if (turn2.kind === 'romanized') {
      expect(turn2.label).toContain('Hinglish');
    }
  });

  it('flags Devanagari or pure English leakage inside a Hinglish reply via hasRomanizedLanguageMismatch', () => {
    const style = detectUserLanguageStyle('Kese ho aap');
    expect(containsNonLatinScript('Mere dost, आपकी भलाई महत्वपूर्ण है')).toBe(true);
    expect(hasRomanizedLanguageMismatch('Mere dost, aap kaise ho? आपकी भलाई महत्वपूर्ण है।', style)).toBe(true);
    expect(hasRomanizedLanguageMismatch('Main bilkul theek hoon! Tumhe dekh kar mann prasanna hua, batao aaj kya baat hai?', style)).toBe(false);
    expect(hasRomanizedLanguageMismatch('I am doing very well today, how can I help you with your life problems?', style)).toBe(true);
  });
});

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../i18n';
import { ALL_VOICE_LANGS, toUiLang, type VoiceLang } from '../voice/langs';

const STORAGE_KEY = 'sahayak_voice_lang';

type LangCtx = {
  voiceLang: VoiceLang;
  setVoiceLang: (lang: VoiceLang) => void;
};

const LanguageContext = createContext<LangCtx>({
  voiceLang: 'hi',
  setVoiceLang: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [voiceLang, setVoiceLangState] = useState<VoiceLang>('hi');

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored && ALL_VOICE_LANGS.some((l) => l.code === stored)) {
        const next = stored as VoiceLang;
        setVoiceLangState(next);
        void i18n.changeLanguage(toUiLang(next));
      } else {
        void i18n.changeLanguage(toUiLang('hi'));
      }
    });
  }, [i18n]);

  const setVoiceLang = useCallback(
    (next: VoiceLang) => {
      setVoiceLangState(next);
      void AsyncStorage.setItem(STORAGE_KEY, next);
      void i18n.changeLanguage(toUiLang(next));
    },
    [i18n],
  );

  return (
    <LanguageContext.Provider value={{ voiceLang, setVoiceLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useVoiceLang() {
  return useContext(LanguageContext);
}

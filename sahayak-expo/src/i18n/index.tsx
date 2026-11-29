import React, { createContext, useCallback, useContext, useState } from 'react';
import en from './en.json';
import hi from './hi.json';
import te from './te.json';

export type AppLanguage = 'en' | 'hi' | 'te';

const DICTS: Record<AppLanguage, Record<string, string>> = { en, hi, te };

type I18nCtx = {
  lang: AppLanguage;
  changeLanguage: (next: AppLanguage) => Promise<void>;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nCtx>({
  lang: 'en',
  changeLanguage: async () => {},
  t: (key) => key,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<AppLanguage>('en');

  const changeLanguage = useCallback(async (next: AppLanguage) => {
    if (next === 'en' || next === 'hi' || next === 'te') {
      setLang(next);
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      let raw = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          raw = raw.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), String(v));
        }
      }
      return raw;
    },
    [lang],
  );

  return (
    <I18nContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(I18nContext);
  return {
    t: ctx.t,
    i18n: {
      language: ctx.lang,
      changeLanguage: ctx.changeLanguage,
    },
  };
}

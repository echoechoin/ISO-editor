import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import zh from './zh.json';
import en from './en.json';

const STORAGE_KEY = 'iso-editor-lang';

const savedLang = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) || navigator.language.startsWith('zh') ? 'zh' : 'en';
  } catch {
    return 'zh';
  }
};

i18n.use(initReactI18next).init({
  resources: { zh: { translation: zh }, en: { translation: en } },
  lng: savedLang(),
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch (_) {}
});

export default i18n;

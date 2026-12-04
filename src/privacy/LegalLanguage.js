const documents = {
  'game-terms': {
    en: { file: 'game-terms', title: 'Game terms' },
    tr: { file: 'game-terms-tr', title: 'Oyun koşulları' },
  },
  terms: {
    en: { file: 'terms', title: 'Online service terms' },
    tr: { file: 'terms-tr', title: 'Çevrimiçi hizmet koşulları' },
  },
  privacy: {
    en: { file: 'privacy', title: 'Privacy policy' },
    tr: { file: 'kvkk', title: 'KVKK aydınlatma metni' },
  },
  ads: {
    en: { file: 'ads', title: 'Advertising information' },
    tr: { file: 'ads-tr', title: 'Reklam bilgilendirmesi' },
  },
  support: {
    en: { file: 'support', title: 'Support & parents' },
    tr: { file: 'support-tr', title: 'Destek ve ebeveynler' },
  },
  'delete-account': {
    en: { file: 'delete-account', title: 'Account deletion' },
    tr: { file: 'delete-account-tr', title: 'Hesap silme' },
  },
  notices: {
    en: { file: 'notices', title: 'Third-party licenses' },
    tr: { file: 'notices', title: 'Üçüncü taraf lisansları' },
  },
};

export const legalDocumentIds = Object.keys(documents);

export function legalLanguage(locale = globalThis.navigator?.language) {
  return locale?.toLowerCase().split(/[-_]/)[0] === 'tr' ? 'tr' : 'en';
}

export function legalPage(document, language) {
  const entry = Object.hasOwn(documents, document) ? documents[document] : documents.privacy;
  return entry[language === 'tr' ? 'tr' : 'en'];
}

export function legalDocumentTitle(document, language, t) {
  return t(legalPage(document, language).title);
}

// Application constants
export const ClientDownloadLinkWindows = 'https://www.mediafire.com/file/0cjmkt2et9u5m1v/Aldoria_OT_Server.exe/file';
export const ClientDownloadLinkAndroid = 'https://www.mediafire.com/file/oc2jd6r7nxrf2u7/Aldoria_MOBILE.apk/file';
export const ForumLink = 'https://aldoriaotserver.forumeiros.com/';
export const itemsLink = 'https://item-images.ots.me/800/';
export const linkStore = 'https://wa.me//5551996520014?text=Ola%20vi%20a%20loja%20do%20Aldoria%20e%20Tenho%20interesse%20em%20algo%20;D';

// Vocation mappings
export const VOCATION_MAP = {
  0: 'Sem vocação',
  13: 'Rooker',
  1: 'Sorcerer',
  9: 'Super Master Sorcerer',
  2: 'Druid',
  10: 'Super Elder Druid',
  3: 'Paladin',
  11: 'Super Royal Paladin',
  4: 'Knight',
  12: 'Super Elite Knight',
  5: 'Master Sorcerer',
  6: 'Elder Druid',
  7: 'Royal Paladin',
  8: 'Elite Knight'
};


export const VOCATION_GROUPS = {
  'Sem vocação': [0, 13],
  'Sorcerer': [1, 5, 9],
  'Druid': [2, 6, 10],
  'Paladin': [3, 7, 11],
  'Knight': [4, 8, 12]
};

// Position mappings
export const POSITION_MAP = {
  0: 'Player',
  1: 'Tutor',
  2: 'Senior Tutor',
  3: 'Game Master',
  4: 'Community Manager',
  5: 'God'
};

// Sex mappings
export const SEX_MAP = {
  0: 'Female',
  1: 'Male',
  2: 'Male',
  3: 'Male',
  4: 'Male',
  5: 'Male',
  6: 'Male'
};

// Inventory mappings
export const INVENTORY_SLOT_ORDER = [
  2, 1, 3,
  6, 4, 5,
  9, 7, 10,
  0, 8, 0
];

export const SLOT_NAMES = {
  1: 'Cabeça',
  2: 'Colar',
  3: 'Costas',
  4: 'Corpo',
  5: 'Mão Direita',
  6: 'Mão Esquerda',
  7: 'Calças',
  8: 'Pés',
  9: 'Anel',
  10: 'Cinto',
};

// Vocation icons
export const VOCATION_ICONS = {
  'Sorcerer': 'icon-sorcerer.png',
  'Druid': 'icon-druid.png',
  'Paladin': 'icon-paladin.png',
  'Knight': 'icon-knight.png',
  'Sem Vocação': 'icon-sorcerer.png' // Default fallback
};

// Skills mappings
export const SKILL_OPTIONS = [
  'magic_level',
  'fist',
  'club',
  'sword',
  'axe',
  'distance',
  'shielding',
  'fishing'
];

export const SKILL_DISPLAY_NAMES = {
  'magic_level': 'Magic Level',
  'fist': 'Fist',
  'club': 'Club',
  'sword': 'Sword',
  'axe': 'Axe',
  'distance': 'Distance',
  'shielding': 'Shielding',
  'fishing': 'Fishing'
};

// Town mappings
export const TOWN_MAPPING = {
  1: "Thais",
  2: "Venore",
  3: "Mordor",
  4: "Kazordoon",
  5: "Amazon City",
  6: "Pharao City",
  7: "Orlan City",
  8: "Aldoria City",
  9: "Green City",
  10: "Carlin",
  11: "Antigora",
  12: "Sherwood",
  13: "Svarground",
  14: "Carlormen",
  15: "Carlormen",
  32: "Rookgaard",
  // Add more towns as needed
};

// Month names (Portuguese)
export const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// News category icons
export const NEWS_CATEGORY_ICONS = {
  technical: '/ui/news_technical.gif',
  community: '/ui/news_community.gif',
  dev: '/ui/news_dev.gif',
  support: '/ui/news_support.gif',
  cipsoft: '/ui/news_cipsoft.gif'
};

// Available letter images for drop caps
export const AVAILABLE_LETTERS = ['A', 'B', 'D', 'F', 'H', 'I', 'M', 'N', 'O', 'S', 'T', 'U', 'W', 'Y', 'Z'];
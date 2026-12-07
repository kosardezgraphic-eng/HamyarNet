
export interface TaskItem {
  id: string;
  contactId?: string; // Optional linking to a contact
  name: string; // Customer name or item description
  priority: number;
  cost?: string;
  completed: boolean;
  isPaid: boolean;
}

export interface Task {
  id: string;
  type: 'simple' | 'project'; 
  title: string;
  description: string;
  dueDate: string; // ISO String for Date + Time
  category?: string;
  
  // Simple Task specific
  completed?: boolean; 
  contactId?: string;
  priority?: number; 
  cost?: string; 
  isPaid?: boolean;
  
  // Common
  remindAt?: string; 
  hasAlarm?: boolean;

  // Project specific
  items?: TaskItem[]; 
}

export interface UserEvent {
  id: string;
  title: string;
  startDate: string; // ISO Date String
  endDate: string;   // ISO Date String
  color: string;     // Tailwind bg class part e.g. 'blue-500'
  description?: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  nationalCode?: string;
  description?: string;
  notes?: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url?: string;
  icon?: string;
  isCustom: boolean;
  type: 'link' | 'folder';
  parentId: string | null;
}

export type ClockStyle = 'classic' | 'minimal' | 'neon' | 'digital';

export interface AppearanceState {
  themeMode: 'light' | 'dark' | 'system';
  primaryColor: string; // 'blue' | 'purple' | 'emerald' | 'green' | 'orange' | 'red' | 'rose' | 'indigo' | 'cyan' | 'teal' | 'slate' | 'gray'
  bgType: 'solid' | 'gradient' | 'abstract' | 'glass' | 'pattern' | 'blurred' | 'image' | 'custom';
  bgSolidColor: string;
  bgGradient: string;
  bgImageUrl: string;
  bgOpacity: number;
  bgBlur: number;
  bgBrightness: number;
  bgOverlayColor: string;
  bgOverlayOpacity: number;
  
  // Sidebar
  sidebarBg: string;
  sidebarOpacity: number;
  sidebarBlur: number;
  sidebarWidth: number;
  sidebarCollapsedWidth: number;
  sidebarRounded: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  sidebarFloating: boolean;
  sidebarGlass: boolean;
  sidebarBorder: boolean;
  
  // Navbar
  navbarBg: string;
  navbarOpacity: number;
  navbarBlur: number;
  navbarBorder: boolean;
  navbarShadow: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  navbarFloating: boolean;

  // Cards
  cardRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  cardShadow: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  cardGlass: boolean;
  cardBorder: 'none' | 'thin' | 'medium' | 'thick';
  cardElevation: 'none' | 'low' | 'medium' | 'high';
  cardHoverAnim: 'none' | 'scale' | 'lift' | 'glow';

  // Radius & Density
  borderRadius: 'sharp' | 'small' | 'medium' | 'large' | 'xlarge';
  density: 'compact' | 'comfortable' | 'spacious';

  // Fonts
  fontFamily: 'Vazirmatn' | 'Inter' | 'Space Grotesk' | 'JetBrains Mono';
  fontSize: 'small' | 'medium' | 'large' | 'xlarge';
  fontWeight: 'normal' | 'medium' | 'bold';

  // Animations
  animationsEnabled: boolean;
  animationSpeed: 'slow' | 'normal' | 'fast';
  reduceMotion: boolean;

  // Visual Effects
  glassmorphism: boolean;
  shadowStyle: 'soft' | 'strong' | 'none';
  neonAccent: boolean;
  frostedCards: boolean;

  // Accessibility
  highContrast: boolean;
  colorBlindMode: 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia';
  visibleFocusRing: boolean;
}

export interface WidgetVisibility {
  clock: boolean;
  weather: boolean;
  news: boolean;
  calendar: boolean;
  tools: boolean;
}

export interface UserProfile {
  fullName: string;
  email?: string;
  mobile?: string;
  bio?: string;
  // فیلدهای قدیمی کافی‌نت (برای سازگاری با داده‌های قبلی نگه داشته می‌شوند)
  nationalCode?: string;
  specialty?: string;
  jobTitle?: string;
  storeName?: string;
  storePhone?: string;
  storeAddress?: string;
  licenseNumber?: string;
}

export interface AppSettings {
  backgroundUrl: string;
  userName: string;
  storeName?: string;
  storePhone?: string;
  storeAddress?: string;
  clockStyle?: ClockStyle;
  apiEndpoint?: string; // For cPanel integration
  theme?: 'light' | 'dark'; // Add light and dark theme mode
  bgOpacity?: number; // Background opacity: 0 to 100
  bgBlur?: number; // Background blur: 0 to 20px
  appearance?: AppearanceState;
  widgets?: WidgetVisibility; // نمایش/پنهان کردن ویجت‌های صفحه اصلی
  cafeToolsEnabled?: boolean; // نمایش منوی ابزارهای تکمیلی قدیمی
}

export interface User {
  id: string;
  fullName: string;
  mobile: string;
  storeName: string;
  password?: string; 
  isGoogleAuth?: boolean;
  role?: 'admin' | 'staff' | 'visitor'; // Added role
}

export interface NewsItem {
  id: string;
  title: string;
  category: 'اخبار' | 'یارانه' | 'خودرو' | 'استخدام';
  date: string;
  endDate?: string; // For range support
  isUrgent?: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  color: string;
  contactId?: string; // Tagged customer
}

export interface ForumComment {
  id: string;
  author: string;
  content: string;
  likes: number;
  isLiked?: boolean; 
  date: string;
}

export interface ForumPost {
  id: string;
  author: string;
  title: string;
  content: string;
  likes: number;
  isLiked?: boolean; 
  comments: ForumComment[];
  date: string;
  tags: string[];
  views: number;
}

export interface InvoiceInitialData {
  customerName?: string;
  customerPhone?: string;
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
  }[];
}

export interface ServiceCatalogItem {
  id: string;
  code: string;
  name: string;
  price: number;
  description: string;
  link1Title?: string;
  link1Url?: string;
  link2Title?: string;
  link2Url?: string;
}


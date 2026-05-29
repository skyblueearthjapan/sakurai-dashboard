const Icon = ({ d, size = 18, stroke = 1.6, fill = 'none', children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor"
       strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" {...rest}>
    {d ? <path d={d} /> : children}
  </svg>
);

export const IconClock    = (p) => <Icon {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></Icon>;
export const IconCalendar = (p) => <Icon {...p}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></Icon>;
export const IconPin      = (p) => <Icon {...p}><path d="M12 22s7-7.3 7-12a7 7 0 1 0-14 0c0 4.7 7 12 7 12z"/><circle cx="12" cy="10" r="2.4"/></Icon>;
export const IconCar      = (p) => <Icon {...p}><path d="M5 17h14M6 17V12l1.5-4.5A2 2 0 0 1 9.4 6h5.2a2 2 0 0 1 1.9 1.5L18 12v5"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/></Icon>;
export const IconHome     = (p) => <Icon {...p}><path d="M4 11l8-7 8 7v9a2 2 0 0 1-2 2h-3v-6h-6v6H6a2 2 0 0 1-2-2z"/></Icon>;
export const IconUser     = (p) => <Icon {...p}><circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c1.4-3.6 4.4-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/></Icon>;
export const IconBriefcase= (p) => <Icon {...p}><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></Icon>;
export const IconSun      = (p) => <Icon {...p}><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></Icon>;
export const IconCloud    = (p) => <Icon {...p}><path d="M7 18h10a4 4 0 1 0-1-7.9A6 6 0 0 0 4 12.5 4 4 0 0 0 7 18z"/></Icon>;
export const IconRain     = (p) => <Icon {...p}><path d="M7 15h10a4 4 0 1 0-1-7.9A6 6 0 0 0 4 9.5 4 4 0 0 0 7 15zM9 18l-1 2M13 18l-1 2M17 18l-1 2"/></Icon>;
export const IconRefresh  = (p) => <Icon {...p}><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></Icon>;
export const IconChat     = (p) => <Icon {...p}><path d="M21 12a8 8 0 0 1-12.4 6.7L4 20l1.3-4.6A8 8 0 1 1 21 12z"/></Icon>;
export const IconSettings = (p) => <Icon {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></Icon>;
export const IconPlus     = (p) => <Icon {...p}><path d="M12 5v14M5 12h14"/></Icon>;
export const IconTrash    = (p) => <Icon {...p}><path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/></Icon>;
export const IconPencil   = (p) => <Icon {...p}><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L4 16v4z"/></Icon>;
export const IconCheck    = (p) => <Icon {...p}><path d="M5 12l5 5L20 7"/></Icon>;
export const IconArrowL   = (p) => <Icon {...p}><path d="M15 6l-6 6 6 6"/></Icon>;
export const IconBell     = (p) => <Icon {...p}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2H4.5L6 16zM10 21a2 2 0 0 0 4 0"/></Icon>;
export const IconPaperclip= (p) => <Icon {...p}><path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-2.8-2.8L15 7.5"/></Icon>;
export const IconX        = (p) => <Icon {...p}><path d="M6 6l12 12M18 6 6 18"/></Icon>;
export const IconUpload   = (p) => <Icon {...p}><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></Icon>;
export const IconFile     = (p) => <Icon {...p}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></Icon>;
export const IconDownload = (p) => <Icon {...p}><path d="M12 4v12M6 10l6 6 6-6M4 20h16"/></Icon>;
export const IconLaptop   = (p) => <Icon {...p}><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9H4z"/><path d="M2 18h20l-1.2 2.4a1 1 0 0 1-.9.6H4.1a1 1 0 0 1-.9-.6z"/></Icon>;
export const IconCoffee   = (p) => <Icon {...p}><path d="M3 9h13v5a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/><path d="M16 11h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M6 3v2M10 3v2M14 3v2M3 21h13"/></Icon>;
export const IconMoon     = (p) => <Icon {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/></Icon>;
export const IconBed      = (p) => <Icon {...p}><path d="M3 19V8M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/></Icon>;
export const IconSunrise  = (p) => <Icon {...p}><path d="M3 19h18M5.6 14.4 7 13M17 13l1.4 1.4M12 4v6"/><path d="M8 8l4-4 4 4"/></Icon>;

export const IconLogo = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
    <rect x="1" y="1" width="38" height="38" rx="9" fill="#1a3a52"/>
    <path d="M20 9c2 3 5 4.5 8 5-3 .5-6 2-8 5-2-3-5-4.5-8-5 3-.5 6-2 8-5z" fill="#c25b3f"/>
    <path d="M14 24h12M14 28h8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
  </svg>
);

export const ICONS = {
  IconClock, IconCalendar, IconPin, IconCar, IconHome, IconUser, IconBriefcase,
  IconSun, IconCloud, IconRain, IconRefresh, IconChat, IconSettings, IconPlus,
  IconTrash, IconPencil, IconCheck, IconArrowL, IconBell, IconLogo,
  IconPaperclip, IconX, IconUpload, IconFile, IconDownload,
  IconLaptop, IconCoffee, IconMoon, IconBed, IconSunrise,
};

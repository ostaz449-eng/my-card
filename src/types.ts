export interface SocialLinks {
  instagram?: string;
  twitter?: string;
  facebook?: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

export interface SettingsData {
  password?: string;
  cardsStyle: 'stack' | 'grid' | 'list' | 'carousel';
}

export interface ProfileCardData {
  id: string;
  cardType?: 'platform' | 'email' | 'phone' | 'pdf';
  name: string;
  username: string;
  bio: string;
  followers: string;
  following: string;
  posts?: string; // Added posts as requested
  emailAddress?: string;
  phoneNumber?: string;
  whatsappNumber?: string;
  pdfUrl?: string; // PDF Base64 or URL
  pdfName?: string; // Label of the PDF (e.g. CV, Catalogue, Profile)
  coverPhoto: string;
  profilePhoto: string;
  socialLinks: SocialLinks;
  followLink: string;
  visitLink?: string;
  isVerified: boolean;
  topIcon?: string;
  bgType?: 'none' | 'color' | 'image';
  bgColor?: string;
  bgImage?: string;
  bgOpacity?: number; // range from 10 to 100
  order?: number;
}

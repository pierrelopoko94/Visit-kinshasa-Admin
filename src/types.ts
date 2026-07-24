export type DestinationCategory =
  | 'beach'
  | 'mountain'
  | 'desert'
  | 'jungle'
  | 'city'
  | 'hotel'
  | 'restaurant'
  | 'activity'
  | 'museum'
  | 'market'
  | 'monument'
  | 'event';

export interface Destination {
  id: string;
  name: string;
  location: string | {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  };
  country: string;
  category: DestinationCategory;
  pricePerNight: number;
  rating: number;
  reviewCount: number;
  images: string[];
  description: string;
  shortDesc?: string;
  amenities: string[];
  highlights: string[];
  coords?: { x: number; y: number };
  gpsCoords?: { lat: number; lng: number };
  openingHours?: string;
  contact?: {
    phone?: string;
    whatsapp?: string;
    email?: string;
    website?: string;
  };
  bestTimeToVisit?: string;
  faq?: { q: string; a: string }[];
  status?: 'published' | 'draft';
  bgGradient?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AdminTheme = 'dark' | 'light';

export type ArticleStatus = 'draft' | 'published';

export interface Article {
  id: string;
  title: string;
  hook: string;
  content: string;
  budget: string;
  bestSeason: string;
  image: string;
  status: ArticleStatus;
  assocFilter: {
    query: string;
    category: string;
  };
  destinationId?: string;
}

export type ReviewStatus = 'Validated' | 'Pending' | 'Flagged';

export interface Review {
  id: string;
  user: string;
  destination: string;
  comment: string;
  status: ReviewStatus;
  date: string;
}

export interface Booking {
  id: string;
  destinationId: string;
  destinationName: string;
  destinationImage: string;
  destinationLocation: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  bookedAt: string;
  type?: string;
  roomType?: string;
  reservationTime?: string;
  covers?: number;
  reminderDaysBefore?: number;
}

export interface AdminUser {
  uid: string;
  email: string;
  name?: string;
  displayName?: string;
  photoURL?: string;
  role?: "admin" | "editor" | "pending";
  status?: "waiting" | "approved" | "rejected";
  phone?: string;
  function?: string;
  createdAt?: any;
}

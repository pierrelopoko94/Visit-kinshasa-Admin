import { Destination } from "../types";

export interface RawExperience {
  id: string;
  title: string;
  category: string;
  location: string;
  status: string;
  price: number;
  rating: number;
  image: string;
  fallbackImage?: string;
  description?: string;
}

export const VISIT_KINSHASA_RAW_DATA: RawExperience[] = [
  {
    id: "restaurant-gombe",
    title: "Restaurant Le Gourmet Gombe",
    category: "Restaurant",
    location: "Gombe, Kinshasa",
    status: "Publié",
    price: 80,
    rating: 4.9,
    image: "/images/restaurant.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1000",
    description: "Une expérience gastronomique d'exception au cœur de Gombe, mêlant saveurs locales congolaises et haute cuisine internationale."
  },
  {
    id: "descente-fleuve-yacht",
    title: "Descente Privée du Fleuve Congo en Yacht",
    category: "Activité / Loisir",
    location: "Maluku, Kinshasa",
    status: "Publié",
    price: 150,
    rating: 4.9,
    image: "/images/yacht.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?q=80&w=1000",
    description: "Naviguez sur les eaux majestueuses du fleuve Congo à bord d'un yacht privé haut de gamme avec vue imprenable sur le coucher de soleil."
  },
  {
    id: "echangeur-limete",
    title: "Monument de l'Échangeur de Limete",
    category: "Monument Historique",
    location: "Limete, Kinshasa",
    status: "Publié",
    price: 10,
    rating: 4.5,
    image: "/images/echangeur.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?q=80&w=1000",
    description: "Le symbole architectural légendaire de Kinshasa offrant un panorama unique sur la capitale et une immersion culturelle."
  },
  {
    id: "fleuve-congo-hotel",
    title: "Fleuve Congo Hotel By Blazon",
    category: "Hôtel / Logement",
    location: "Gombe, Kinshasa",
    status: "Publié",
    price: 380,
    rating: 4.9,
    image: "/images/hotel-blazon.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1000",
    description: "Hôtel 5 étoiles emblématique sur la rive du fleuve Congo, proposant un service VIP, des suites raffinées et un spa d'exception."
  },
  {
    id: "lola-bonobo-lodge",
    title: "Lola ya Bonobo Eco-Lodge",
    category: "Jungle / Forêt",
    location: "N'sele, Kinshasa",
    status: "Publié",
    price: 220,
    rating: 4.93,
    image: "/images/bonobo.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=1000",
    description: "L'unique sanctuaire au monde dédié aux bonobos en milieu naturel. Immersion écologique et hébergement sous forme de lodge raffiné."
  },
  {
    id: "musee-national-rdc",
    title: "Musée National de la RD Congo (MNRDC)",
    category: "Musée",
    location: "Lingwala, Kinshasa",
    status: "Publié",
    price: 15,
    rating: 4.75,
    image: "/images/musee.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1566127444979-b3d2b654e3d7?q=80&w=1000",
    description: "Chef-d'œuvre architectural moderne abritant les plus riches collections d'art, d'histoire et de traditions de la RDC."
  },
  {
    id: "palais-du-fleuve",
    title: "Le Palais du Fleuve",
    category: "Restaurant",
    location: "Gombe, Kinshasa",
    status: "Publié",
    price: 65,
    rating: 4.8,
    image: "/images/palais-fleuve.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?q=80&w=1000",
    description: "Restaurant panoramique en bordure du fleuve Congo offrant une ambiance romantique, des poissons frais du fleuve et une carte des vins raffinée."
  },
  {
    id: "parade-sape-kinsuka",
    title: "Parade de la SAPE Kinsuka",
    category: "Activité / Loisir",
    location: "Kinsuka, Kinshasa",
    status: "Publié",
    price: 50,
    rating: 4.9,
    image: "/images/sape.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1000",
    description: "Découvrez l'élégance de la Société des Ambianceurs et des Personnes Élégantes (SAPE). Un spectacle vivant de mode et d'art de vivre kinois."
  },
  {
    id: "pullman-kinshasa",
    title: "Pullman Kinshasa Grand Hôtel",
    category: "Hôtel / Logement",
    location: "Gombe, Kinshasa",
    status: "Publié",
    price: 290,
    rating: 4.89,
    image: "/images/pullman.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?q=80&w=1000",
    description: "Résidence hôtelière haut de gamme et centre d'affaires réputé au cœur de Kinshasa, avec piscines extérieures, restaurants et lounge bar."
  },
  {
    id: "visite-beaux-arts",
    title: "Visite de l'Académie des Beaux-Arts",
    category: "Activité / Loisir",
    location: "Gombe, Kinshasa",
    status: "Publié",
    price: 0,
    rating: 4.7,
    image: "/images/beaux-arts.jpg",
    fallbackImage: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=1000",
    description: "Déambulez dans les jardins de l'Académie des Beaux-Arts, berceau des artistes contemporains congolais et lieu d'exposition en plein air."
  }
];

// Helper to convert RawExperience into full Destination object
export function mapRawToDestination(raw: RawExperience): Destination {
  let catKey: any = "activity";
  if (raw.category.includes("Hôtel") || raw.category.includes("hotel")) catKey = "hotel";
  else if (raw.category.includes("Restaurant")) catKey = "restaurant";
  else if (raw.category.includes("Musée") || raw.category.includes("museum")) catKey = "museum";
  else if (raw.category.includes("Jungle")) catKey = "jungle";
  else if (raw.category.includes("Monument")) catKey = "monument";

  return {
    id: raw.id,
    name: raw.title,
    location: raw.location,
    country: "République Démocratique du Congo",
    category: catKey,
    pricePerNight: raw.price,
    rating: raw.rating,
    reviewCount: Math.floor(raw.rating * 24),
    images: [raw.fallbackImage || raw.image, raw.image],
    description: raw.description || `Expérience haut de gamme à ${raw.location}.`,
    shortDesc: `${raw.category} • ${raw.location}`,
    amenities: ["Vue Panoramique", "Accès VIP", "Réservation En Ligne"],
    highlights: ["Emplacement Premium", "Recommandé par Visit Kinshasa"],
    status: raw.status === "Brouillon" ? "draft" : "published",
    bgGradient: "from-cyan-500 via-teal-600 to-blue-900",
    createdAt: new Date().toISOString()
  };
}

export const INITIAL_KINSHASA_DESTINATIONS: Destination[] = VISIT_KINSHASA_RAW_DATA.map(mapRawToDestination);

// Category badge styling helper
export interface CategoryStyleInfo {
  label: string;
  badgeDark: string;
  badgeLight: string;
}

export function getCategoryStyle(categoryRawOrKey: string): CategoryStyleInfo {
  const c = categoryRawOrKey.toLowerCase();
  
  if (c.includes("hôtel") || c.includes("hotel") || c === "hotel") {
    return {
      label: "Hôtel / Logement",
      badgeDark: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
      badgeLight: "bg-blue-50 text-blue-700 border border-blue-200 shadow-xs"
    };
  }
  if (c.includes("restaurant") || c === "restaurant") {
    return {
      label: "Restaurant",
      badgeDark: "bg-rose-500/15 text-rose-400 border border-rose-500/30",
      badgeLight: "bg-rose-50 text-rose-700 border border-rose-200 shadow-xs"
    };
  }
  if (c.includes("musée") || c.includes("museum") || c === "museum") {
    return {
      label: "Musée",
      badgeDark: "bg-purple-500/15 text-purple-400 border border-purple-500/30",
      badgeLight: "bg-purple-50 text-purple-700 border border-purple-200 shadow-xs"
    };
  }
  if (c.includes("jungle") || c.includes("forêt") || c === "jungle") {
    return {
      label: "Jungle / Forêt",
      badgeDark: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
      badgeLight: "bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs"
    };
  }
  if (c.includes("monument") || c === "monument") {
    return {
      label: "Monument Historique",
      badgeDark: "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30",
      badgeLight: "bg-cyan-50 text-cyan-700 border border-cyan-200 shadow-xs"
    };
  }
  
  // Default Activité / Loisir
  return {
    label: "Activité / Loisir",
    badgeDark: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    badgeLight: "bg-amber-50 text-amber-700 border border-amber-200 shadow-xs"
  };
}

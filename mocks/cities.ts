interface CityHighlight {
  id: string
  name: string
  description: string
  image: string
}

export const cities: CityHighlight[] = [
  {
    id: "cdmx",
    name: "Ciudad de México",
    description: "Colonias consolidadas, vida de barrio y la mayor variedad de propiedades del país.",
    image: "https://images.unsplash.com/photo-1682184507208-0893c2ccdd7c?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "guadalajara",
    name: "Guadalajara",
    description: "Calles arboladas, buen clima todo el año y comunidades tranquilas cerca de todo.",
    image: "https://images.unsplash.com/photo-1709426553862-03a9e57cbe6a?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "cancun",
    name: "Cancún",
    description: "Frente de playa, inversión turística y la costa más buscada del Caribe mexicano.",
    image: "https://images.unsplash.com/photo-1630252421399-ddde79af47b3?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "puebla",
    name: "Puebla",
    description: "Centro histórico colonial, excelente conectividad y una de las zonas con mejor plusvalía del país.",
    image: "https://images.unsplash.com/photo-1576868946232-c4696d176be9?auto=format&fit=crop&w=900&q=80",
  },
]

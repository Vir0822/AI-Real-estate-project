import type { Agent, Testimonial } from "@/types/property"

export const agents: Agent[] = [
  {
    id: "1",
    name: "Daniela Castillo",
    role: "Fundadora y directora",
    email: "daniela@airealestate.com",
    phone: "+52 55 4040 1001",
    photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "2",
    name: "Rodrigo Mendoza",
    role: "Asesor senior de ventas",
    email: "rodrigo@airealestate.com",
    phone: "+52 55 4040 1002",
    photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "3",
    name: "Valentina Ibarra",
    role: "Asesora de inversión patrimonial",
    email: "valentina@airealestate.com",
    phone: "+52 55 4040 1003",
    photo: "https://images.unsplash.com/photo-1573497019236-17f8177b81e8?auto=format&fit=crop&crop=faces&w=800&h=1000&q=80",
  },
]

export const testimonial: Testimonial = {
  name: "Carolina Díaz",
  role: "Compradora",
  quote:
    "Pude ver la rentabilidad real de cada propiedad antes de decidir — nada de folletos bonitos, solo números claros. Eso me dio la confianza para comprar.",
}

/** Company figures shown on both the home page and "Sobre nosotros". */
export const companyStats = {
  experience: { value: "15+", label: "Años de experiencia" },
  analyzed: { value: "480+", label: "Propiedades analizadas" },
  cities: { value: "12", label: "Ciudades cubiertas" },
}

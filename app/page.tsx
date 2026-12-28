import { Hero } from "@/components/sections/hero"
import { FeaturedProperties } from "@/components/sections/featured-properties"
import { Neighborhoods } from "@/components/sections/neighborhoods"
import { WhyChooseUs } from "@/components/sections/why-choose-us"
import { ContactCta } from "@/components/sections/contact-cta"

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedProperties />
      <Neighborhoods />
      <WhyChooseUs />
      <ContactCta />
    </>
  )
}

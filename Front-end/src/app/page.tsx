import Categories from '@/components/home/Categories';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import SpecialOffers from '@/components/home/SpecialOffers';
import PopularProducts from '@/components/home/PopularProducts';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import Newsletter from '@/components/home/Newsletter';
import Hero from '@/components/home/Hero';

export default function HomePage() {
  return (
    <main>
      <Hero />
      <Categories />
      <SpecialOffers />
      <FeaturedProducts />
      <WhyChooseUs />
      {/* <PopularProducts /> */}
      {/* <Newsletter /> */}
    </main>
  );
}

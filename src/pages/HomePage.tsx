import HeroSlider from '../components/home/HeroSlider';
import ServiceGrid from '../components/home/ServiceGrid';
import WhyChooseUs from '../components/home/WhyChooseUs';
import CTABanner from '../components/home/CTABanner';

export default function HomePage() {
  return (
    <>
      <HeroSlider />
      <ServiceGrid />
      <WhyChooseUs />
      <CTABanner />
    </>
  );
}

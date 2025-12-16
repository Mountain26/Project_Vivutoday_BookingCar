import Header from "../components/Header";
import Footer from "../components/Footer";
import HeroSearch from "../components/sections/HeroSearch";
import PopularBuses from "../components/sections/PopularBuses";
import FeaturedRoutes from "../components/sections/FeaturedRoutes";
import MediaMentions from "../components/sections/MediaMentions";
import PlatformFeatures from "../components/sections/PlatformFeatures";
import PromotionsBanner from "../components/sections/PromotionsBanner";
import PopularStations from "../components/sections/PopularStations";
import TopReviews from "../components/sections/TopReviews";

function Homepage() {
  return (
    <>
      <Header />
      <main>
        <HeroSearch />
        <FeaturedRoutes />
        <PromotionsBanner />
        <PopularBuses />
        <TopReviews />
        <PopularStations />
        <PlatformFeatures />
        <MediaMentions />
      </main>
      <Footer />
    </>
  );
}

export default Homepage;

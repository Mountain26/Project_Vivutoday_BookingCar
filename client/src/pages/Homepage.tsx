import Header from "../components/Header";
import Footer from "../components/Footer";
import HeroSearch from "../components/HeroSearch";
import PopularBuses from "../components/PopularBuses";
import FeaturedRoutes from "../components/FeaturedRoutes";
import MediaMentions from "../components/MediaMentions";
import PlatformFeatures from "../components/PlatformFeatures";
import PromotionsBanner from "../components/PromotionsBanner";
import PopularStations from "../components/PopularStations";
import TopReviews from "../components/TopReviews";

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

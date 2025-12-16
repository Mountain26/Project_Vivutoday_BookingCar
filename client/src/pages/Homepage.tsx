import Header from "../components/Header";
import Footer from "../components/Footer";
import HeroSearch from "../components/sections/HeroSearch";
import PopularBuses from "../components/sections/PopularBuses";
import FeaturedRoutes from "../components/sections/FeaturedRoutes";
import MediaMentions from "../components/sections/MediaMentions";
import PlatformFeatures from "../components/sections/PlatformFeatures";

function Homepage() {
  return (
    <>
      <Header />
      <main>
        <HeroSearch />
        <PopularBuses />
        <FeaturedRoutes />
        <MediaMentions />
        <PlatformFeatures />
      </main>
      <Footer />
    </>
  );
}

export default Homepage;

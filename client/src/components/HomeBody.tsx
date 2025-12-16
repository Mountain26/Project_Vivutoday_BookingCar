import HeroSearch from './sections/HeroSearch';
import FeaturedRoutes from './sections/FeaturedRoutes';
import PromotionsBanner from './sections/PromotionsBanner';
import PopularBuses from './sections/PopularBuses';
import PopularStations from './sections/PopularStations';
import PlatformFeatures from './sections/PlatformFeatures';
import MediaMentions from './sections/MediaMentions';
import TopReviews from './sections/TopReviews';
// LatestNews section removed upon request

function HomeBody() {
  return (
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
  );
}
export default HomeBody;
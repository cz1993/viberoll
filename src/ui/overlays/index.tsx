import { Banner } from './Banner';
import { ChoiceCard } from './ChoiceCard';
import { EventCard } from './EventCard';
import { RevealTray } from './RevealTray';
import { ReviewOverlay } from './ReviewOverlay';
import { RewardCard } from './RewardCard';
import { Spotlight } from './Spotlight';
import { Toasts } from './Toasts';

export { Banner, ChoiceCard, EventCard, RevealTray, ReviewOverlay, RewardCard, Spotlight, Toasts };

/** All transient overlays, bottom to top. */
export function Overlays() {
  return (
    <>
      <EventCard />
      <ChoiceCard />
      <Banner />
      <RewardCard />
      <Toasts />
      <ReviewOverlay />
      <RevealTray />
      <Spotlight />
    </>
  );
}

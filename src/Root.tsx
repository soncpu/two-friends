import React from "react";
import { Composition } from "remotion";
import { TwoFriends, TWO_FRIENDS_FRAMES } from "./videos/twofriends/TwoFriends";
import { EpisodeFriends, EPISODE_FRIENDS_FRAMES } from "./videos/twofriends/EpisodeFriends";
import { GhostDemo, GHOST_DEMO_FRAMES } from "./videos/twofriends/GhostDemo";

const Root: React.FC = () => (
  <>
    <Composition id="TwoFriends" component={TwoFriends} durationInFrames={TWO_FRIENDS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EpisodeFriends" component={EpisodeFriends} durationInFrames={EPISODE_FRIENDS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GhostDemo" component={GhostDemo} durationInFrames={GHOST_DEMO_FRAMES} fps={30} width={1920} height={1080} />
  </>
);
export default Root;

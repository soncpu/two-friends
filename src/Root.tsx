import React from "react";
import { Composition } from "remotion";
import { TwoFriends, TWO_FRIENDS_FRAMES } from "./videos/twofriends/TwoFriends";
import { EpisodeFriends, EPISODE_FRIENDS_FRAMES } from "./videos/twofriends/EpisodeFriends";

const Root: React.FC = () => (
  <>
    <Composition id="TwoFriends" component={TwoFriends} durationInFrames={TWO_FRIENDS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EpisodeFriends" component={EpisodeFriends} durationInFrames={EPISODE_FRIENDS_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
export default Root;

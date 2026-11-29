import React from "react";
import { Composition } from "remotion";
import { TwoFriends, TWO_FRIENDS_FRAMES } from "./videos/twofriends/TwoFriends";

const Root: React.FC = () => (
  <Composition id="TwoFriends" component={TwoFriends} durationInFrames={TWO_FRIENDS_FRAMES} fps={30} width={1080} height={1920} />
);
export default Root;

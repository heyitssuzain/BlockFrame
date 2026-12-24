import React from 'react';
import { Composition } from 'remotion';
import { MainShort, type MainShortProps } from './MainShort.js';

export const RemotionRoot: React.FC = () => {
  const defaultProps: MainShortProps = {
    scenes: [],
    characters: {},
    subtitles: [],
  };
  return (
    <Composition
      id="MainShort"
      component={MainShort}
      durationInFrames={900}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
    />
  );
};

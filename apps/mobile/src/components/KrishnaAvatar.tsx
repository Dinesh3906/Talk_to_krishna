import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

interface KrishnaAvatarProps {
  size?: number;
  style?: StyleProp<ImageStyle>;
}

const krishnaSacredHeroImg = require('../../assets/images/krishna-hero-sacred.png');

export const KrishnaAvatar: React.FC<KrishnaAvatarProps> = ({ size = 28, style }) => {
  return (
    <Image
      source={krishnaSacredHeroImg}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ]}
      resizeMode="cover"
    />
  );
};

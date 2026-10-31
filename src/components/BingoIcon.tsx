import React from 'react';
import { Image } from 'react-native';

const BINGO_IMAGE = require('../../assets/images/ui/mode_10.png');

export const BingoIcon: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <Image source={BINGO_IMAGE} style={{ width: size, height: size }} resizeMode="contain" accessible={false} />
);

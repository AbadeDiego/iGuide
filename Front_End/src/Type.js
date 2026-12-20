import React from 'react';
import { StyleSheet, Text } from 'react-native';

export const fonts = {
  OpenSansBold: require('../assets/fonts/OpenSans-Bold.ttf'),
  OpenSansSemi: require('../assets/fonts/OpenSans-Semibold.ttf'),
  Poppins: require('../assets/fonts/Poppins-Regular.ttf'),
  PoppinsMedium: require('../assets/fonts/Poppins-Medium.ttf'),
  PoppinsSemi: require('../assets/fonts/Poppins-SemiBold.ttf')
};
export function Type({ title, style, ...props }) {
  const weight = Number(StyleSheet.flatten(style)?.fontWeight) || 400;
  const heading = title || props.accessibilityRole === 'header';
  const family = heading ? (weight >= 700 ? 'OpenSansBold' : 'OpenSansSemi') :
    (weight >= 600 ? 'PoppinsSemi' : weight >= 500 ? 'PoppinsMedium' : 'Poppins');
  return <Text {...props} style={[{color:'#16182E'},style,{fontFamily:family,fontWeight:'normal'}]} />;
}

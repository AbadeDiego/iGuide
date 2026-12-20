import React, {useEffect, useState} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {useEvent, useEventListener} from 'expo';
import {VideoView, useVideoPlayer} from 'expo-video';
import {s} from './MobileUI';
import {Type} from './Type';
import {color} from './theme';

// A narração controla o relógio. O vídeo pode atrasar ou falhar sem atuar no áudio.
export function TimelineMedia({source, story, playing, time}) {
  const video = useVideoPlayer(source, player => {
    player.muted = true;
    player.volume = 0;
    player.audioMixingMode = 'mixWithOthers';
    player.loop = false;
  });
  const {status} = useEvent(video, 'statusChange', {status:video.status});
  const [hasFrame, setHasFrame] = useState(false);
  const [ended, setEnded] = useState(false);
  useEventListener(video, 'playToEnd', () => setEnded(true));

  const pastEnd = video.duration > 0 && time >= video.duration;
  useEffect(() => {
    if (!playing || pastEnd || ended) {
      if (video.playing) video.pause();
      return;
    }
    if (status !== 'readyToPlay') return;
    if (Math.abs(video.currentTime - time) > 1) video.currentTime = time;
    if (!video.playing) video.play();
  }, [video, status, time, playing, pastEnd, ended]);

  const visible = hasFrame && status === 'readyToPlay' && !pastEnd && !ended;
  const description = story.videoDescription || ('Imagens de ' + story.name + ' ao longo do tempo.');
  return <>
    <View style={styles.frame} accessible accessibilityRole="image"
      accessibilityLabel={visible ? description : story.photoDescription}>
      <Image source={story.photo} accessible={false} resizeMode="cover" style={s.fillPhoto}/>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, {opacity:visible ? 1 : 0}]}>
        <VideoView player={video} nativeControls={false} playsInline contentFit="contain"
          surfaceType="textureView" allowsFullscreen={false} allowsPictureInPicture={false}
          onFirstFrameRender={() => setHasFrame(true)} style={styles.video}/>
      </View>
    </View>
    <Type style={s.micro}>{visible ? description : 'Inventário municipal · Data a confirmar'}</Type>
  </>;
}
const styles=StyleSheet.create({
  frame:{width:'100%',aspectRatio:1.5,borderRadius:17,overflow:'hidden',backgroundColor:color.light},
  video:{width:'100%',height:'100%',backgroundColor:color.navy}
});

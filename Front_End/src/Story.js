import React, {useState} from 'react';
import {Image, Modal, Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAudioPlayer, useAudioPlayerStatus} from 'expo-audio';
import {Button, s, times} from './MobileUI';
import {Type} from './Type';
import {TimelineMedia} from './TimelineMedia';
import {Icon} from './Icon';
import {color} from './theme';

function clock(seconds) {
  const t = Math.max(0, Math.round(seconds || 0));
  return Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
}
export function Story({story,available,onClose,onStart,active}) {
  const [historical,setHistorical]=useState(false);
  const [reading,setReading]=useState(false);
  const [run,setRun]=useState(0);
  const source = story.video ?? story.videoUrl;
  const player=useAudioPlayer(available ? story.audio : null);
  const status=useAudioPlayerStatus(player);
  const progress=status.duration ? Math.min(100,100*status.currentTime/status.duration) : 0;
  async function listen() {
    if (status.playing) { player.pause(); return; }
    if (status.didJustFinish || (status.duration && status.currentTime >= status.duration-.1)) {
      await player.seekTo(0);
      setRun(previous=>previous+1);
    }
    setHistorical(false);
    player.play();
  }
  return <Modal visible presentationStyle="fullScreen" animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={s.root}><View style={s.phone}>
      <View style={d.bar}><Pressable accessibilityRole="button" accessibilityLabel="Voltar aos pontos de Cabrobó"
        onPress={onClose} style={d.back}><Icon name="back" size={19}/><Type style={d.backText}>Voltar</Type></Pressable>
        <Type style={s.micro}>{story.category}</Type></View>
      <ScrollView style={s.scroll} contentContainerStyle={s.content}>
        <View style={s.intro}><Type accessibilityRole="header" style={s.title}>{story.title}</Type>
          {story.title !== story.name && <Type style={s.small}>{story.name}</Type>}</View>
        {!story.audio ? <View style={s.panel}><Type selectable style={d.prose}>{story.summary}</Type>
          <Type style={s.small}>O inventário não informa coordenadas individuais para este registro.</Type></View> : <>
        <View style={d.media}>{story.historicPhoto && <View style={d.tabs}>
          {['Foto do atrativo','Foto histórica'].map((label,i)=><Pressable accessibilityRole="tab" key={label}
            accessibilityState={{selected:historical===!!i}} onPress={()=>setHistorical(!!i)}
            style={[d.tab,historical===!!i && d.tabSelected]}><Type style={d.tabText}>{label}</Type></Pressable>)}</View>}
          {available && source && !historical && !status.didJustFinish && (status.playing || status.currentTime > 0)
            ? <TimelineMedia key={String(source)+'-'+run} source={source} story={story}
                playing={status.playing} time={status.currentTime || 0}/>
            : <>
              <View style={d.image}><Image source={historical?story.historicPhoto:story.photo} style={s.fillPhoto}
                resizeMode={historical?'contain':'cover'} accessible
                accessibilityLabel={historical?(story.historicPhotoDescription || 'Registro histórico do atrativo'):story.photoDescription}/></View>
              <Type style={s.micro}>{historical?story.historicPhotoCredit:'Inventário municipal · Data a confirmar'}</Type></>}
        </View>
        {available ? <>
          <View style={d.player}><View style={s.inline}><Pressable onPress={listen} disabled={!status.isLoaded} accessibilityRole="button"
            accessibilityState={{disabled:!status.isLoaded}} accessibilityLabel={status.playing?'Pausar história':'Ouvir história'} style={d.play}>
            <Icon name={status.playing?'pause':'play'} size={22}/></Pressable>
            <View style={s.expand}><Type title style={d.playerTitle}>Ouça a história</Type>
              <Type style={d.playerSub}>{status.isLoaded?'Narração de demonstração':'Preparando áudio'}</Type></View></View>
            <View accessible accessibilityRole="progressbar" accessibilityLabel="Progresso da história"
              accessibilityValue={{min:0,max:100,now:Math.round(progress)}} style={d.track}>
              <View style={[d.progress,{width:progress+'%'}]}/></View>
            <View style={d.clock}><Type style={d.playerSub}>{clock(status.currentTime)}</Type>
              <Type style={d.playerSub}>{status.duration?clock(status.duration):times[story.id]}</Type></View></View>
          <Pressable onPress={()=>setReading(!reading)} accessibilityRole="button" accessibilityState={{expanded:reading}} style={s.settingsRow}>
            <Icon name="book" size={20}/><View style={s.expand}><Type style={d.backText}>{reading?'Ocultar transcrição':'Ler transcrição'}</Type></View>
            <Icon name="down" size={17}/></Pressable>
          {reading && <Type selectable style={d.prose}>{story.transcript}</Type>}
          <View style={s.panel}><Type accessibilityRole="header" style={s.panelTitle}>Você sabia?</Type><Type style={d.prose}>{story.curiosity}</Type></View>
          <Type style={s.micro}>Roteiro baseado no inventário turístico de Cabrobó, SEPLAC.</Type>
        </>:<View style={s.panel}><View style={s.inline}><Icon name="lock" size={19}/><Type title style={s.panelTitle}>História bloqueada</Type></View>
          <Type style={d.prose}>{story.summary}</Type>
          <Type style={s.small}>Com o guia ativo, aproxime-se a até {story.radius} m para liberar o áudio e a curiosidade.</Type>
          {!active && <Button label="Ativar guia" icon="locate" onPress={()=>{onClose();onStart();}}/>}</View>}</>}
      </ScrollView>
    </View></SafeAreaView>
  </Modal>;
}
const d=StyleSheet.create({
  bar:{minHeight:60,paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:14},
  back:{minHeight:48,flexDirection:'row',alignItems:'center',gap:6},backText:{fontWeight:'600',fontSize:15,color:color.navy},
  media:{gap:9},tabs:{flexDirection:'row',padding:3,gap:3,backgroundColor:color.light,borderRadius:14},
  tab:{flex:1,minHeight:44,justifyContent:'center',alignItems:'center',paddingHorizontal:5,paddingVertical:7,borderRadius:11},
  tabSelected:{backgroundColor:'white'},tabText:{fontSize:13,fontWeight:'500',textAlign:'center'},
  image:{width:'100%',aspectRatio:1.5,borderRadius:17,overflow:'hidden',backgroundColor:color.light},
  player:{backgroundColor:color.navy,borderRadius:18,padding:18,gap:9},
  play:{width:50,height:50,borderRadius:25,alignItems:'center',justifyContent:'center',backgroundColor:'white'},
  playerTitle:{color:'white',fontWeight:'600',fontSize:19},playerSub:{color:color.periwinkle,fontSize:12,lineHeight:18},
  track:{height:4,borderRadius:4,backgroundColor:'#505576',marginTop:8,overflow:'hidden'},progress:{height:'100%',backgroundColor:'white'},
  clock:{flexDirection:'row',justifyContent:'space-between'},prose:{fontSize:16,lineHeight:26,color:color.ink}
});

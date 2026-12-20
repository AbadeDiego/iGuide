import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Type } from './Type';
import { Icon } from './Icon';
import { color } from './theme';
import { distance, formatDistance, maxAccuracy } from './geo';

export const times = {
  "matriz": "1:11",
  "ponte": "1:11",
  "morro": "1:09",
  "padre-cicero": "1:09",
  "ilha-assuncao": "1:03",
  "captacao-eixo-norte": "1:03",
  "arquipelago": "1:03",
  "morro-sao-jose": "1:03",
  "espaco-gaviao": "1:03",
  "maria-helloa": "1:03",
  "ilha-do-sol": "1:03",
  "nova-geracao": "1:03",
  "balneario-dg": "1:03"
};
export function Button({ label, icon, secondary, disabled, onPress }) {
  const ink = secondary ? color.navy : color.white;
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled: !!disabled}}
    onPress={onPress} style={({pressed}) => [s.button, secondary && s.secondary, (pressed || disabled) && s.dim]}>
    {icon && <Icon name={icon} size={19} tint={ink} />}
    <Type style={[s.control,{color:ink}]}>{label}</Type>
  </Pressable>;
}
export function Brand() {
  return <View style={s.top}>
    <View style={s.brandGroup}><View style={s.mark}><Icon name="wave" tint="white" size={18}/></View><Type title style={s.brand}>iGuide</Type></View>
    <View style={s.geo}><Icon name="pin" size={15} tint={color.muted}/><Type style={s.geoText}>Cabrobó, PE</Type></View>
  </View>;
}
export function Navigation({ page, onChange }) {
  return <View style={s.nav}>{[['explore','compass','Explorar'],['map','map','Mapa'],['guide','headphone','Guia']].map(([id,icon,label]) =>
    <Pressable key={id} onPress={()=>onChange(id)} accessibilityRole="tab" accessibilityState={{selected: page===id}}
      style={({pressed})=>[s.navItem,pressed && s.dim]}>
      <View style={[s.navIcon,page===id && s.navIconOn]}><Icon name={icon} size={21} tint={page===id?color.navy:color.muted}/></View>
      <Type style={[s.navLabel,page===id && s.navOn]}>{label}</Type>
    </Pressable>)}</View>;
}
export function PlaceRow({story,unlocked,position,onOpen}) {
  if (!story.audio) {
    return <Pressable accessibilityRole="button" accessibilityLabel={story.name + ', ficha de referência'}
      onPress={()=>onOpen(story.id)} style={({pressed})=>[s.settingsRow,pressed && s.dim]}>
      <View style={s.expand}><Type title style={s.rowTitle}>{story.name}</Type>
        <Type style={s.small}>{story.category}</Type></View><Icon name="chevron" size={16}/></Pressable>;
  }
  const dist=position?.accuracy != null && position.accuracy <= maxAccuracy ? formatDistance(distance(position,story)) : '';
  return <Pressable accessibilityRole="button" accessibilityLabel={[story.title,story.name,dist,unlocked?'História disponível':'História bloqueada'].filter(Boolean).join(', ')}
    onPress={()=>onOpen(story.id)} style={({pressed})=>[s.row,pressed && s.dim]}>
    <Image source={story.photo} style={s.thumb} accessible={false}/>
    <View style={s.expand}><Type title style={s.rowTitle}>{story.title}</Type>
      <Type style={s.small}>{story.name}</Type>
      <View style={s.meta}><Icon name={unlocked?'headphone':'lock'} size={13} tint={color.muted}/>
        <Type style={s.micro}>{times[story.id]}{dist?'  ·  '+dist:''}</Type></View></View>
    <Icon name="chevron" size={16} tint={color.muted}/>
  </Pressable>;
}
export function Feature({story,unlocked,onOpen}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={story.title+', '+story.name+(unlocked?', história disponível':', história bloqueada')}
    onPress={()=>onOpen(story.id)} style={({pressed})=>[s.feature,pressed && s.dim]}>
    <View style={s.cover}><Image source={story.photo} style={s.fillPhoto} resizeMode="cover" accessible={false}/>
      <View style={s.timeChip}><Icon name="headphone" size={14} tint="white"/><Type style={s.timeText}>{times[story.id]}</Type></View></View>
    <View style={s.featureFoot}><View style={s.expand}><Type style={s.featureCategory}>{story.category}</Type>
      <Type title style={s.featureTitle}>{story.title}</Type></View>
      <View style={s.featureArrow}><Icon name="chevron" tint="white" size={19}/></View></View>
  </Pressable>;
}
export function Section({title,detail}) {
  return <View style={s.section}><Type accessibilityRole="header" style={s.sectionTitle}>{title}</Type>{detail && <Type style={s.micro}>{detail}</Type>}</View>;
}
export const s=StyleSheet.create({
  root:{flex:1,backgroundColor:'#F4F4F7'},phone:{width:'100%',maxWidth:480,alignSelf:'center',flex:1,backgroundColor:'white'},
  scroll:{flex:1},content:{paddingHorizontal:20,paddingBottom:26,gap:18},expand:{flex:1,minWidth:0,gap:4},
  top:{minHeight:62,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  brandGroup:{flexDirection:'row',gap:8,alignItems:'center'},mark:{width:29,height:29,backgroundColor:color.navy,borderRadius:9,alignItems:'center',justifyContent:'center'},
  brand:{fontSize:23,fontWeight:'700',letterSpacing:-1.1,color:color.navy},geo:{flexDirection:'row',gap:4,alignItems:'center',flexShrink:1},
  geoText:{fontSize:13,color:color.muted,fontWeight:'500',flexShrink:1},title:{fontSize:37,letterSpacing:-1.45,fontWeight:'700',lineHeight:43,color:color.ink},
  intro:{gap:8},body:{fontSize:16,lineHeight:24,color:color.muted},small:{fontSize:14,lineHeight:20,color:color.muted},
  micro:{fontSize:12,lineHeight:17,color:color.muted,fontWeight:'500',flexShrink:1},
  control:{fontSize:15,fontWeight:'600',flexShrink:1,textAlign:'center'},button:{minHeight:50,paddingHorizontal:16,paddingVertical:12,borderRadius:15,
    flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,backgroundColor:color.navy},secondary:{backgroundColor:color.light},dim:{opacity:.76},
  feature:{borderRadius:20,overflow:'hidden',backgroundColor:color.navy},cover:{width:'100%',aspectRatio:1.73,backgroundColor:color.light},
  fillPhoto:{...StyleSheet.absoluteFillObject,width:'100%',height:'100%'},
  timeChip:{position:'absolute',right:12,bottom:12,backgroundColor:color.navy,borderRadius:20,paddingHorizontal:10,paddingVertical:5,flexDirection:'row',gap:6,alignItems:'center'},
  timeText:{color:'white',fontWeight:'600',fontSize:12},featureFoot:{padding:17,flexDirection:'row',alignItems:'center',gap:12},
  featureCategory:{fontSize:13,color:color.periwinkle,fontWeight:'500'},featureTitle:{fontWeight:'600',fontSize:23,letterSpacing:-.7,lineHeight:28,color:'white'},
  featureArrow:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',backgroundColor:'#30365B'},
  section:{gap:10,flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',marginBottom:4},
  sectionTitle:{fontSize:22,letterSpacing:-.65,fontWeight:'700',flexShrink:1},row:{paddingVertical:13,flexDirection:'row',gap:12,alignItems:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:color.border},
  thumb:{width:61,height:68,borderRadius:11,backgroundColor:color.light},rowTitle:{fontSize:16,fontWeight:'600',lineHeight:21,letterSpacing:-.2},meta:{flexDirection:'row',alignItems:'center',gap:5},
  nav:{flexDirection:'row',backgroundColor:'white',borderTopWidth:StyleSheet.hairlineWidth,borderColor:color.border,paddingTop:5,paddingBottom:6},
  navItem:{flex:1,minHeight:54,alignItems:'center',justifyContent:'center',gap:2},navIcon:{paddingVertical:4,paddingHorizontal:13,borderRadius:14},navIconOn:{backgroundColor:'#ECECF5'},
  navLabel:{fontSize:12,fontWeight:'500',color:color.muted},navOn:{fontWeight:'700',color:color.navy},
  panel:{padding:18,borderRadius:18,backgroundColor:color.light,gap:12},panelTitle:{fontSize:19,lineHeight:25,fontWeight:'600',letterSpacing:-.45},
  inline:{flexDirection:'row',gap:10,alignItems:'center'},padTop:{marginTop:5},
  info:{backgroundColor:'#F0F1F8',padding:14,borderRadius:15,gap:7},
  tap:{minWidth:44,minHeight:44,justifyContent:'center',alignItems:'center'},
  rule:{height:StyleSheet.hairlineWidth,backgroundColor:color.border},
  settingsRow:{minHeight:54,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:10,borderBottomColor:color.border,borderBottomWidth:StyleSheet.hairlineWidth},
  status:{flexDirection:'row',alignItems:'center',gap:7,flexWrap:'wrap'},dot:{width:8,height:8,borderRadius:4,backgroundColor:color.muted},onDot:{backgroundColor:color.teal}
});

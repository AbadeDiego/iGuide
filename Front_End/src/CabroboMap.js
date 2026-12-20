import React, {useState} from 'react';
import {Image, Linking, Pressable, StyleSheet, View} from 'react-native';
import {Type} from './Type';
import {color} from './theme';

const maps = {
  regional: {label:'Município', image:require('../assets/mapa-regional.png'), west:-39.43,east:-39.15,north:-8.41,south:-8.57,ratio:1150/730},
  centro: {label:'Centro', image:require('../assets/mapa.png'), west:-39.3258,east:-39.2805,north:-8.4795,south:-8.527,ratio:1.33}
};
function pixelPoint(coords,map,width,height) {
  if (!coords) return null;
  const x=(coords.longitude-map.west)/(map.east-map.west)*width;
  const y=(map.north-coords.latitude)/(map.north-map.south)*height;
  return x>=0 && y>=0 && x<=width && y<=height ? {x,y} : null;
}
// Agrupa os alvos de toque próximos sem deslocar cada ponto para um endereço fictício.
function mapGroups(stories,map,width,height) {
  const groups=[];
  for (const story of stories) {
    const point=pixelPoint(story,map,width,height);
    if (!point) continue;
    const nearby=groups.find(g=>Math.abs(g.x-point.x)<46 && Math.abs(g.y-point.y)<46);
    if (nearby) nearby.stories.push(story);
    else groups.push({...point,stories:[story]});
  }
  return groups;
}
export function CabroboMap({stories,unlocked,position,onOpen}) {
  const [region,setRegion]=useState('regional');
  const [groupId,setGroupId]=useState(null);
  const [width,setWidth]=useState(300);
  const map=maps[region], height=width/map.ratio;
  const groups=mapGroups(stories,map,width,height);
  const group=groups.find(g=>g.stories[0].id===groupId);
  const user=pixelPoint(position,map,width,height);
  return <View style={s.wrapper}>
    <View style={s.tabs}>{Object.entries(maps).map(([key,m])=>
      <Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:region===key}} style={[s.tab,region===key && s.selected]}
        onPress={()=>{setRegion(key);setGroupId(null);}}><Type style={s.label}>{m.label}</Type></Pressable>)}</View>
    <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={[s.map,{aspectRatio:map.ratio}]}>
      <Image source={map.image} accessible={false} resizeMode="stretch" style={s.image}/>
      {groups.map(g=>{
        const first=g.stories[0], several=g.stories.length>1;
        const ready=g.stories.every(story=>unlocked.includes(story.id));
        return <Pressable key={first.id} accessibilityRole="button"
          accessibilityLabel={several?'Ver '+g.stories.length+' pontos: '+g.stories.map(x=>x.name).join(', '):first.name}
          onPress={()=>several?setGroupId(first.id):onOpen(first.id)} style={[s.marker,{left:g.x-22,top:g.y-22}]}>
          <View style={[s.dot,ready && s.done]}><Type style={s.number}>{several?g.stories.length: '•'}</Type></View></Pressable>;
      })}
      {user && <View pointerEvents="none" style={[s.gps,{left:user.x-6,top:user.y-6}]}/>}
    </View>
    <View style={s.caption}><Type style={s.hint}>Toque em um grupo para ver os locais.</Type>
      <Pressable accessibilityRole="link" style={s.link} onPress={()=>Linking.openURL('https://www.openstreetmap.org/copyright')}><Type style={s.credit}>© OpenStreetMap</Type></Pressable></View>
    {group && <View>{group.stories.map(story=><Pressable key={story.id} accessibilityRole="button" style={s.option}
      onPress={()=>onOpen(story.id)}><Type style={s.label}>{story.name}</Type></Pressable>)}</View>}
  </View>;
}
const s=StyleSheet.create({
  wrapper:{gap:5},tabs:{flexDirection:'row',padding:3,backgroundColor:color.light,borderRadius:14},
  tab:{flex:1,minHeight:44,borderRadius:11,alignItems:'center',justifyContent:'center'},selected:{backgroundColor:'white'},
  label:{fontSize:14,fontWeight:'600',color:color.navy},map:{width:'100%',backgroundColor:'#eeeee4',borderRadius:16,overflow:'hidden'},
  image:{...StyleSheet.absoluteFillObject,width:'100%',height:'100%'},marker:{position:'absolute',width:44,height:44,alignItems:'center',justifyContent:'center'},
  dot:{minWidth:29,height:29,paddingHorizontal:4,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:color.navy,borderWidth:2,borderColor:'white'},
  done:{backgroundColor:color.teal},number:{fontSize:15,fontWeight:'600',color:'white'},gps:{position:'absolute',width:12,height:12,borderRadius:6,backgroundColor:'#3678C9',borderWidth:2,borderColor:'white'},
  caption:{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between',flexWrap:'wrap'},hint:{flexShrink:1,color:color.muted,fontSize:12},
  link:{minHeight:44,justifyContent:'center'},credit:{fontSize:11,color:color.muted},option:{minHeight:48,padding:10,justifyContent:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:color.border}
});

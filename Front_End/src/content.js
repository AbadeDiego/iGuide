const media = {
  'matriz': { photo: require('../assets/matriz.jpg'), audio: require('../assets/matriz.mp3') },
  'ponte': { photo: require('../assets/ponte.jpg'), audio: require('../assets/ponte.mp3') },
  'morro': { photo: require('../assets/morro.jpg'), audio: require('../assets/morro.mp3') },
  'padre-cicero': { photo: require('../assets/padre-cicero.jpg'), audio: require('../assets/padre-cicero.mp3') },
  'ilha-assuncao': { photo: require('../assets/ilha-assuncao.jpg'), audio: require('../assets/ilha-assuncao.mp3') },
  'captacao-eixo-norte': { photo: require('../assets/captacao-eixo-norte.jpg'), audio: require('../assets/captacao-eixo-norte.mp3') },
  'arquipelago': { photo: require('../assets/arquipelago.jpg'), audio: require('../assets/arquipelago.mp3') },
  'morro-sao-jose': { photo: require('../assets/morro-sao-jose.jpg'), audio: require('../assets/morro-sao-jose.mp3') },
  'espaco-gaviao': { photo: require('../assets/espaco-gaviao.jpg'), audio: require('../assets/espaco-gaviao.mp3') },
  'maria-helloa': { photo: require('../assets/maria-helloa.jpg'), audio: require('../assets/maria-helloa.mp3') },
  'ilha-do-sol': { photo: require('../assets/ilha-do-sol.jpg'), audio: require('../assets/ilha-do-sol.mp3') },
  'nova-geracao': { photo: require('../assets/nova-geracao.jpg'), audio: require('../assets/nova-geracao.mp3') },
  'balneario-dg': { photo: require('../assets/balneario-dg.jpg'), audio: require('../assets/balneario-dg.mp3') }
};

export function withMedia(stories) {
  return stories.map(story => ({ ...story, ...media[story.id] }));
}

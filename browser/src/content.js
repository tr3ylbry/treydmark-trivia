// Independently written public-fact sample. Each source note is original prose,
// and external URLs are optional references, not fetched by the game.
const ns = 'https://science.nasa.gov/';
const Content = {
 packs:{
  warmup:{label:'Warm-up',clues:[
   ['Earth’s companion','Our planet has one natural satellite, the nearest world visited by astronauts. Name it.','The object causes most of the tides.','The Moon',['moon','luna'],'moon'],
   ['Small worlds','Which rocky planet is smallest and completes an orbit around the Sun fastest?','Its orbit is inside Venus’s.','Mercury',['mercury'],'mercury'],
   ['A bright evening','Which planet shines in our sky and has a dense carbon dioxide atmosphere that traps enough heat to make it the hottest planet?','It has no moons.','Venus',['venus'],'venus'],
   ['A red world','Which rusty-looking world has two small moons called Phobos and Deimos?','It lies between Earth and the asteroid belt.','Mars',['mars'],'mars'],
   ['An outer giant','Name the largest planet, home to a long-lived storm called the Great Red Spot.','It is the fifth planet from the Sun.','Jupiter',['jupiter'],'jupiter'],
  ]},
  standard:{label:'Standard',clues:[
   ['An icy surface','This icy moon of Jupiter is a target for exploration because a salty ocean likely lies under its frozen crust.','Galileo observed it among four large moons of Jupiter.','Europa',['europa'],'europa'],
   ['Distant orbits','Which planet was found telescopically in 1846 after its position was predicted from irregularities in the motion of Uranus?','It is the outermost of the eight planets.','Neptune',['neptune'],'neptune'],
   ['On its side','Name the ice giant whose rotational axis is tipped so far that the planet essentially rolls around the Sun.','William Herschel found it in 1781.','Uranus',['uranus'],'uranus'],
   ['Hazes and lakes','This Saturnian moon has a thick nitrogen atmosphere and liquid methane lakes at the surface.','It is Saturn’s largest moon.','Titan',['titan'],'titan'],
   ['In the asteroid belt','Which dwarf planet is the largest object in the main asteroid belt between the orbits of Mars and Jupiter?','NASA’s Dawn spacecraft orbited it.','Ceres',['ceres'],'ceres'],
  ]},
 },
 corpus:[
  ['moon','The Moon','Earth has one natural satellite. Astronauts have walked on its surface. It is the largest influence on Earth’s tides.',ns+'moon/facts/'],
  ['mercury','Mercury','Mercury is the smallest rocky planet and the closest planet to the Sun. A trip around the Sun takes it only 88 Earth days, the fastest planetary orbit.',ns+'mercury/facts/'],
  ['venus','Venus','Venus is the hottest planet. Its thick carbon dioxide atmosphere traps heat through a powerful greenhouse effect. Venus has no moons.',ns+'venus/facts/'],
  ['mars','Mars','Iron oxide gives Mars its rusty red color. Its two small moons are named Phobos and Deimos.',ns+'mars/facts/'],
  ['jupiter','Jupiter','Jupiter is the largest planet in the solar system. The Great Red Spot is a long-lived storm in its atmosphere.',ns+'jupiter/facts/'],
  ['europa','Europa','Europa is an icy moon of Jupiter. Scientists infer a salty liquid ocean beneath its frozen crust. It is one of the four large moons Galileo reported.',ns+'jupiter/jupiter-moons/europa/europa-facts/'],
  ['neptune','Neptune','Neptune was identified by telescope in 1846. Predictions inferred from irregularities in the orbit of Uranus helped observers locate this outermost planet.',ns+'neptune/facts/'],
  ['uranus','Uranus','The ice giant Uranus has a rotational axis tilted roughly 98 degrees. It effectively rolls around the Sun on its side. Herschel discovered it in 1781.',ns+'uranus/facts/'],
  ['titan','Titan','Titan, Saturn’s largest moon, has a thick atmosphere dominated by nitrogen. Methane and other hydrocarbons make up its liquid lakes.',ns+'mission/cassini/science/titan/'],
  ['ceres','Ceres','Ceres is a dwarf planet and the largest object in the main asteroid belt between Mars and Jupiter. NASA’s Dawn spacecraft orbited Ceres in 2015.',ns+'dwarf-planets/ceres/facts/'],
  ['saturn','Saturn','Saturn is a gas giant with a prominent system of icy rings. Its size is second among the eight planets.',ns+'saturn/facts/'],
  ['pluto','Pluto','Pluto is a dwarf planet orbiting in the Kuiper Belt beyond Neptune. It was visited by the New Horizons spacecraft in 2015.',ns+'dwarf-planets/pluto/facts/'],
  ['earth','Earth','Earth is a rocky planet, third from the Sun. Liquid water covers much of its surface.',ns+'earth/']
 ]
};

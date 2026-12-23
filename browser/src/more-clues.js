// Additional questions use existing notes, never new Index inputs.
// Each row: category, clue, hint, display answer, accepted answers, support ID.
const MoreClues = {
  'elements-v2': [
    ['Lightest of all', 'Which gas combines with nitrogen to make ammonia and burns in oxygen to form water?', 'No other gas has a lower density.', 'Hydrogen', ['Hydrogen', 'H', 'H2', 'dihydrogen'], 'hydrogen'],
    ['A breath of air', 'Which gas released during photosynthesis accounts for about 21% of air by volume?', 'Welders and steel mills use large quantities of it.', 'Oxygen', ['Oxygen', 'O', 'O2', 'dioxygen'], 'oxygen'],
    ['Rust protection', 'Which metal protects steel as a coating and is also an ingredient in brass?', 'Its atomic number is 30.', 'Zinc', ['Zinc', 'Zn'], 'zinc'],
    ['White heat', 'Which metal was used in incandescent bulb filaments and has the highest melting point of any metal?', 'Its hard carbide is used in mining.', 'Tungsten', ['Tungsten', 'W', 'wolfram'], 'tungsten'],
    ['Precious metal', 'Which soft yellow metal is stored as bullion and can be dissolved in aqua regia?', 'Look for atomic number 79.', 'Gold', ['Gold', 'Au'], 'gold'],
  ],
  'missions-v2': [
    ['Beyond the planets', 'Which NASA probe entered interstellar space in August 2012 after visiting Jupiter and Saturn?', 'It launched in 1977.', 'Voyager 1', ['Voyager 1', 'Voyager I', 'Voyager1'], 'voyager-1'],
    ['Asteroid explorer', 'Which NASA spacecraft launched in 2021 to explore Jupiter’s Trojan asteroids?', 'Its mission calls for a series of flybys.', 'Lucy', ['Lucy', 'Lucy mission'], 'lucy'],
    ['Namesakes', 'Which NASA mission launched in October 2023 to explore a metal-rich asteroid?', 'The spacecraft shares its name with its destination.', 'Psyche', ['Psyche', 'Psyche mission', 'NASA Psyche'], 'psyche'],
    ['Thin air', 'Which NASA mission to the Red Planet studied changes in its upper atmosphere?', 'The spacecraft launched in November 2013.', 'MAVEN', ['MAVEN', 'Mars Atmosphere and Volatile Evolution', 'Mars Atmosphere and Volatile Evolution mission'], 'maven'],
    ['A planet’s pulse', 'Which stationary NASA lander used marsquakes to study the interior of Mars?', 'It arrived in November 2018.', 'InSight', ['InSight', 'Mars InSight', 'InSight lander'], 'insight'],
  ],
  'history-v2': [
    ['A first framework', 'Which document served as the first U.S. constitution, taking effect in 1781?', 'Congress adopted it in 1777, and it governed the union until 1789.', 'Articles of Confederation', ['Articles of Confederation', 'Articles of Confederation and Perpetual Union'], 'articles-of-confederation'],
    ['After the Civil War', 'Which U.S. constitutional amendment abolished slavery except as punishment for a crime after conviction?', 'It was ratified in December 1865.', '13th Amendment', ['13th Amendment', '13th', 'Thirteenth', 'Thirteenth Amendment', 'Amendment XIII', 'XIII', '13'], '13th-amendment'],
    ['At the ballot box', 'Which U.S. amendment barred denying citizens the vote on the basis of race, color or previous servitude?', 'It was ratified in 1870.', '15th Amendment', ['15th Amendment', '15th', 'Fifteenth', 'Fifteenth Amendment', 'Amendment XV', 'XV', '15'], '15th-amendment'],
    ['Equal access', 'Which 1964 U.S. law banned discrimination in public accommodations and employment?', 'Lyndon Johnson signed it, and it helped desegregate schools.', 'Civil Rights Act', ['Civil Rights Act', 'Civil Rights Act of 1964', '1964 Civil Rights Act', 'Civil Rights Act 1964'], 'civil-rights-act'],
    ['Removing barriers', 'Which federal law signed in August 1965 targeted racial discrimination at the polls?', 'It restricted literacy tests in covered jurisdictions.', 'Voting Rights Act', ['Voting Rights Act', 'Voting Rights Act of 1965', '1965 Voting Rights Act', 'Voting Rights Act 1965'], 'voting-rights-act'],
  ],
  'geography-v2': [
    ['Tango country', 'Which South American country has Buenos Aires as its capital?', 'The capital has a long association with tango.', 'Argentina', ['Argentina', 'Argentine Republic'], 'argentina'],
    ['A river boundary', 'Which North American country has the Rio Grande along part of its northern border?', 'The Sierra Madre ranges cross it.', 'Mexico', ['Mexico', 'United Mexican States', 'Estados Unidos Mexicanos'], 'mexico'],
    ['Divided duties', 'Which country has its administrative capital in Pretoria and its legislative capital in Cape Town?', 'The Orange River runs through it.', 'South Africa', ['South Africa', 'Republic of South Africa', 'RSA'], 'south-africa'],
    ['Two rivers', 'Which country contains both the Yangtze and Yellow rivers?', 'Its capital is Beijing.', 'China', ['China', 'People’s Republic of China', 'Peoples Republic of China', 'PRC'], 'china'],
    ['Between mountain ranges', 'Which country includes parts of both the Alps and the Pyrenees?', 'The Seine flows through its capital, Paris.', 'France', ['France', 'French Republic'], 'france'],
  ],
  'pop-v2': [
    ['A winning song', 'Which Danny Boyle film featured the Oscar-winning song Jai Ho?', 'A. R. Rahman wrote the music for the song honored at the 2009 Oscars.', 'Slumdog Millionaire', ['Slumdog Millionaire'], '2009'],
    ['Shared direction', 'Which musical earned Robert Wise and Jerome Robbins a joint directing Oscar in 1962?', 'Rita Moreno won a supporting actress Oscar for it.', 'West Side Story', ['West Side Story', 'West Side Story 1961'], '1962'],
    ['An award for the score', 'Which film earned Alexandre Desplat an Oscar for its score at the 2018 ceremony?', 'Guillermo del Toro won for directing it.', 'The Shape of Water', ['The Shape of Water'], '2018'],
    ['From stage to screen', 'Which musical earned Catherine Zeta-Jones a supporting actress Oscar at the 2003 ceremony?', 'Rob Marshall received a directing nomination for it.', 'Chicago', ['Chicago', 'Chicago 2002'], '2003'],
    ['Leading roles', 'Which film earned both Jodie Foster and Anthony Hopkins leading acting Oscars in 1992?', 'Jonathan Demme won for directing it.', 'The Silence of the Lambs', ['The Silence of the Lambs'], '1992'],
  ],
  'music-v2': [
    ['Changing personas', 'Madonna accepted a 1996 Rock & Roll Hall of Fame honor for which British singer?', 'He reinvented his stage persona over a five-decade career.', 'David Bowie', ['David Bowie', 'Bowie', 'David Robert Jones'], 'david-bowie'],
    ['Stage fashion', 'Which English singer of rock anthems and ballads entered the Rock & Roll Hall of Fame in 1994?', 'His stage costumes have included a duck suit.', 'Elton John', ['Elton John', 'Sir Elton John', 'Reginald Dwight', 'Reginald Kenneth Dwight'], 'elton-john'],
    ['Young prodigy', 'Which Motown prodigy joined the Rock & Roll Hall of Fame in 1989?', 'Already a talent at twelve, this singer and songwriter also plays piano.', 'Stevie Wonder', ['Stevie Wonder', 'Wonder', 'Stevland Morris', 'Stevland Hardaway Morris'], 'stevie-wonder'],
    ['Solo success', 'Which singer released Private Dancer in 1984 and sang What’s Love Got to Do with It?', 'She entered the Rock & Roll Hall of Fame as a solo artist in 2021.', 'Tina Turner', ['Tina Turner', 'Turner', 'Anna Mae Bullock'], 'tina-turner'],
    ['Digital experiments', 'Which rock band that experimented with digital distribution joined the Rock & Roll Hall of Fame in 2019?', 'Pink Floyd influenced the group behind the album Kid A.', 'Radiohead', ['Radiohead', 'Radio Head'], 'radiohead'],
  ],
  'television-v2': [
    ['Behind the voices', 'In which animated comedy does Hank Azaria voice Moe Szyslak?', 'The family in this Fox show lives in Springfield.', 'The Simpsons', ['The Simpsons', 'Simpsons'], 'the-simpsons'],
    ['Sitcom dads', 'In which ABC comedy did Ty Burrell play Phil Dunphy?', 'The role brought him a supporting actor Emmy nomination in 2017.', 'Modern Family', ['Modern Family'], 'modern-family'],
    ['Legal drama', 'In which AMC series did Bob Odenkirk play Jimmy McGill opposite Rhea Seehorn as Kim Wexler?', 'Giancarlo Esposito played Gus Fring.', 'Better Call Saul', ['Better Call Saul'], 'better-call-saul'],
    ['Royal sisters', 'Which Netflix series featured Imelda Staunton as Queen Elizabeth II in its later seasons?', 'Lesley Manville played Princess Margaret.', 'The Crown', ['The Crown'], 'crown'],
    ['Island survival', 'Which ABC drama followed survivors of Oceanic Flight 815 on an island?', 'Matthew Fox played Jack Shephard and Terry O’Quinn played John Locke.', 'Lost', ['Lost'], 'lost'],
  ],
  'world-v2': [
    ['Ides of March', 'Which Roman dictator was assassinated on the Ides of March in 44 BCE?', 'As a general he led campaigns in Gaul.', 'Julius Caesar', ['Julius Caesar', 'Gaius Julius Caesar', 'Caesar'], 'Julius_Caesar'],
    ['From regent to ruler', 'Which Egyptian pharaoh first served as regent for her stepson Thutmose III?', 'She took the title of pharaoh in the fifteenth century BCE.', 'Hatshepsut', ['Hatshepsut', 'Hatshepsut of Egypt', 'Hatchepsut'], 'hatshepsut'],
    ['A new title', 'Who became the first Roman emperor in 27 BCE?', 'Julius Caesar adopted this great-nephew.', 'Augustus', ['Augustus', 'Octavian', 'Caesar Augustus', 'Augustus Caesar', 'Octavius', 'Gaius Octavius'], 'augustus'],
    ['Temples on the Nile', 'Which Egyptian pharaoh of the thirteenth century BCE is associated with the great temples at Abu Simbel?', 'He fought the Hittites at the Battle of Kadesh.', 'Ramesses II', ['Ramesses II', 'Ramses II', 'Rameses II', 'Ramesses 2', 'Ramses 2', 'Rameses 2', 'Ramesses the Great', 'Ramses the Great', 'Rameses the Great', 'Ozymandias'], 'Ramesses_II'],
    ['An imperial capital', 'Which Roman emperor ruled from 306 to 337 and gave his name to a new imperial capital?', 'The city was Constantinople.', 'Constantine I', ['Constantine I', 'Constantine', 'Constantine the Great', 'Constantine 1', 'Constantine I the Great'], 'Constantine_I'],
  ],
};

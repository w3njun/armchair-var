import type { Team } from './scene.ts';

export interface Strip {
  name: string;
  shirt: string;
  shorts: string;
  socks: string;
  sleeves?: string;
  stripe?: string;
  pattern?: 'halves' | 'diagonal' | 'hoops' | 'checks' | 'panel';
}

export type Kits = Record<Team, Strip>;

export function strip(name: string, shirt: string, shorts = shirt, socks = shirt, detail: Partial<Pick<Strip, 'sleeves' | 'stripe' | 'pattern'>> = {}): Strip {
  return { name, shirt, shorts, socks, ...detail };
}

export const white = '#f7faff';
export const black = '#202331';
export const navy = '#1a2853';
export const royal = '#2256c9';
export const red = '#e52435';
export const wine = '#ae1232';
export const sky = '#80d0ff';
export const gold = '#ffca22';
export const orange = '#ff691a';
export const green = '#148456';
export const lime = '#adf440';
export const mint = '#39d9af';
export const pink = '#ff629c';

export function match(attack: Strip, defence: Strip, glove: string | Strip): Kits {
  return { attack, defence, keeper: typeof glove === 'string' ? strip('Keeper', glove) : glove, referee: strip('Referee', '#55ebdc', black, black) };
}

export const arsenal = strip('Arsenal', red, white, red, { sleeves: white });
export const city = strip('Man City', sky, white);
export const united = strip('Man Utd', red, white, black);
export const liverpool = strip('Liverpool', '#db102e');
export const spurs = strip('Spurs', white, navy);
export const tealSpurs = strip('Spurs', '#098c95', '#098c95', '#098c95', { sleeves:navy, stripe:navy, pattern:'halves' });
export const chelsea = strip('Chelsea', '#1748b6', '#1748b6', white);
export const newcastle = strip('Newcastle', black, black, black, { stripe:white });
export const madrid = strip('Real Madrid', white);
export const atleti = strip('Atlético Madrid', red, royal, red, { stripe:white });
export const barca = strip('Barcelona', '#203d9a', '#203889', '#203889', { stripe:'#bc1640' });
export const almeria = strip('Almería', red, red, red, { stripe:white });
export const paris = strip('Paris Saint-Germain', '#182344', navy, navy, { stripe:red, pattern:'panel' });
export const argentina = strip('Argentina', white, white, white, { stripe:sky });
export const england = strip('England', white, navy);
export const germany = strip('Germany', white, black);
export const germany24 = strip('Germany', white, white, white, { sleeves:'#ff922e' });
export const dutch = strip('Netherlands', orange);

export const gameKits: Record<string, Kits> = {
  'kovacic-rice-2023': match({ ...arsenal, socks:white }, city, lime),
  'onana-wolves-2023': match(strip('Wolves', '#ffa91a', black, gold), united, black),
  'norgaard-assist-2023': match(strip('Brentford', '#9ad7ff', navy), arsenal, gold),
  'estupinan-line-2023': match(strip('Brighton', '#67ecd5'), strip('Crystal Palace', royal, royal, royal, { stripe:red }), pink),
  'rashford-run-2023': match(united, city, orange),
  'rodri-arm-2022': match(strip('Everton', royal, white, white), strip('Man City', '#0ba9aa'), orange),
  'maupay-whistle-2020': match({ ...united, shorts:black, socks:white }, strip('Brighton', royal, white, royal, {stripe: white}), lime),
  'nyland-goal-line-2020': match(strip('Sheffield United', white, black), strip('Aston Villa', '#802643', white, sky, { sleeves:sky }), black),
  'lundstram-toe-2019': match(strip('Sheffield United', red, black, red, { stripe:white }), spurs, lime),
  'lamela-contact-2018': match(spurs, liverpool, mint),
  'gabriel-costa-2015': match(chelsea, { ...arsenal, socks:white }, lime),

  'tchouameni-arm-2025': match({ ...barca, pattern:'halves' }, madrid, lime),
  'bellingham-words-2025': match(madrid, strip('Osasuna', red, navy, navy), mint),
  'yamal-flick-2024': match(barca, madrid, lime),
  'vinicius-shoulder-2024': match(madrid, almeria, black),
  'lopy-break-2024': match(almeria, madrid, mint),
  'raphinha-elbow-2023': match(strip('Barcelona', gold, gold, gold, { stripe:red, pattern:'hoops' }), strip('Getafe', royal), mint),
  'garcia-rodrygo-2022': match(madrid, { ...barca, shorts:navy, socks:navy }, gold),
  'militao-two-boxes-2021': match(strip('Sevilla', red), madrid, mint),
  'felipe-derby-2021': match(madrid, { ...atleti, shorts:navy }, black),
  'lenglet-shirt-2020': match(madrid, barca, '#48eb69'),
  'mendy-bale-2019': match(madrid, { ...barca, pattern:'checks' }, mint),
  'roberto-marcelo-2018': match(madrid, barca, mint),
  'suarez-varane-2018': match(barca, madrid, mint),
  'messi-neto-2017': match(barca, strip('Valencia', white, black), '#1bbad7'),
  'messi-title-2014': match(barca, strip('Atlético Madrid', gold, gold, navy, { sleeves:navy }), lime),

  'alvarez-slip-2025': match(atleti, madrid, mint),
  'mazraoui-flag-2024': match(strip('Bayern Munich', '#242332', black, black, { sleeves:'#735687' }), madrid, mint),
  'livramento-deflection-2023': match(paris, { ...newcastle, shorts:white, socks:white }, gold),
  'benzema-loose-ball-2022': match(madrid, liverpool, '#25252b'),
  'sissoko-cross-2019': match(liverpool, { ...spurs, shorts:white }, gold),
  'aguero-sterling-2019': match({ ...city, socks:navy }, tealSpurs, gold),
  'llorente-corner-2019': match(tealSpurs, { ...city, socks:navy }, gold),
  'benatia-vazquez-2018': match(madrid, strip('Juventus', gold), pink),
  'ronaldo-extra-time-2017': match(madrid, strip('Bayern Munich', red), black),
  'suarez-marquinhos-2017': match(barca, strip('Paris Saint-Germain', white, white, red), green),
  'ramos-milan-2016': match(madrid, { ...atleti, shorts:navy }, '#089b92'),
  'santana-winner-2013': match(strip('Borussia Dortmund', gold, black, gold), strip('Málaga', sky, white, white, { stripe:white }), '#ad1931'),
  'pepe-alves-2011': match({ ...barca, shorts:wine }, madrid, green),
  'van-persie-whistle-2011': match(strip('Arsenal', gold, wine, gold), { ...barca, shorts:wine }, green),
  'motta-busquets-2010': match(strip('Inter', white, white, white, { stripe:navy, pattern:'panel' }), barca, green),
  'pique-anelka-2009': match(chelsea, strip('Barcelona', '#ffed28', black), green),
  'garcia-anfield-2005': match(liverpool, chelsea, green),

  'di-maria-final-2022': match(argentina, strip('France', navy, navy, navy), gold),
  'alvarez-livakovic-2022': match({ ...argentina, shorts:black }, strip('Croatia', navy, navy, navy, { stripe:'#1973b9', pattern:'checks' }), orange),
  'gimenez-fall-2022': match(strip('Portugal', '#ce2036', green, red, { stripe:green, pattern:'diagonal' }), strip('Uruguay', white, white, white, { sleeves:sky }), lime),
  'lautaro-shoulder-2022': match({ ...argentina, shorts:black }, strip('Saudi Arabia', green, white, white), pink),
  'estrada-keeper-2022': match(strip('Ecuador', gold), strip('Qatar', '#8d1846'), sky),
  'robben-marquez-2014': match(dutch, strip('Mexico', green, red, white), pink),
  'fred-lovren-2014': match(strip('Brazil', gold, royal, white), strip('Croatia', white, white, royal, { stripe:red, pattern:'checks' }), green),
  'suarez-line-2010': match(strip('Ghana', red, red, red, { stripe:gold }), strip('Uruguay', sky, black, black), '#c4d944'),
  'tevez-opener-2010': match({ ...argentina, shorts:'#20419b', socks:'#20419b' }, strip('Mexico', green, white, white), '#ffe52c'),
  'lampard-bounce-2010': match(strip('England', red), germany, strip('Keeper', green, black)),
  'zidane-final-2006': match(strip('France', white), strip('Italy', royal), gold),
  'maradona-opener-1986': match(strip('Argentina', '#1e46b4', black, white), strip('England', white), strip('Keeper', '#515b69', '#adb4b6', '#a6aeb6')),
  'hurst-wembley-1966': match(strip('England', red, white), strip('West Germany', white, black), black),

  'kane-dumfries-2024': match(england, dutch, mint),
  'cucurella-musiala-2024': match(germany24, strip('Spain', red, navy), gold),
  'delaney-toe-2024': match(strip('Denmark', red), germany24, lime),
  'armstrong-orban-2024': match(strip('Scotland', navy), strip('Hungary', white), lime),
  'dumfries-sightline-2024': match(dutch, strip('France', white, royal), black),
  'openda-control-2024': match(strip('Belgium', '#801c36', black), strip('Slovakia', white), lime),
  'sterling-maehle-2021': match(england, strip('Denmark', red), green),
  'danielson-follow-through-2021': match(strip('Ukraine', '#3574ed'), strip('Sweden', gold), lime),
  'arnautovic-header-2021': match(strip('Austria', red, white, red), strip('Italy', royal, navy, royal), mint),
  'lloris-punch-2021': match(strip('Portugal', red, green), strip('France', navy), gold),
  'schweinsteiger-arm-2016': match(strip('France', royal, royal, red, { sleeves:navy }), { ...germany, socks:black }, mint),
  'devic-clearance-2012': match(strip('Ukraine', royal), strip('England', white), green),

  'gyokeres-arm-2026': match(city, { ...arsenal, socks:white }, lime),
  'doku-high-boot-2024': match(liverpool, city, orange),
  'willock-byline-2023': match(newcastle, arsenal, '#1762c6'),
  'romero-corner-2022': match(spurs, chelsea, orange),
  'araujo-barcola-2024': match(strip('Paris Saint-Germain', white, white, white, { sleeves:navy }), barca, mint),
  'kimpembe-turn-2019': match(strip('Man Utd', '#ffe2db', white, white), strip('Paris Saint-Germain', black), lime),
  'mitoma-byline-2022': match(strip('Japan', '#17459e', white, royal), strip('Spain', red), mint),
  'de-jong-boot-2010': match(strip('Spain', '#152351'), dutch, mint),
  'campbell-header-2004': match(england, strip('Portugal', wine, green), '#575c55'),
};

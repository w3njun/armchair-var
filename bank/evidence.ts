export interface Evidence {
  videos: [label: string, url: string][];
  coverage?: 'highlights' | 'full match';
  followUp?: string;
  focus?: string;
}

function worldCup(id: string): Evidence {
  return { coverage: 'full match', videos: [['FIFA · Full match replay', `https://www.fifa.com/en/watch/${id}`]] };
}

function highlights(path: string): Evidence {
  return { coverage: 'highlights', videos: [['UEFA · Match highlights', `https://www.uefa.com/${path}/`]] };
}

function liga(slug: string): Evidence {
  return { coverage: 'highlights', videos: [['La Liga · Match highlights', `https://www.laliga.com/en-GB/videos/${slug}`]] };
}

function barca(path: string): Evidence {
  return { coverage: 'full match', videos: [['FC Barcelona · Full match', `https://www.fcbarcelona.com/en/videos/${path}`]] };
}

function sky(path: string, label?: string): Evidence {
  return { coverage: label ? undefined : 'highlights', videos: [[`Sky Sports · ${label ?? 'Match highlights'}`, `https://www.skysports.com/${path}`]] };
}

const citySpurs = highlights('uefachampionsleague/video/highlights/0253-0d7b061be2ce-ba2757bd20ad-1000--quarter-final-highlights-man-city-4-3-tottenham');
const germanyDenmark = highlights('uefaeuro/history/video/028f-1b6386b01f7b-e53937a15d13-1000--highlights-germany-2-0-denmark');
const madridAlmeria = liga('epic-comeback-from-real-madrid');
const clasico2018 = barca('701218/fc-barcelona--real-madrid');

export const evidence: Record<string, Evidence> = {
  'spurs-liverpool-2023': {
    videos: [['Premier League · VAR review & audio', 'https://www.premierleague.com/en/video/3720427']],
    focus: 'Find Salah’s pass in the 34th minute. Separate the position of the runner from the officials’ communication.',
  },
  'arsenal-united-2023': {
    videos: [['Sky Sports · Late break', 'https://www.skysports.com/football/video/34070/12954434/disallowed-goal-a-garnacho-arsenal-1-1-manchester-utd']],
    focus: 'Freeze Casemiro’s pass in the 88th minute. Compare the forward lean of the runner and the defender, not just their boots.',
  },
  'everton-liverpool-2020': {
    coverage: 'highlights',
    videos: [['Sky Sports · Report with highlights', 'https://www.skysports.com/football/news/11095/12106220/everton-2-2-liverpool-jordan-henderson-denied-dramatic-last-gasp-winner-by-var-offside-call-in-pulsating-derby']],
    focus: 'Look for the stoppage-time move. Check Thiago’s pass to Mané, not the later ball across to Henderson.',
  },
  'united-arsenal-2019': {
    videos: [['NBC Sports · Aubameyang break', 'https://www.nbcsports.com/watch/soccer/premier-league/var-awards-aubameyangs-equalizer-for-arsenal']],
  },
  'coventry-united-2024': {
    coverage: 'full match',
    videos: [['MUTV · Full match replay', 'https://www.manutd.com/en/mutv/videos/detail/full-120-coventry-v-man-utd-fa-cup-semi-final-21-april-2024']],
    focus: 'Go to the end of extra time. Check the pass to Wright before he crosses to Torp.',
  },
  'gyokeres-arm-2026': {
    videos: [
      ['Sky Sports · Penalty appeal · 0:43', 'https://www.skysports.com/watch/video/13618123/pen-appeal-j-gvardiol-arsenal-2-2-manchester-city'],
      ['Sky Sports · Close-up · 0:26', 'https://www.skysports.com/watch/video/13618270/does-unseen-footage-show-var-made-the-right-call-on-manchester-city-penalty-controversy-after-potential-handball-from-arsenals-viktor-gyokeres'],
    ],
    focus: '90+6 · Start with the corner. Track the header, then check which arm it hits from Gyökeres’s perspective. Does that arm move away from his body as he jumps?',
    followUp: 'https://www.skysports.com/football/news/13621840/man-city-should-have-been-awarded-penalty-vs-arsenal-after-viktor-gyokeres-handball-rules-key-match-incidents-panel',
  },
  'young-cross-2024': {
    videos: [['Sky Sports · Three appeals', 'https://www.skysports.com/watch/video/sports/13120190/were-forest-denied-three-penalties-against-everton-ashley-young-is-very-lucky']],
    focus: 'Check the second appeal, not the later tackle. Watch the distance between the cross and the arm.',
  },
  'doku-high-boot-2024': {
    videos: [['Premier League · VAR review', 'https://www.premierleague.com/en/video/3936936']],
    focus: 'Compare the height of the boot, contact with the ball and contact with the chest at normal speed and in close-up.',
  },
  'willock-byline-2023': {
    videos: [['Premier League · VAR review', 'https://www.premierleague.com/en/video/3785761']],
    focus: 'Start with Murphy’s shot from the right. Follow it across the box to Willock by the opposite corner flag. The camera cannot establish the exact gap to the line.',
  },
  'kovacic-rice-2023': {
    videos: [['Sky Sports · Ref Watch with video', 'https://www.skysports.com/football/news/12980964/ref-watch-manchester-citys-mateo-kovacic-was-very-lucky-not-to-receive-a-red-card-against-arsenal-says-dermot-gallagher']],
    focus: 'Look for the second challenge, on Rice. Assess it separately from the earlier booking.',
  },
  'onana-wolves-2023': {
    ...sky('watch/video/sports/12940249/andre-onana-should-wolves-have-had-a-penalty-for-goalkeepers-challenge', 'Keeper collision'),
    followUp: 'https://www.premierleague.com/en/news/3673547',
  },
  'norgaard-assist-2023': sky('football/news/12810054/ref-watch-former-premier-league-referee-dermot-gallagher-dissects-the-flashpoints-from-a-weekend-of-var-controversy', 'Ref Watch with video'),
  'estupinan-line-2023': sky('football/video/16524/12809293/brighton-goal-wrongly-disallowed-for-offside-versus-crystal-palace', 'Offside review'),
  'rashford-run-2023': sky('football/video/19530/12786838/rashford-vs-taa-offside-decisions-was-there-a-difference', 'Offside comparison'),
  'romero-corner-2022': sky('football/news/11661/12673549/ref-watch-should-cristian-romero-have-been-red-carded-for-marc-cucrella-hair-pull', 'Ref Watch with video'),
  'rodri-arm-2022': sky('football/video/12606/12552732/everton-vs-man-city-var-rules-no-handball-by-rodri', 'Penalty appeal'),
  'maupay-whistle-2020': sky('football/news/12082157/brighton-2-3-manchester-united-last-gasp-bruno-fernandes-penalty-seals-dramatic-win'),
  'nyland-goal-line-2020': sky('football/news/12008740/aston-villa-0-0-sheffield-united-visitors-denied-by-tech-error-on-premier-leagues-return'),
  'lundstram-toe-2019': sky('football/news/11858006/tottenham-1-1-sheffield-united-george-baldock-scores-equaliser-after-var-chaos'),
  'laporte-jesus-2019': sky('football/news/11787956/man-city-2-2-tottenham-but-was-var-right-to-rule-out-winner', 'VAR analysis'),
  'lamela-contact-2018': sky('football/news/11237102/watch-liverpool-2-2-tottenham-highlights'),
  'gabriel-costa-2015': sky('football/news/9998796/diego-costa-crossed-the-line-with-unsavoury-antics-say-sunday-supplement-panel', 'Panel discussion'),
  'tchouameni-arm-2025': liga('el-fc-barcelona-win-elclasico-to-go-within-touching-distance-of-title'),
  'bellingham-words-2025': liga('osasuna-halt-real-madrid-at-el-sadar'),
  'yamal-flick-2024': liga('bellingham-wins-another-elclasico'),
  'bellingham-whistle-2024': liga('valencia-cf-hold-real-madrid-to-a-draw-2-2-at-mestalla'),
  'vinicius-shoulder-2024': madridAlmeria,
  'lopy-break-2024': madridAlmeria,
  'raphinha-elbow-2023': {
    coverage: 'highlights',
    videos: [['FC Barcelona · Highlights', 'https://www.fcbarcelona.com/en/barca-play/videos/3633308/highlights-getafe-v-fc-barcelona']],
    followUp: 'https://www.fcbarcelona.com/en/football/first-team/news/3633061/getafe-0-0-fc-barcelona-scoreless-start-at-the-coliseum',
  },
  'garcia-rodrygo-2022': liga('real-madrid-keep-the-three-points-at-the-bernabeu-after-an-intense-clasico'),
  'militao-two-boxes-2021': liga('real-madrid-and-sevilla-fc-share-the-spoils-in-thriller'),
  'felipe-derby-2021': liga('benzema-strikes-at-the-death-in-madrid-derby-stalemate'),
  'lenglet-shirt-2020': liga('real-madrid-conquer-the-camp-nou-in-elclasico'),
  'mendy-bale-2019': liga('honours-even-in-apulsating-el-clasico'),
  'roberto-marcelo-2018': clasico2018,
  'suarez-varane-2018': clasico2018,
  'messi-neto-2017': { coverage: 'highlights', videos: [['FC Barcelona · Match highlights', 'https://www.fcbarcelona.com/en/news/732543/highlights-valencia-1-barca-1']] },
  'alvarez-slip-2025': highlights('uefachampionsleague/video/highlights/0297-1d43632272a4-f0a083654a13-1000--highlights-atleti-1-0-real-madrid-2-4-pens'),
  'mazraoui-flag-2024': highlights('uefachampionsleague/history/video/028d-1ad7aa03aee7-6606e2e575a3-1000--semi-final-highlights-real-madrid-2-1-bayern'),
  'araujo-barcola-2024': highlights('uefachampionsleague/video/highlights/028c-1aab7157d1a1-67a75aa42be8-1000--highlights-barcelona-1-4-paris'),
  'livramento-deflection-2023': highlights('uefachampionsleague/video/highlights/0287-1991f2857d75-5cb5aae99d8a-1000--highlights-paris-1-1-newcastle'),
  'benzema-loose-ball-2022': highlights('uefachampionsleague/video/highlights/0278-15f36e78a121-8420b18a9d67-1000--2022-champions-league-final-highlights-liverpool-0-1-real-m'),
  'sissoko-cross-2019': highlights('uefachampionsleague/history/video/0252-0e691604a7c2-373e459b8246-1000--2019-champions-league-final-highlights-liverpool-2-0-tott'),
  'aguero-sterling-2019': citySpurs,
  'llorente-corner-2019': citySpurs,
  'kimpembe-turn-2019': {
    coverage: 'full match',
    videos: [['MUTV · Full match', 'https://www.manutd.com/en/mutv/videos/detail/match-in-full-paris-saint-germain-1-manchester-united-3-in-2019']],
    followUp: 'https://www.uefa.com/uefachampionsleague/match/2026859--paris-vs-man-utd/',
    focus: 'Go to the late United shot from outside the box. Check the jump and the turn before the review.',
  },
  'benatia-vazquez-2018': highlights('uefachampionsleague/video/highlights/0244-0e687d99fef5-c4a7d5e0d0ff-1000--real-madrid-v-juventus-watch-2018-quarter-final-drama'),
  'ronaldo-extra-time-2017': highlights('uefachampionsleague/video/highlights/0250-0c5117b36348-b9f7027afde9-1000--ronaldo-hat-trick-seals-madrid-bayern-clash'),
  'suarez-marquinhos-2017': highlights('uefachampionsleague/video/highlights/0253-0d7af2b986aa-f819ec684f65-1000--2017-highlights-barcelona-6-1-paris'),
  'ramos-milan-2016': highlights('uefachampionsleague/history/video/0250-0c5114363364-f9623e5b9cf3-1000--2016-final-highlights-real-madrid-1-1-atletico-5-3-pens'),
  'santana-winner-2013': {
    coverage: 'highlights',
    videos: [['BVB TV · Highlights', 'https://tv.bvb.de/de/videos/2012-2013/champions-league/viertelfinale-rueck/highlight--borussia-dortmund---fc-m--laga/']],
    followUp: 'https://www.uefa.com/uefachampionsleague/match/2009606--dortmund-vs-malaga/',
  },
  'pepe-alves-2011': barca('836340/real-madrid-0--fc-barcelona-2-champions-league-2010-11'),
  'van-persie-whistle-2011': barca('835911/fc-barcelona-3-arsenal-1-champions-league-2010-11'),
  'motta-busquets-2010': { videos: [], followUp: 'https://www.inter.it/en/news/2020-04-28-10-unforgettable-moments-from-barcelona-inter' },
  'pique-anelka-2009': barca('836049'),
  'garcia-anfield-2005': { videos: [], followUp: 'https://www.uefa.com/uefachampionsleague/news/01a9-0ea7b3b80a98-7d3bd7a4260b-1000--garcia-leads-liverpool-to-turkey/' },
  'di-maria-final-2022': worldCup('Ar2sZ_9GHkie8SDq2Mt4gg'),
  'alvarez-livakovic-2022': worldCup('CVtsakZgQEu0vHj8A8mcUw'),
  'mitoma-byline-2022': { videos: [['FIFA · 51st-minute goal', 'https://www.fifa.com/en/watch/c_eO4oo9k0KkMR0089vUTQ']] },
  'gimenez-fall-2022': { coverage: 'highlights', videos: [['FOX Sports · Match highlights', 'https://www.foxsports.com/watch/play-60e8d3301001519']] },
  'lautaro-shoulder-2022': worldCup('UFVyzb1h30-IZZjQy3ALJg'),
  'estrada-keeper-2022': {
    coverage: 'highlights',
    videos: [['FOX Sports · Match highlights', 'https://www.foxsports.com/watch/play-60a5ea46700004b']],
    followUp: 'https://www.tsn.ca/fifa-world-cup/enner-valencia-ecuador-qatar-fifa-2022-world-cup-19.46148',
    focus: 'The keeper gets a touch first. At Torres’s header, compare the runner with Hassan and count the deeper defender. The reconstruction ends before the cross.',
  },
  'perisic-final-2018': worldCup('3BQrtPUrkXSPDs5n6jgbUG'),
  'ronaldo-elbow-2018': worldCup('2r45qs4WoOcw20veCAtoRH'),
  'mitrovic-hold-2018': worldCup('2o6dpqzD6DB68aJexQWI2X'),
  'risdon-slide-2018': worldCup('6Rwou2HUOddMsgnmxEn3tj'),
  'robben-marquez-2014': worldCup('2R8bsawtrQG69Lie1RDtNT'),
  'fred-lovren-2014': worldCup('QdexO1rtBz0u2ukyu4QqQ'),
  'de-jong-boot-2010': worldCup('7EHrmMBlG7zt4ycAYCVy4d'),
  'suarez-line-2010': worldCup('3vSK8QhIxaWtnB3oWTCEiG'),
  'tevez-opener-2010': worldCup('3ldqlORpRyqL9j934Gnezz'),
  'lampard-bounce-2010': worldCup('3VadazjTTsWmlBs5hUcfZt'),
  'zidane-final-2006': worldCup('7on10qPcnyLajDDU3ntg6y'),
  'maradona-opener-1986': worldCup('3bUm07OzhBQZhJyv7bRYZD'),
  'hurst-wembley-1966': worldCup('41NJZmgcHzCSyj8jxmeTCX'),
  'devic-clearance-2012': { videos: [], followUp: 'https://www.uefa.com/uefaeuro/history/news/0253-0d7e24d80662-939cfe32e008-1000--rooney-to-the-rescue-as-ukraine-fall-short/' },
  'kane-dumfries-2024': highlights('uefaeuro/history/video/028f-1b63484fcb9f-c9b3e3acefd4-1000--semi-final-highlights-netherlands-1-2-england'),
  'cucurella-musiala-2024': highlights('uefaeuro/history/video/028f-1b6359249ef1-83c2ddda3885-1000--euro-2024-highlights-spain-2-1-germany-aet'),
  'jota-extra-time-2024': highlights('uefaeuro/history/video/028f-1b6385ff9c68-fa4e9939f37b-1000--highlights-portugal-0-0-slovenia-aet'),
  'delaney-toe-2024': germanyDenmark,
  'andersen-cross-2024': germanyDenmark,
  'barak-second-yellow-2024': highlights('uefaeuro/history/video/028f-1b635c4a32b9-5d44357bd1f3-1000--highlights-czechia-1-2-turkiye'),
  'frattesi-block-2024': highlights('uefaeuro/history/video/028f-1b635eed5a57-9227f62c68bb-1000--highlights-croatia-1-1-italy'),
  'armstrong-orban-2024': highlights('uefaeuro/history/video/028f-1b637f239cf9-40c8324c9d3e-1000--highlights-scotland-0-1-hungary'),
  'dumfries-sightline-2024': highlights('uefaeuro/history/video/028f-1b638a021405-d8202b6a3db6-1000--highlights-netherlands-0-0-france'),
  'openda-control-2024': highlights('uefaeuro/history/video/028f-1b638ebafe8a-8aab604bacc1-1000--highlights-belgium-0-1-slovakia'),
  'porteous-tackle-2024': highlights('uefaeuro/history/video/028f-1b6387264ba0-bb252ae3ab7b-1000--highlights-germany-5-1-scotland'),
  'sterling-maehle-2021': highlights('uefaeuro/history/video/026b-12bf84e7255e-63a6b7c18fee-1000--euro-2020-highlights-england-2-1-denmark'),
  'danielson-follow-through-2021': highlights('uefaeuro/history/video/026b-12bf18c897e7-d870c06829a5-1000--highlights-sweden-1-2-ukraine'),
  'de-ligt-break-2021': highlights('uefaeuro/history/video/026b-12bf3fdbe033-85b50252faf8-1000--highlights-netherlands-0-2-czech-republic'),
  'arnautovic-header-2021': highlights('uefaeuro/history/video/026b-12bf435c5b8c-755b1e76deb2-1000--highlights-italy-2-1-austria'),
  'lloris-punch-2021': highlights('uefaeuro/history/video/026b-12cba48c79d6-1d6ee148a997-1000--euro-2020-highlights-portugal-2-2-france'),
  'schweinsteiger-arm-2016': highlights('uefaeuro/history/video/0253-0d7ad85698d3-1ce45d5c0ba9-1000--euro-2016-highlights-germany-0-2-france'),
  'campbell-header-2004': highlights('uefaeuro/history/video/0253-0d7ace364121-9a35704fa322-1000--euro-2004-quarter-final-highlights-portugal-v-england'),
};

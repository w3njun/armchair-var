export interface IncidentStill {
  kind: 'VAR frame' | 'Press graphic' | 'Replay frame' | 'Match photo';
  publisher: string;
  context?: 'Build-up' | 'After the incident' | 'Finish';
  focus?: [detail: string, xPercent: number, yPercent: number];
  credit?: string;
  caption: string;
  source: string;
}

export const matchStills: Partial<Record<string, IncidentStill>> = {
  'rashford-run-2023': {
    focus: ['ball', 40, 65],
    kind: 'Replay frame', publisher: 'Sky Sports',
    caption: 'Fernandes approaches the ball alongside Rashford.',
    source: 'https://www.skysports.com/football/news/11679/12787973/ref-watch-should-bruno-fernandes-goal-have-stood-against-manchester-city-dermot-gallaghers-verdict',
  },
  'spurs-liverpool-2023': {
    focus: ['line', 25, 66],
    kind: 'VAR frame', publisher: 'Sky Sports',
    caption: 'Díaz and the Spurs line as Salah plays him through.',
    source: 'https://www.skysports.com/football/news/12975648/var-audio-released-from-liverpools-disallowed-goal-by-luis-diaz-in-defeat-at-spurs',
  },
  'arsenal-united-2023': {
    focus: ['line', 65, 43],
    kind: 'VAR frame', publisher: 'Sky Sports',
    caption: 'Garnacho’s run at the instant of Casemiro’s pass.',
    source: 'https://www.skysports.com/football/news/11095/12954752/ref-watch-all-arsenal-vs-man-utd-calls-dissected-by-dermot-gallagher',
  },
  'everton-liverpool-2020': {
    focus: ['line', 46, 42],
    kind: 'VAR frame', publisher: 'Sky Sports',
    caption: 'Mané’s shoulder against Everton’s line before Henderson’s finish.',
    source: 'https://www.skysports.com/football/news/12106220/everton-2-2-liverpool-jordan-henderson-denied-dramatic-last-gasp-winner-by-var-offside-call-in-pulsating-derby',
  },
  'united-arsenal-2019': {
    focus: ['line', 75, 63],
    kind: 'Press graphic', publisher: 'Daily Cannon', credit: 'Daily Mail',
    caption: 'Aubameyang and Maguire marked at the moment Saka passes.',
    source: 'https://dailycannon.com/2019/10/aubameyang-was-3-3-metres-onside-against-manchester-united/',
  },
  'coventry-united-2024': {
    focus: ['line', 51, 29],
    kind: 'VAR frame', publisher: 'GOAL', credit: 'DAZN',
    caption: 'Wright and Wan-Bissaka before the cross to Torp.',
    source: 'https://www.goal.com/en/lists/usmnt-haji-wright-coventry-mark-robins-fa-cup/blt1c17c2941620c0ba',
  },
  'gyokeres-arm-2026': {
    focus: ['arms', 32, 53],
    kind: 'Match photo', publisher: 'Premier League', credit: 'Reuters',
    caption: 'Gyökeres brings both forearms across his chest as the ball arrives.',
    source: 'https://www.premierleague.com/en/news/4772129',
  },
  'doku-high-boot-2024': {
    focus: ['boot', 54, 46],
    kind: 'Replay frame', publisher: 'Sky Sports',
    caption: 'Doku’s raised boot meets Mac Allister at chest height.',
    source: 'https://www.skysports.com/football/news/11095/13098484/liverpool-penalty-claim-vs-man-city-why-did-var-say-jeremy-doku-and-alexis-mac-allister-both-come-in-high',
  },
  'willock-byline-2023': {
    focus: ['byline', 8, 66],
    kind: 'VAR frame', publisher: 'Sky Sports',
    caption: 'Willock reaches for the ball beside the corner flag.',
    source: 'https://www.skysports.com/football/news/11095/13001879/ref-watch-anthony-gordons-goal-for-newcastle-against-arsenal-should-have-been-ruled-out-for-joelinton-push-says-dermot-gallagher',
  },
  'romero-corner-2022': {
    focus: ['contact', 50, 39],
    kind: 'Replay frame', publisher: 'Sky Sports',
    caption: 'Romero’s hand in Cucurella’s hair during the corner.',
    source: 'https://www.skysports.com/football/news/12676049/mike-dean-admits-he-made-wrong-decision-as-var-over-cristian-romeros-hair-pull-on-marc-cucurella-in-chelsea-vs-tottenham',
  },
  'araujo-barcola-2024': {
    context: 'Build-up',
    kind: 'Match photo', publisher: 'GOAL', credit: 'Getty Images',
    caption: 'Araújo and Barcola race towards the Barcelona box.',
    source: 'https://www.goal.com/en-us/lists/knew-make-mistake-psg-bradley-barcola-ronald-araujo-red-card-barcelona-implosion-champions-league/blt95d313fc6fc139f4',
  },
  'de-jong-boot-2010': {
    kind: 'Match photo', publisher: 'Sky Sports',
    caption: 'De Jong’s raised boot catches Alonso in the chest.',
    source: 'https://www.skysports.com/football/news/12024/6258110/alonso-hits-out-at-de-jong',
  },
  'mitoma-byline-2022': {
    focus: ['byline', 67, 85],
    kind: 'Match photo', publisher: 'Sky Sports',
    caption: 'Mitoma reaches Dōan’s cross at the byline.',
    source: 'https://www.skysports.com/football/news/12757077/world-cup-2022-japan-2-1-spain-ao-tanakas-controversial-goal-stuns-luis-enriques-side-but-both-sides-advance',
  },
  'campbell-header-2004': {
    kind: 'Match photo', publisher: 'The Guardian',
    caption: 'Campbell, Terry and Ricardo contest the rebound at the post.',
    source: 'https://www.theguardian.com/football/2004/jun/25/euro2004.sport18',
  },
  'kimpembe-turn-2019': {
    kind: 'Match photo', publisher: 'Sky Sports',
    caption: 'Kimpembe turns away from Dalot’s shot with his arm raised.',
    source: 'https://www.skysports.com/football/news/11667/11658504/uefa-explain-manchester-united-var-penalty-decision-in-win-over-psg',
  },
  'kovacic-rice-2023': {
    kind: 'Press graphic', publisher: 'SPORTbible',
    caption: 'Kovačić slides in on Rice after his earlier booking.',
    source: 'https://www.sportbible.com/football/football-news/arsenal/arsenal-man-city-kovacic-odegaard-rice-yellow-card-172804-20231008',
  },
  'onana-wolves-2023': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Robbie Jay Barratt/AMA/Getty',
    caption: 'Onana collides with Kalajdžić as the cross goes beyond them.',
    source: 'https://www.theguardian.com/football/2023/aug/14/wolves-gary-oneil-perplexed-by-non-award-of-penalty-at-manchester-united',
  },
  'norgaard-assist-2023': {
    kind: 'VAR frame', publisher: 'Sky Sports',
    caption: 'Arsenal’s line as Brentford head the ball back across goal.',
    source: 'https://www.skysports.com/football/news/12809211/var-did-not-fully-investigate-disputed-brentford-equaliser-in-1-1-draw-at-arsenal',
  },
  'estupinan-line-2023': {
    focus: ['line', 48, 39],
    kind: 'VAR frame', publisher: 'Sky Sports',
    caption: 'The original VAR lines. The review used the wrong Palace defender.',
    source: 'https://www.skysports.com/football/news/11095/12806188/crystal-palace-1-1-brighton-robert-sanchez-howler-costs-dominant-visitors-win-at-selhurst-park',
  },
  'rodri-arm-2022': {
    kind: 'Replay frame', publisher: 'Sky Sports',
    caption: 'The ball bounces towards Rodri’s upper arm.',
    source: 'https://www.skysports.com/football/news/12553889/ref-watch-dermot-gallagher-gives-verdict-on-the-controversial-penalty-appeal-for-handball-by-rodri-vs-everton',
  },
  'maupay-whistle-2020': {
    context: 'Build-up',
    kind: 'Match photo', publisher: 'Sky Sports',
    caption: 'Maguire heads towards Maupay’s raised hand just before full time.',
    source: 'https://www.skysports.com/football/news/11667/12082485/manchester-united-penalty-drama-why-bruno-fernandes-goal-after-final-whistle-stood',
  },
  'nyland-goal-line-2020': {
    focus: ['post', 54, 49],
    kind: 'Replay frame', publisher: 'Sky Sports',
    caption: 'Nyland holds the ball against the post as he falls back.',
    source: 'https://www.skysports.com/football/news/12037776/bournemouth-to-discuss-claim-against-hawk-eye-for-ghost-goal-during-aston-villa-vs-sheffield-united',
  },
  'lundstram-toe-2019': {
    focus: ['line', 44, 22],
    kind: 'VAR frame', publisher: 'CaughtOffside',
    caption: 'The line through the Sheffield United attack before McGoldrick’s finish.',
    source: 'https://www.caughtoffside.com/2019/11/09/video-var-disallows-sheffield-goal-vs-tottenham-because-of-offside-toe/',
  },
  'lamela-contact-2018': {
    kind: 'Match photo', publisher: 'This Is Anfield', credit: 'David Rawcliffe/Propaganda',
    caption: 'Van Dijk swings a boot as Lamela steps in front of him.',
    source: 'https://www.thisisanfield.com/2018/02/virgil-van-dijk-accuses-harry-kane-diving-criticises-erik-lamela-penalty-call/',
  },
  'gabriel-costa-2015': {
    context: 'Build-up',
    kind: 'Match photo', publisher: 'Sky Sports',
    caption: 'Gabriel and Costa face each other during the confrontation.',
    source: 'https://www.skysports.com/football/news/20876/10000751/chelseas-diego-costa-and-arsenals-gabriel-charged-by-fa',
  },
  'tchouameni-arm-2025': {
    kind: 'Replay frame', publisher: 'Marca',
    caption: 'Tchouaméni turns as the ball strikes his arm.',
    source: 'https://www.marca.com/radio/2025/05/11/perez-burrull-mano-tchouameni-penalti-vertical-cerca-remate.html',
  },
  'bellingham-words-2025': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Ander Gillenea/AFP/Getty',
    caption: 'Bellingham reacts to the referee’s decision at Osasuna.',
    source: 'https://www.theguardian.com/football/2025/feb/15/european-football-real-madrid-osasuna-jude-bellingham-red-card',
  },
  'yamal-flick-2024': {
    context: 'After the incident',
    kind: 'Replay frame', publisher: 'Crónica Global',
    caption: 'Lunin reaches back towards the post after Yamal’s flick.',
    source: 'https://cronicaglobal.elespanol.com/culemania/culemaniacos/20240427/el-descubre-verdad-el-fantasma-lamine-yamal/850914912_0.html',
  },
  'vinicius-shoulder-2024': {
    context: 'Build-up',
    kind: 'Match photo', publisher: 'El Independiente',
    caption: 'The cross approaches Vinícius with the defender alongside him.',
    source: 'https://www.elindependiente.com/deportes/2024/01/22/hombro-o-mano-de-vinicius-que-dice-el-reglamento-sobre-estas-jugadas/',
  },
  'lopy-break-2024': {
    kind: 'Replay frame', publisher: 'Marca',
    caption: 'The raised arm as Lopy and Bellingham compete for the ball.',
    source: 'https://www.marca.com/futbol/primera-division/2024/01/22/65aead74e2704eae028b456c.html',
  },
  'raphinha-elbow-2023': {
    focus: ['contact', 58, 49],
    kind: 'Press graphic', publisher: 'La Prensa',
    caption: 'Raphinha and Álvarez clash off the ball.',
    source: 'https://www.laprensa.hn/deportes/raphinha-getafe-barcelona-la-liga-espana-expulsion-roja-EL14864312',
  },
  'garcia-rodrygo-2022': {
    focus: ['boots', 23, 63],
    kind: 'VAR frame', publisher: 'Marca',
    caption: 'García steps across Rodrygo as he cuts inside.',
    source: 'https://www.marca.com/radio/2022/10/16/634c2c9622601d39638b45ab.html',
  },
  'militao-two-boxes-2021': {
    kind: 'Replay frame', publisher: 'Marca',
    caption: 'Militão rises with his arm extended at the Sevilla corner.',
    source: 'https://www.marca.com/radio/2021/05/09/6098487eca4741d6198b45d9.html',
  },
  'felipe-derby-2021': {
    kind: 'Replay frame', publisher: 'GOAL',
    caption: 'Felipe’s arm as the delivery drops into the area.',
    source: 'https://www.goal.com/es/noticias/la-polemica-del-atletico-vs-real-madrid-de-laliga-penalti-no/1ol66c0fidql11uptlegz5lsp9',
  },
  'lenglet-shirt-2020': {
    kind: 'Replay frame', publisher: 'El Mundo',
    caption: 'Lenglet reaches for Ramos’s shirt in the box.',
    source: 'https://www.elmundo.es/deportes/futbol/primera-division/2020/10/24/5f944a41fc6c831b3e8b462e.html',
  },
  'mendy-bale-2019': {
    focus: ['line', 34, 17],
    kind: 'VAR frame', publisher: 'El Español',
    caption: 'Mendy’s position before crossing for Bale.',
    source: 'https://www.elespanol.com/elbernabeu/real-madrid/futbol/20191218/gol-anulado-bale-justo-juego-ferland-mendy/452955771_0.html',
  },
  'roberto-marcelo-2018': {
    kind: 'Replay frame', publisher: 'El Español',
    caption: 'Roberto lashes out as Marcelo runs alongside him.',
    source: 'https://www.elespanol.com/elbernabeu/real-madrid/futbol/20180506/sergi-roberto-expulsado-clasico-agresion-marcelo/305220182_0.html',
  },
  'suarez-varane-2018': {
    kind: 'Match photo', publisher: 'El Español', credit: 'Manu Laya',
    caption: 'Suárez and Varane compete for the ball before Messi’s finish.',
    source: 'https://www.elespanol.com/elbernabeu/real-madrid/futbol/20180507/hernandez-avisado-falta-suarez/305470627_0.html',
  },
  'messi-neto-2017': {
    kind: 'Replay frame', publisher: 'Daily Express',
    caption: 'Neto reaches back after the ball slips through his gloves.',
    source: 'https://www.express.co.uk/sport/football/884687/Barcelona-news-Lionel-Messi-ghost-goal-Jordi-Alba-Valencia',
  },
  'messi-title-2014': {
    context: 'Finish',
    kind: 'Replay frame', publisher: 'ABC',
    caption: 'Messi’s finish as the flag goes up in the title decider.',
    source: 'https://www.abc.es/deportes/futbol/20140517/abci-polemica-anulado-barcelona-201405171928.html',
  },
  'alvarez-slip-2025': {
    focus: ['boots', 51, 79],
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Dennis Agyeman/AFP7/Shutterstock',
    caption: 'Álvarez plants his foot and slips as he strikes the shootout kick.',
    source: 'https://www.theguardian.com/football/2025/mar/13/uefa-to-ask-for-review-of-double-touch-rule-on-penalties-after-alvarez-incident',
  },
  'mazraoui-flag-2024': {
    kind: 'Press graphic', publisher: 'SPORTbible',
    caption: 'Two views of the Bayern attack as the flag goes up.',
    source: 'https://www.sportbible.com/football/football-news/champions-league/real-madrid-bayern-munich-offside-matthijs-de-ligt-937205-20240509',
  },
  'livramento-deflection-2023': {
    kind: 'Match photo', publisher: 'BBC Sport',
    caption: 'Livramento blocks the cross as it comes off his chest.',
    source: 'https://www.bbc.com/sport/football/67562308',
  },
  'benzema-loose-ball-2022': {
    kind: 'Press graphic', publisher: 'TyC Sports',
    caption: 'Benzema’s position as the ball breaks loose in the Liverpool area.',
    source: 'https://tycsports.com/champions-league/final-uefa-champions-league-2022-real-madrid-benzema-gol-anulado-id438637.html',
  },
  'sissoko-cross-2019': {
    focus: ['arm', 31, 29],
    kind: 'Replay frame', publisher: 'El Español',
    caption: 'Mané’s cross reaches Sissoko’s outstretched arm in the first minute.',
    source: 'https://www.elespanol.com/deportes/futbol/20190601/polemico-penalti-favor-liverpool-mano-sissoko/402960294_0.html',
  },
  'aguero-sterling-2019': {
    focus: ['line', 21, 43],
    kind: 'Replay frame', publisher: 'The Guardian', credit: 'BT Sport',
    caption: 'Agüero’s position when the back pass clips Bernardo Silva.',
    source: 'https://www.theguardian.com/football/2019/apr/17/pep-guardiola-var-lorente-champions-league-spurs-manchester-city',
  },
  'llorente-corner-2019': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Mark Cosgrove/News Images',
    caption: 'The ball travels towards goal after the corner reaches Llorente.',
    source: 'https://www.theguardian.com/football/2019/apr/17/manchester-city-tottenham-hotspur-champions-league-quarter-final-second-leg-match-report',
  },
  'benatia-vazquez-2018': {
    kind: 'Match photo', publisher: 'Sports Illustrated',
    caption: 'Benatia stretches around Vázquez in front of the Juventus goal.',
    source: 'https://www.si.com/soccer/2018/04/13/football-contact-sport-mehdi-benatia-angry-despite-conceding-he-pushed-lucas-vazquez',
  },
  'ronaldo-extra-time-2017': {
    focus: ['line', 54, 37],
    kind: 'Press graphic', publisher: 'Daily Mail', credit: 'BT Sport',
    caption: 'Ronaldo and the Bayern back line at Ramos’s pass in extra time.',
    source: 'https://www.dailymail.co.uk/sport/football/article-4423032/Were-Cristiano-Ronaldo-s-goals-v-Bayern-Munich-offside.html',
  },
  'suarez-marquinhos-2017': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Jean Catuffe/Getty',
    caption: 'Suárez falls in front of Marquinhos as Trapp catches the ball.',
    source: 'https://www.theguardian.com/football/2017/mar/09/luis-suarez-dive-barcelona-cheating-psg',
  },
  'ramos-milan-2016': {
    context: 'Finish',
    kind: 'Replay frame', publisher: 'detikSport',
    caption: 'The view behind the goal as Ramos meets the flick-on.',
    source: 'https://sport.detik.com/sepakbola/uefa/d-5015411/wasiti-final-liga-champions-2016-clattenburg-gol-sergio-ramos-offside',
  },
  'santana-winner-2013': {
    context: 'Build-up',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Lars Baron/Bongarts/Getty',
    caption: 'Santana is poised by the post while the keeper is down.',
    source: 'https://www.theguardian.com/football/2013/apr/09/borussia-dortmund-malaga-live-mbm-report',
  },
  'pepe-alves-2011': {
    kind: 'Replay frame', publisher: 'Soccer Blogger',
    caption: 'The boots of Pepe and Alves as they contest the ball.',
    source: 'https://www.soccer-blogger.com/2011/04/27/video-pepe-red-card-vs-barcelona-champions-league-2011-real-madrid/',
  },
  'van-persie-whistle-2011': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Carl Recine/Action Images',
    caption: 'Van Persie shoots after the whistle at Camp Nou.',
    source: 'https://www.theguardian.com/football/gallery/2011/mar/08/arsenal-barcelona-photographs-champions-league',
  },
  'motta-busquets-2010': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Lluis Gene/AFP/Getty',
    caption: 'Motta’s arm comes across Busquets as he shields possession.',
    source: 'https://www.theguardian.com/football/gallery/2010/apr/28/barcelona-inter-champions-league-semi',
  },
  'pique-anelka-2009': {
    kind: 'Press graphic', publisher: 'SPORTbible',
    caption: 'The ball reaches Piqué’s outstretched hand after Anelka’s flick.',
    source: 'https://www.sportbible.com/football/chelsea-barcelona-referee-2009-965487-20230506',
  },
  'garcia-anfield-2005': {
    kind: 'Match photo', publisher: 'Sky Sports',
    caption: 'García watches as Gallas tries to clear the ball at Anfield.',
    source: 'https://www.skysports.com/football/news/11662/9839780/chelsea-v-liverpool-classic-matches-including-ghost-goals-and-slips',
  },
  'di-maria-final-2022': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Tom Jenkins',
    caption: 'Dembélé follows Di María into the box as he goes down.',
    source: 'https://www.theguardian.com/football/gallery/2022/dec/18/world-cup-final-2022-argentina-win-thriller-against-france-in-pictures',
  },
  'alvarez-livakovic-2022': {
    context: 'Build-up',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Tom Jenkins',
    caption: 'Álvarez lifts the ball past the keeper just before they collide.',
    source: 'https://www.theguardian.com/football/live/2022/dec/13/argentina-v-croatia-world-cup-2022-semi-final-live-score-updates',
  },
  'gimenez-fall-2022': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Lars Baron/Getty',
    caption: 'Giménez slides across Fernandes with one hand behind him.',
    source: 'https://www.theguardian.com/football/live/2022/nov/28/portugal-v-uruguay-world-cup-2022-live',
  },
  'lautaro-shoulder-2022': {
    kind: 'Press graphic', publisher: 'SPORTbible',
    caption: 'A press comparison of Martínez and the Saudi back line. The choice of defender is disputed.',
    source: 'https://www.sportbible.com/football/lautaro-martinez-var-argentina-vs-saudi-arabia-offside-20221122',
  },
  'estrada-keeper-2022': {
    context: 'Build-up',
    kind: 'Replay frame', publisher: 'SPORTbible',
    caption: 'Al-Sheeb in blue challenges Torres for the free kick. The goal is on the left.',
    focus: ['aerial duel', 38, 24],
    source: 'https://www.sportbible.com/football/world-cup-qatar-ecuador-20221120',
  },
  'robben-marquez-2014': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Themba Hadebe/AP',
    caption: 'Robben goes down between defenders in stoppage time.',
    source: 'https://www.theguardian.com/football/gallery/2014/jun/29/world-cup-2014-holland-mexico-pictures-gallery',
  },
  'fred-lovren-2014': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Tom Jenkins',
    caption: 'Fred falls in front of Lovren as the Croatian defenders appeal.',
    source: 'https://www.theguardian.com/football/gallery/2014/jun/12/world-cup-2014-brazil-croatia-in-pictures',
  },
  'suarez-line-2010': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Yasuyoshi Chiba/AFP/Getty',
    caption: 'Suárez reaches up on the line with both hands as the header arrives.',
    source: 'https://www.theguardian.com/football/2022/dec/01/im-not-sorry-luis-suarez-back-in-eye-of-the-storm-for-ghana-rematch',
  },
  'tevez-opener-2010': {
    context: 'Finish',
    kind: 'Match photo', publisher: 'The Guardian',
    caption: 'Tévez heads Messi’s chip beyond the advancing keeper.',
    source: 'https://www.theguardian.com/football/gallery/2010/jun/28/world-cup-2010-argentina-mexico',
  },
  'lampard-bounce-2010': {
    focus: ['ball', 90, 90],
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Eddie Keogh/Reuters',
    caption: 'Lampard’s shot bounces behind Neuer after striking the bar.',
    source: 'https://www.theguardian.com/football/2010/jun/28/world-cup-2010-welsh-fa-fifa-technology',
  },
  'zidane-final-2006': {
    kind: 'Replay frame', publisher: 'FOX Sports',
    caption: 'The moment of contact with Materazzi’s chest in extra time.',
    source: 'https://www.foxsports.com/stories/soccer/world-cups-101-most-memorable-moments-zidane-headbutts-materazzi',
  },
  'maradona-opener-1986': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Popperfoto',
    caption: 'Maradona reaches above Shilton with his left hand.',
    source: 'https://www.theguardian.com/football/2020/apr/26/world-cup-questions-were-england-robbed-by-argentina-at-mexico-86',
  },
  'hurst-wembley-1966': {
    kind: 'Press graphic', publisher: 'University of Oxford', credit: 'Reid & Zisserman',
    caption: 'Two annotated views of the bounce from the 1966 World Cup final.',
    source: 'https://www.robots.ox.ac.uk/~ian/wc66.html',
  },
  'kane-dumfries-2024': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Tom Jenkins',
    caption: 'Dumfries and Kane make contact just after the shot.',
    source: 'https://www.theguardian.com/football/article/2024/jul/11/var-breaks-football-ronald-koeman-euro-2024-semi-final-netherlands-england',
  },
  'cucurella-musiala-2024': {
    kind: 'Match photo', publisher: 'SPORTbible', credit: 'Getty Images',
    caption: 'Musiala’s shot hits Cucurella’s hand in extra time.',
    source: 'https://www.sportbible.com/football/football-news/euro-2024-uefa-spain-germany-cucurella-handball-496246-20240707',
  },
  'delaney-toe-2024': {
    focus: ['boots', 54, 78],
    kind: 'VAR frame', publisher: 'BBC Sport', credit: 'UEFA',
    caption: 'The semi-automated offside graphic isolates Delaney’s leading boot.',
    source: 'https://www.bbc.com/sport/football/articles/cy943e4wyj2o',
  },
  'armstrong-orban-2024': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Lee Smith/Reuters',
    caption: 'Armstrong gets across Orbán as they chase the ball.',
    source: 'https://www.theguardian.com/football/live/2024/jun/23/scotland-hungary-euro-2024-live',
  },
  'dumfries-sightline-2024': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Antonio Calanni/AP',
    caption: 'Simons strikes with Dumfries next to Maignan in the goalmouth.',
    source: 'https://www.theguardian.com/football/article/2024/jun/21/netherlands-denied-victory-over-france-after-xavi-simons-goal-ruled-out',
  },
  'openda-control-2024': {
    focus: ['hand', 39, 75],
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Lee Smith/Reuters',
    caption: 'The ball brushes Openda’s hand as he controls the pass.',
    source: 'https://www.theguardian.com/football/article/2024/jun/17/belgium-slovakia-reaction-var-domenico-tedesco-lukaku',
  },
  'sterling-maehle-2021': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Laurence Griffiths/AFP/Getty',
    caption: 'Sterling falls between defenders during extra time.',
    source: 'https://www.theguardian.com/football/gallery/2021/jul/08/england-beat-denmark-at-wembley-to-reach-euro-2020-final-in-pictures',
  },
  'danielson-follow-through-2021': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Lee Smith/Reuters',
    caption: 'Danielson’s follow-through reaches Besyedin’s leg.',
    source: 'https://www.theguardian.com/football/live/2021/jun/29/sweden-v-ukraine-euro-2020-last-16-live-score-updates',
  },
  'arnautovic-header-2021': {
    context: 'Finish',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Shaun Botterill/UEFA/Getty',
    caption: 'Arnautović heads past Donnarumma at the far post.',
    source: 'https://www.theguardian.com/football/live/2021/jun/26/italy-v-austria-euro-2020-last-16-live-updates?page=with%3Ablock-60d78efc8f083905e9de4781',
  },
  'lloris-punch-2021': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Darko Bandić/Pool/Reuters',
    caption: 'Lloris reaches for the ball and catches Danilo in the face.',
    source: 'https://www.theguardian.com/football/live/2021/jun/23/portugal-v-france-euro-2020-live-score-updates?page=with%3Ablock-60d38c378f085935857e1247',
  },
  'schweinsteiger-arm-2016': {
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Alexander Hassenstein/Getty',
    caption: 'Schweinsteiger’s raised hand as Evra challenges in the air.',
    source: 'https://www.theguardian.com/football/2016/jul/08/bastian-schweinsteiger-handball-intentional-germany-france-penalty',
  },
  'devic-clearance-2012': {
    context: 'After the incident',
    kind: 'Match photo', publisher: 'The Guardian', credit: 'Vadim Ghirda/AP',
    caption: 'The ball rises away from the line after Terry’s clearance.',
    source: 'https://www.theguardian.com/football/2012/jun/19/england-ukraine-euro-2012-live',
  },
};

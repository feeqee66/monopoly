// Two original boards. Both are networks of places, not a loop: you roll, then choose a route.
// kinds: c = place you can own, p = port you can own, e = event, t = toll house (tax), s = storm
const E_REG = [
  ['Aurora Crown', '#8fd0d8'], ['Monsoon Coast', '#e4572e'], ['Lantern Straits', '#d9a02b'], ['Eastern Lights', '#c94a6a'],
  ['Southern Reef', '#e88a3a'], ['Silk Gate', '#3fa58f'], ['Old Rivers', '#7f8ed0'], ['Sahara Gate', '#c9b24a'],
  ['Baobab Shore', '#6fa84a'], ['Condor South', '#a86fc4'], ['Copper Gulf', '#cf7f6a'], ['Iron Lakes', '#5b9bd5'],
];
// id, name, region, price, lat, lon, building style
const E_CITY = [
  ['mum','Mumbai',1,200,19.08,72.88,'gate'],['del','Delhi',1,190,28.61,77.21,'dome'],['kol','Kolkata',1,170,22.57,88.36,'dome'],['cmb','Colombo',1,160,6.93,79.86,'stupa'],
  ['bkk','Bangkok',2,150,13.76,100.5,'stupa'],['sin','Singapore',2,180,1.35,103.82,'tower'],['jkt','Jakarta',2,130,-6.2,106.82,'roof'],['mnl','Manila',2,130,14.6,120.98,'roof'],
  ['tyo','Tokyo',3,320,35.68,139.69,'pagoda'],['sel','Seoul',3,280,37.57,126.98,'pagoda'],['sha','Shanghai',3,300,31.23,121.47,'tower'],['hkg','Hong Kong',3,280,22.32,114.17,'tower'],
  ['syd','Sydney',4,220,-33.87,151.21,'sail'],['akl','Auckland',4,180,-36.85,174.76,'needle'],['per','Perth',4,180,-31.95,115.86,'mill'],
  ['dxb','Dubai',5,260,25.2,55.27,'needle'],['ist','Istanbul',5,240,41.01,28.98,'minaret'],['skd','Samarkand',5,200,39.65,66.96,'dome'],
  ['lon','London',6,360,51.51,-0.13,'clock'],['par','Paris',6,350,48.86,2.35,'needle'],['rom','Rome',6,320,41.9,12.5,'arch'],['sto','Stockholm',6,300,59.33,18.07,'spire'],
  ['cai','Cairo',7,140,30.04,31.24,'pyramid'],['mar','Marrakesh',7,110,31.63,-7.99,'minaret'],['lag','Lagos',7,120,6.52,3.38,'roof'],
  ['nbo','Nairobi',8,100,-1.29,36.82,'roof'],['cpt','Cape Town',8,120,-33.92,18.42,'mill'],['tnr','Antananarivo',8,80,-18.88,47.51,'roof'],
  ['rio','Rio de Janeiro',9,220,-22.91,-43.17,'arch'],['bue','Buenos Aires',9,200,-34.6,-58.38,'clock'],['lim','Lima',9,180,-12.05,-77.04,'pyramid'],
  ['mex','Mexico City',10,160,19.43,-99.13,'pyramid'],['hav','Havana',10,140,23.11,-82.37,'dome'],['bog','Bogotá',10,140,4.71,-74.07,'spire'],
  ['nyc','New York',11,400,40.71,-74.01,'tower'],['tor','Toronto',11,340,43.65,-79.38,'needle'],['sfo','San Francisco',11,360,37.77,-122.42,'gate'],
  ['rkv','Reykjavík',0,80,64.15,-21.94,'spire'],['goh','Nuuk',0,60,64.18,-51.69,'roof'],['anc','Anchorage',0,70,61.22,-149.9,'mill'],
];
const E_PORT = [['hnl','Honolulu Skyport',21.31,-157.86],['azo','Azores Skyport',37.74,-25.67],['nov','Novosibirsk Skyport',55.03,82.92],['mru','Mauritius Skyport',-20.16,57.5],['eas','Rapa Nui Skyport',-27.11,-109.35],['vvo','Vladivostok Skyport',43.12,131.89]];
const E_OTH = [['fij','Fiji Tides','e',-17.7,178.06],['gal','Galápagos','e',-0.74,-90.3],['lha','Lhasa Heights','e',29.65,91.1],['tro','Tromsø Lights','e',69.65,18.96],['hel','Saint Helena','e',-15.95,-5.7],['nol','New Orleans','e',29.95,-90.07],['dar','Darwin Shallows','e',-12.46,130.84],
  ['pan','Panama Locks','t',8.98,-79.52],['ade','Aden Customs','t',12.79,45.02],
  ['ush','Cape Horn Gales','s',-54.8,-68.3],['ber','Bermuda Squall','s',32.3,-64.78],['ker','Kerguelen Storm','s',-49.35,70.22]];
const E_EDGE = `lon-par lon-rkv lon-sto lon-azo par-rom par-mar rom-ist rom-cai sto-tro sto-nov sto-ist tro-rkv rkv-goh goh-tor goh-tro goh-ber
ist-cai ist-skd skd-nov skd-del skd-dxb dxb-del dxb-mum dxb-ade cai-ade cai-lag mar-lag mar-azo azo-nyc azo-ber lag-hel lag-nbo ade-nbo nbo-tnr nbo-cpt cpt-hel cpt-tnr cpt-ker tnr-mru mru-cmb mru-per mru-ker ker-per
mum-del mum-cmb del-lha del-kol lha-kol lha-nov kol-bkk cmb-kol cmb-sin bkk-hkg bkk-sin sin-jkt jkt-per jkt-dar mnl-dar mnl-hkg mnl-sin hkg-sha sha-sel sha-lha sel-tyo sel-vvo tyo-vvo vvo-nov vvo-anc tyo-hnl mnl-fij
per-syd dar-syd syd-akl akl-fij fij-hnl akl-eas hnl-sfo hnl-anc anc-sfo anc-tor sfo-mex sfo-tor sfo-nol tor-nyc nyc-ber nol-hav nol-mex nyc-nol hav-ber hav-pan mex-pan pan-bog pan-gal gal-eas gal-lim bog-lim bog-rio lim-bue lim-eas bue-rio bue-ush rio-hel rio-azo eas-ush ush-ker`;

const S_REG = [['Sol', '#e8a53a'], ['Proxima', '#e4572e'], ['Trappist', '#c94a6a'], ['Copernicus', '#5b9bd5'], ['Titawin', '#d9c25a'], ['Cervantes', '#a86fc4'], ['TOI-700', '#3fa58f'], ['K2-18', '#6fa84a'], ['Lich Pulsar', '#8fd0d8'], ['Kepler-90', '#cf7f6a']];
// star: region, bearing = real right ascension (deg), light years, star radius, star colour
export const STARS = [[0,0,0,1.0,'#ffd27a'],[1,217.4,4.2,.5,'#ff7a4a'],[2,346.6,40.7,.48,'#ff5a4a'],[3,133.1,41,.75,'#ffe0a0'],[4,24.2,44,.85,'#fff0c8'],[5,266,50.6,.75,'#ffd890'],[6,97.1,101.4,.5,'#ff8a5a'],[7,172.6,124,.5,'#ff6a50'],[8,195,2300,.32,'#b8f4ff'],[9,284.4,2790,.8,'#fff4d8']];
export const starPos = (ra, ly) => { const r = ly ? 5.2 + Math.log10(ly) * 4.6 : 0, a = ra * Math.PI / 180; return [r * Math.cos(a), -r * Math.sin(a)]; };
// id, name, region, price, orbit radius, orbit angle, planet radius, colours, ring
const S_CITY = [
  ['mrs','Mars',0,400,1.9,35,.3,'#c2532f','#e9a064'],['eur','Europa',0,360,2.5,150,.26,'#d8cdb4','#8a5a44'],['tit','Titan',0,380,3.0,265,.34,'#d99a3a','#7a5a2a',1],
  ['prb','Proxima b',1,80,1.5,200,.3,'#8a3a3a','#3f8a8a'],['prd','Proxima d',1,60,1.0,20,.2,'#6a4a4a','#c98a5a'],
  ['trd','Trappist d',2,260,1.1,80,.24,'#3f7a8a','#d8b090'],['tre','Trappist e',2,300,1.6,190,.28,'#2f7a6a','#7ab0c0'],['trf','Trappist f',2,280,2.1,300,.3,'#4a6a9a','#c0d0d8'],['trg','Trappist g',2,280,2.5,20,.32,'#8aa0b8','#e0e4e0'],
  ['jan','Janssen',3,200,1.2,320,.26,'#a83a24','#ffb050'],['gll','Galileo',3,180,1.8,90,.4,'#4a6aa8','#c8b8a0'],['har','Harriot',3,180,2.4,205,.36,'#5a8ab0','#d8d0b0',1],
  ['saf','Saffar',4,160,1.3,60,.34,'#c88a3a','#6a3a2a'],['smh','Samh',4,140,1.9,185,.38,'#b0a070','#5a6a5a'],['maj','Majriti',4,150,2.5,300,.42,'#8a5a8a','#e0b8a0',1],
  ['qui','Quijote',5,220,1.3,110,.38,'#7a4a9a','#d8a0c0'],['dul','Dulcinea',5,200,1.7,350,.24,'#c86a8a','#f0c0b0'],['roc','Rocinante',5,220,2.2,220,.34,'#6a7ab0','#b0c8d0'],['san','Sancho',5,240,2.8,60,.44,'#a8784a','#5a3a5a',1],
  ['tib','TOI-700 b',6,110,1.1,150,.22,'#6a8a7a','#c8c8a0'],['tic','TOI-700 c',6,120,1.6,280,.36,'#3f8a9a','#a0d0c8'],['tid','TOI-700 d',6,140,2.2,30,.28,'#2f6a5a','#7ab08a'],
  ['k2b','K2-18 b',7,160,1.6,250,.36,'#2a5a8a','#a8d0d8'],['k2c','K2-18 c',7,130,1.0,70,.26,'#8a6a4a','#d0a070'],
  ['dra','Draugr',8,80,1.0,30,.18,'#5a6a7a','#a8c0d0'],['pol','Poltergeist',8,100,1.6,160,.26,'#3a4a6a','#8ad0d8'],['pho','Phobetor',8,110,2.1,280,.26,'#4a3a6a','#a08ad0'],
  ['keg','Kepler-90 g',9,320,1.6,320,.4,'#b0683a','#f0d0a0'],['keh','Kepler-90 h',9,350,2.3,110,.48,'#c8a878','#7a4a3a',1],['kei','Kepler-90 i',9,300,1.1,200,.22,'#8a3a2a','#e8a070'],
];
// way-points between the stars: id, name, kind, bearing, radius
const S_WAY = [['g1','Ashlight Slipgate','p',60,8.6],['g2','Verdant Slipgate','p',152,9.3],['g3','Cinder Slipgate','p',240,11.6],['g4','Violet Slipgate','p',308,9.2],['g5','Farwatch Slipgate','p',206,14.4],
  ['w1','The Singing Buoy','e',5,7.2],['w2','Wreck of the Paper Moon','e',115,8.0],['w3','Glasswing Shoal','e',185,9.2],['w4','The Quiet Relay','e',268,8.0],['w5','Tinker’s Rest','e',318,14.6],
  ['x1','Tariff Barge Nine','t',335,7.4],['x2','The Counting Moon','t',222,8.6],
  ['z1','Ion Tempest','s',80,5.0],['z2','Black Squall','s',250,15.6]];
const S_EDGE = `mrs-eur eur-tit tit-mrs prb-prd trd-tre tre-trf trf-trg trg-trd jan-gll gll-har har-jan saf-smh smh-maj maj-saf qui-dul dul-roc roc-san san-qui tib-tic tic-tid tid-tib k2b-k2c dra-pol pol-pho pho-dra keg-keh keh-kei kei-keg
mrs-x1 mrs-w1 mrs-z1 eur-g2 eur-prd tit-prb tit-w4 eur-w3 prb-x2 prb-w3 prd-w4 x2-g3 x2-k2c w1-trd w1-smh w1-g1 x1-trf x1-g4 trg-saf trd-g4 g1-maj g1-z1 z1-w2 g1-tid tib-w2 w2-g2 w2-gll tic-gll g2-jan g2-k2b har-k2b k2c-w3 w3-g5 k2b-pol g5-dra g5-g3 pho-g5 g3-w4 g3-z2 z2-g5 z2-kei w4-dul roc-w4 san-g4 qui-kei dul-g4 g4-w5 keh-w5 w5-trf keg-w5 pho-har g3-qui`;

function build(id, name, regs, nodes, edges, extra) {
  const ix = {}; nodes.forEach((n, i) => { n.i = i; ix[n.id] = i; n.adj = []; });
  for (const e of edges.trim().split(/\s+/)) { const [a, b] = e.split('-').map(k => { if (!(k in ix)) throw Error('bad edge ' + e); return ix[k]; }); if (!nodes[a].adj.includes(b)) { nodes[a].adj.push(b); nodes[b].adj.push(a); } }
  const regions = regs.map(([n, c], i) => ({ name: n, color: c, nodes: nodes.filter(x => x.k === 'c' && x.r === i).map(x => x.i) }));
  // distance table + first-step table for shortest routes
  const N = nodes.length, dist = [], par = [];
  for (let s = 0; s < N; s++) { const d = Array(N).fill(-1), p = Array(N).fill(-1), q = [s]; d[s] = 0; while (q.length) { const u = q.shift(); for (const v of nodes[u].adj) if (d[v] < 0) { d[v] = d[u] + 1; p[v] = u; q.push(v); } } dist.push(d); par.push(p); }
  const path = (a, b) => { const r = [b]; while (b !== a) { b = par[a][b]; r.unshift(b); } return r; };
  return { id, name, regions, nodes, ix, dist, path, ...extra };
}
const earth = build('earth', 'The Painted Earth', E_REG, [
  ...E_CITY.map(([id, name, r, price, lat, lon, st]) => ({ id, name, k: 'c', r, price, lat, lon, st })),
  ...E_PORT.map(([id, name, lat, lon]) => ({ id, name, k: 'p', price: 200, lat, lon })),
  ...E_OTH.map(([id, name, k, lat, lon]) => ({ id, name, k, lat, lon }))], E_EDGE,
  { start: 'mum', port: 'Skyport', place: 'city', region: 'region', levels: ['Unlit', 'Outpost', 'Quarter', 'Spires', 'Beacon'] });
const star = {}; STARS.forEach(([r, ra, ly]) => star[r] = starPos(ra, ly));
const space = build('space', 'The Far Reaches', S_REG, [
  ...S_CITY.map(([id, name, r, price, or, oa, pr, c1, c2, ring]) => ({ id, name, k: 'c', r, price, x: star[r][0] + or * Math.cos(oa * Math.PI / 180), z: star[r][1] + or * Math.sin(oa * Math.PI / 180), y: Math.sin(oa) * .25, or, pr, c1, c2, ring })),
  ...S_WAY.map(([id, name, k, b, rad]) => ({ id, name, k, ...(k === 'p' ? { price: 200 } : {}), x: rad * Math.cos(b * Math.PI / 180), z: -rad * Math.sin(b * Math.PI / 180), y: Math.sin(b) * .5 }))], S_EDGE,
  { start: 'mrs', port: 'Slipgate', place: 'planet', region: 'star system', levels: ['Unlit', 'Dome', 'Colony', 'Spires', 'Beacon'] });
export const MAPS = { earth, space };

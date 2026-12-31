const airports = [
 ['STN','London Stansted'],['LHR','London Heathrow'],['LGW','London Gatwick'],['LTN','London Luton'],['LCY','London City'],['MAN','Manchester'],['BHX','Birmingham'],['BRS','Bristol'],['EDI','Edinburgh'],['GLA','Glasgow'],['PIK','Glasgow Prestwick'],['NCL','Newcastle'],['LPL','Liverpool'],['LBA','Leeds Bradford'],['BFS','Belfast International'],['BHD','Belfast City'],['EMA','East Midlands'],['ABZ','Aberdeen'],['CWL','Cardiff'],['BFS','Belfast International'],['EXT','Exeter'],['NWI','Norwich'],['SOU','Southampton'],['BIA','Birmingham International (rail)']
].filter((a,i,arr)=>arr.findIndex(b=>b[0]===a[0])===i && a[0]!=='BIA');
const cities = [
 {id:'AMS',name:'Amsterdam',airport:'Schiphol',zone:'Europe/Amsterdam',transfer:20,flight:75,price:54,icon:'🌷',color:'#e7f3df',ideas:['Walk the canal ring','Explore the Jordaan','Visit the Rijksmuseum area']},
 {id:'CDG',name:'Paris',airport:'Charles de Gaulle',zone:'Europe/Paris',transfer:45,flight:75,price:62,icon:'🗼',color:'#fbe4db',ideas:['Walk along the Seine','Explore the Latin Quarter','Visit the Louvre area']},
 {id:'BER',name:'Berlin',airport:'Brandenburg',zone:'Europe/Berlin',transfer:35,flight:110,price:68,icon:'🏛️',color:'#e5e7fa',ideas:['See the Brandenburg Gate','Explore Museum Island','Walk through Mitte']},
 {id:'BCN',name:'Barcelona',airport:'El Prat',zone:'Europe/Madrid',transfer:35,flight:130,price:79,icon:'☀️',color:'#fbecc8',ideas:['Walk the Gothic Quarter','Explore El Born','Visit the waterfront']},
 {id:'DUB',name:'Dublin',airport:'Dublin Airport',zone:'Europe/Dublin',transfer:35,flight:85,price:48,icon:'🍀',color:'#dcefdc',ideas:['Walk through Trinity College grounds','Explore the city centre','Visit the Docklands']},
 {id:'AGP',name:'Malaga',airport:'Málaga–Costa del Sol',zone:'Europe/Madrid',transfer:25,flight:165,price:74,icon:'🌴',color:'#fbe8c6',ideas:['Walk the old town','Visit the waterfront','Explore the Alcazaba area']},
 {id:'BRU',name:'Brussels',airport:'Brussels Airport',zone:'Europe/Brussels',transfer:25,flight:75,price:56,icon:'🧇',color:'#f6e5d0',ideas:['Explore the Grand Place','Walk through the Sablon','Visit the comic murals']}
];

if(typeof module!=='undefined'&&module.exports)module.exports={airports,cities};

// All positions below are approximate visual anchors, chosen for this exercise.
export const day = "2026-06-18";
export const start = Date.parse(day + "T14:00:00Z");
export const end = 3600;
export const timestamp = s => new Date(start+s*1000).toISOString().slice(11,19);
export const regions = {
  "Global": [26,-34,1],
  "North America": [41,-98,1.68],
  "South America": [-17,-59,1.58],
  "Europe": [50,13,2.55],
  "Africa": [5,20,1.52],
  "Asia": [32,94,1.45],
  "Oceania": [-28,149,1.85]
};
const cityGroups = {
  "North America": [
    ["Seattle",47.61,-122.33],["San Francisco",37.77,-122.42],["Los Angeles",34.05,-118.24],["Denver",39.74,-104.99],
    ["Dallas",32.78,-96.8],["Chicago",41.88,-87.63],["New York",40.71,-74.01],["Washington",38.91,-77.04],
    ["Miami",25.76,-80.19],["Montréal",45.5,-73.57],["Toronto",43.65,-79.38],["Mexico City",19.43,-99.13],
    ["Vancouver",49.28,-123.12],["Atlanta",33.75,-84.39],["Boston",42.36,-71.06]
  ],
  "Europe": [
    ["London",51.51,-0.13],["Amsterdam",52.37,4.90],["Oslo",59.91,10.75],["Frankfurt",50.11,8.68],["Lisbon",38.72,-9.14],
    ["Madrid",40.42,-3.7],["Stockholm",59.33,18.07],["Warsaw",52.23,21.01],["Paris",48.86,2.35],["Dublin",53.35,-6.26],
    ["Rome",41.9,12.5],["Athens",37.98,23.73],["Reykjavík",64.15,-21.94],["Helsinki",60.17,24.94]
  ],
  "South America": [
    ["São Paulo",-23.55,-46.63],["Buenos Aires",-34.6,-58.38],["Bogotá",4.71,-74.07],["Lima",-12.05,-77.04],["Santiago",-33.45,-70.67],
    ["Recife",-8.05,-34.88]
  ],
  "Africa": [
    ["Cape Town",-33.92,18.42],["Nairobi",-1.29,36.82],["Lagos",6.52,3.38],["Casablanca",33.57,-7.59],
    ["Cairo",30.04,31.24],["Dakar",14.72,-17.47],["Johannesburg",-26.2,28.05]
  ],
  "Asia": [
    ["Singapore",1.35,103.82],["Tokyo",35.68,139.69],["Seoul",37.57,126.98],["Hong Kong",22.32,114.17],
    ["Mumbai",19.08,72.88],["Bangkok",13.76,100.5],["Dubai",25.2,55.27],["Jakarta",-6.21,106.85],
    ["Manila",14.6,120.98],["Taipei",25.03,121.57],["Delhi",28.61,77.21],["Almaty",43.24,76.95]
  ],
  "Oceania": [
    ["Sydney",-33.87,151.21],["Melbourne",-37.81,144.96],["Auckland",-36.85,174.76],["Perth",-31.95,115.86]
  ]
};
export const cities = {};
for (const [region, rows] of Object.entries(cityGroups))
  for (const [name,lat,lon] of rows) cities[name] = {name,lat,lon,region};

export const types = {
  ddos: {label:"DDoS", color:"#fafafa", dash:[], icon:"wave",
    evidence:"Traffic to a public service rises sharply. The service starts timing out for some users.",
    question:"Does the traffic surge coincide with a scheduled release or a public announcement?"},
  malware: {label:"Malware",color:"#a3a8ad",dash:[7,4],icon:"bug",
    evidence:"An endpoint flags an unfamiliar file. The exercise provides no confirmation that it ran.",
    question:"Do the endpoint records show the file running, or did the device quarantine it first?"},
  phishing: {label:"Phishing",color:"#c2d0db",dash:[1,4],icon:"mail",
    evidence:"Several mailboxes receive the same unexpected sign-in request. One recipient flags the message.",
    question:"Did anyone interact with the message before the mail system quarantined it?"},
  access: {label:"Credential abuse",color:"#d7d3ca",dash:[9,3,1,3],icon:"key",
    evidence:"A set of accounts registers repeated sign-in failures followed by a single success.",
    question:"Can the account owner confirm the session and the device used to sign in?"}
};
// Seconds since scenario start, category, illustrative source and destination, exercise priority.
const script = [
 [0,"phishing","Dublin","Chicago","Medium"],
 [74,"ddos","Mumbai","Singapore","High"],
 [152,"malware","São Paulo","Lagos","High"],
 [249,"access","Helsinki","Warsaw","Low"],
 [351,"phishing","Mexico City","Miami","Medium"],
 [399,"ddos","Tokyo","Sydney","High"],
 [491,"malware","Jakarta","Perth","Medium"],
 [536,"access","Toronto","Seattle","Low"],
 [552,"ddos","Paris","Cairo","High"],
 [603,"phishing","Manila","Seoul","Medium"],
 [738,"ddos","Buenos Aires","Lima","High"],
 [831,"malware","Seoul","Vancouver","Medium"],
 [885,"access","Johannesburg","Nairobi","Low"],
 [904,"ddos","Los Angeles","Dallas","High"],
 [1054,"phishing","Dubai","Athens","Medium"],
 [1182,"malware","Singapore","Taipei","High"],
 [1260,"access","Dakar","Recife","Medium"],
 [1349,"phishing","Hong Kong","Tokyo","Medium"],
 [1480,"malware","Denver","Mexico City","High"],
 [1529,"phishing","Cape Town","São Paulo","Medium"],
 [1547,"ddos","Delhi","Dubai","High"],
 [1613,"access","Warsaw","Almaty","Low"],
 [1741,"malware","Stockholm","Reykjavík","Medium"],
 [1850,"phishing","Sydney","Auckland","Low"],
 [1904,"ddos","Bogotá","New York","High"],
 [2014,"phishing","San Francisco","Tokyo","Medium"],
 [2188,"access","Melbourne","Singapore","Medium"],
 [2310,"malware","Nairobi","Mumbai","High"],
 [2351,"ddos","Bangkok","Hong Kong","High"],
 [2390,"phishing","Rome","Lagos","Low"],
 [2448,"malware","Lisbon","Miami","Medium"],
 [2519,"access","Santiago","São Paulo","Medium"],
 [2661,"phishing","Taipei","Jakarta","Low"],
 [2770,"ddos","Almaty","Seoul","High"],
 [2818,"malware","Frankfurt","Dubai","Medium"],
 [2934,"access","Casablanca","London","Low"],
 [3088,"phishing","Madrid","São Paulo","Medium"],
 [3150,"ddos","Singapore","Melbourne","High"],
 [3214,"access","Chicago","Stockholm","Medium"],
 [3333,"malware","Tokyo","Seattle","High"],
 [3461,"phishing","New York","London","Medium"],
 [3552,"ddos","Amsterdam","Washington","High"]
];
export const events = script.map(([time, type, from, to, priority], i) => ({
  id:"SIM-"+String(i+1).padStart(3,"0"), time, type, from:cities[from], to:cities[to], priority, simulated:true
}));

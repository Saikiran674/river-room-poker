"use strict";
/* The tour. pal: zenith, mid sky, haze, haze by the sun, cloud tint, sunlight, water glow, ambient, land */
const LEVELS=[
 {name:"Dawn Patrol",rival:"Milo",target:12000,time:75,ft:"30 ft",note:"A mellow point break. Get a feel for the whole break.",
  H:11.5,L:300,wid:.75,vr:.12,chop:.75,hol:-.3,front:14,rocks:0,sharks:0,storm:0,night:0,exp:1.02,css:["#33325c","#e79a7c","#ffd9a0"],
  pal:[[.055,.085,.20],[.36,.27,.36],[.72,.47,.42],[1.35,.74,.40],[1.12,.80,.70],[1.12,.72,.50],[.95,.86,.84],[.95,.84,.98],[1.0,.76,.62]]},
 {name:"Glass Reef",rival:"Nalu",target:22000,time:80,ft:"45 ft",note:"Long hollow barrels over a shallow reef. Mind the rocks.",
  H:15,L:215,wid:1.12,vr:.20,chop:.65,hol:.45,front:16,rocks:1,sharks:0,storm:0,night:0,exp:1,css:["#1d5b93","#3fc9c0","#e9fbf0"],
  pal:[[.030,.090,.215],[.135,.285,.48],[.40,.52,.64],[.98,.80,.58],[1,1,1],[1,1,1],[1,1.05,1],[1,1,1],[1,1,1]]},
 {name:"Storm Head",rival:"Ingrid",target:32000,time:85,ft:"65 ft",note:"Rain, lightning and a lumpy, angry face. Hold on.",
  H:20,L:260,wid:.95,vr:.33,chop:1.9,hol:.1,front:17.5,rocks:1,sharks:0,storm:1,night:0,exp:1.25,css:["#151d23","#46565e","#9fb0b3"],
  pal:[[.050,.066,.080],[.125,.155,.172],[.235,.275,.29],[.34,.36,.35],[.36,.40,.44],[.25,.27,.28],[.42,.60,.56],[.70,.80,.85],[.34,.42,.42]]},
 {name:"Sunset Bowl",rival:"Rio",target:40000,time:90,ft:"60 ft",note:"Fast wedges throwing you skyward. Something is circling out on the flats.",
  H:18,L:195,wid:1.2,vr:.30,chop:.9,hol:.3,front:18,rocks:0,sharks:1,storm:0,night:0,exp:1,css:["#3b1f58","#f0563a","#ffc15a"],
  pal:[[.055,.045,.17],[.50,.17,.22],[.70,.27,.23],[1.75,.70,.24],[1.35,.52,.38],[1.65,.66,.30],[1.15,.74,.52],[.86,.62,.88],[.95,.46,.34]]},
 {name:"Black Tide",rival:"Vega",target:52000,time:100,ft:"90 ft",note:"The monster. At night. The water glows where you touch it.",
  H:27,L:240,wid:1.2,vr:.26,chop:1.1,hol:.25,front:19.5,rocks:1,sharks:1,storm:0,night:1,exp:1.55,css:["#03060f","#0b3a78","#35e0ff"],
  pal:[[.005,.009,.026],[.013,.030,.066],[.035,.066,.108],[.17,.24,.32],[.11,.14,.21],[.27,.35,.47],[.16,.62,1.15],[.17,.26,.42],[.075,.11,.155]]}
];

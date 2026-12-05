export function CenarioSuspense({ local }: { local: string }) {
  if (local === 'rodovia') return <>
    <rect width="960" height="720" fill="#202937" />
    <path d="M0 290 85 238 167 270 254 214 371 306 437 336H529L645 266 757 244 843 280 960 224V720H0Z" fill="#141d22" />
    <path d="M433 327h94l361 393H72Z" fill="#333845"/>
    <path d="M435 327 117 720m408-393 327 393" stroke="#99918a" strokeWidth="5" />
    <path d="M477 354h6l4 24h-14Zm-7 55h20l9 49h-38Zm-15 114h50l19 104h-88Z" fill="#8e7444" />
    <path d="M800 307v181m-50-153h102v36H750Z" stroke="#7d8080" strokeWidth="6" fill="#40484a" />
  </>;
  if (local === 'quarto') return <>
    <rect width="960" height="720" fill="#43434b" />
    <path d="M0 478H960V720H0Z" fill="#292b32" />
    <rect x="626" y="102" width="254" height="292" fill="#1b2635" stroke="#747279" strokeWidth="10" />
    <path d="M753 106v284M630 242h248" stroke="#505b67" strokeWidth="7" />
    <path d="M622 91q36 66 20 311h-49q0-185 29-311M882 91q-38 92-20 310h49q-1-193-29-310" fill="#34313a" />
    <path d="M119 369h256v150H119Z" fill="#564843" stroke="#75635a" strokeWidth="7" />
    <path d="M130 462h265l191 116v101H167l-37-78Z" fill="#504542" stroke="#211e23" strokeWidth="7" />
    <path d="M144 469h251l184 107q-11 28-43 30H191l-52-50Z" fill="#606871" />
    <path d="M165 481q48-23 104 9l12 34-104 5Z" fill="#b0a295" />
    <path d="M291 517q122-20 208 22l76 42q-13 25-40 26H201l20-33Z" fill="#455463" />
    <path d="M157 294v73m-32 0h64" stroke="#918779" strokeWidth="5"/><path d="M133 260h46l15 43h-75Z" fill="#baaa85" />
  </>;
  return <>
    <rect width="960" height="720" fill="#464a53"/>
    <path d="M0 0h960L628 177H332Z" fill="#292e37" />
    <path d="M0 720h960L628 415H332Z" fill="#30343d" />
    <path d="M0 0 332 177v238L0 720Zm960 0L628 177v238l332 305Z" fill="#504e50" stroke="#303139" strokeWidth="6"/>
    <path d="M405 415V218h150v197Z" fill="#14191e" stroke="#79818b" strokeWidth="8"/>
    <path d="M0 205 134 250v338L0 699Zm960 0L826 250v338l134 111Z" fill="#353b46" stroke="#707180" strokeWidth="7"/>
    <path d="M116 311v152m728-152v152M0 580l332-209m628 209L628 371" stroke="#767376" strokeWidth="5" />
    <path d="M333 135h294l-52 22H385Z" fill="#b8c2bb" />
    {[470, 524, 591, 668].map(y => <path key={y} d={`M${332-(y-415)*1.08} ${y}H${628+(y-415)*1.08}`} stroke="#4b4e54" strokeWidth="2"/>)}
  </>;
}

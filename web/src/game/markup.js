/** Everything on screen while the visitor walks. Its styles are in style.css, scoped to .walk-europe. */
export const MARKUP = `
<div id="stage" role="group" aria-label="Miniature Europe. Use the arrow keys to walk."><div id="over"><div id="joy" hidden><i></i></div></div></div>
<a id="home" class="home" href="/" aria-label="Home, AI &amp; Work in Europe" hidden><svg viewBox="0 0 24 24"><path d="M4 11.500 12 4l8 7.500V20h-5.500v-5.500h-5V20H4z"/></svg><span>Home</span></a>
<section id="plate" aria-live="polite" hidden><h1 id="pn"></h1><p class="own" id="po"></p></section>
<div id="hint" role="status"></div>
<nav id="dock" aria-label="Walk Europe" hidden>
<button type="button" id="bm"><svg viewBox="0 0 24 24"><path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20"/></svg><span>Map</span></button>
<button type="button" id="bo" aria-expanded="false" aria-controls="more"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg><span>More</span></button>
<div id="more" hidden>
<button type="button" id="bi"><svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-6"/></svg><span>All figures</span></button>
<button type="button" id="be"><svg viewBox="0 0 24 24"><path d="M3 20h18M5 20v-7h4v7M10 20V5h4v15M15 20v-10h4v10"/></svg><span>All Europe</span></button>
<button type="button" id="bs" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="off" d="m16 9.500 5 5M21 9.500l-5 5"/><path class="on" d="M15.500 9.300a4 4 0 0 1 0 5.400M18.200 6.800a7.500 7.500 0 0 1 0 10.400"/></svg><span>Sound</span></button>
<button type="button" id="bp" aria-label="Pause motion"><svg viewBox="0 0 24 24"><path class="off" d="M8.500 5v14M15.500 5v14"/><path class="on" d="M8 5v14l11-7z"/></svg><span>Pause<i> motion</i></span></button>
</div>
</nav>
<section id="map" class="panel" role="dialog" aria-modal="true" aria-labelledby="mt" hidden>
<header class="top"><div><h2 id="mt" tabindex="-1">Where shall we start?</h2><p id="ml"></p></div><a class="home" href="/" aria-label="Home, AI &amp; Work in Europe"><svg viewBox="0 0 24 24"><path d="M4 11.500 12 4l8 7.500V20h-5.500v-5.500h-5V20H4z"/></svg><span>Home</span></a><button type="button" class="x" id="mx" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
<div id="atlas"><svg id="ms" aria-hidden="true"></svg><p class="meta">Distances and sizes are not to scale</p></div>
<div id="side"><button type="button" id="pc" class="plain" hidden>Make your postcard</button><div id="walks"></div><div class="sort" role="group" aria-label="Order of the list"><button type="button" data-s="az" aria-pressed="true">A to Z</button><button type="button" data-s="pct" aria-pressed="false">Highest share</button></div>
<ul id="list"></ul>
<p class="fine">The percentage is the share of covered employees in highly exposed jobs. Technical exposure is an estimate. It does not predict job losses.</p>
<button type="button" id="lf" class="plain">All figures in one table</button>
<button type="button" id="nl" class="plain">Read the list, no 3D</button>
<button type="button" id="qq" class="plain" aria-pressed="true">Ask me to guess first: on</button></div>
</section>
<section id="sheet" class="panel" role="dialog" aria-labelledby="st" hidden><header class="top" id="grab"><h2 id="st" tabindex="-1"></h2><button type="button" class="x" id="sx" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><button type="button" id="sw" class="walk" hidden></button><div class="tabs" role="tablist" id="tabs" aria-label="Figures"></div><div id="body" role="tabpanel" tabindex="0"></div></section>
<section id="tour" class="card" aria-live="polite" aria-label="The story of this country" hidden></section>
<button type="button" id="on" hidden></button>
<section id="end" class="card" aria-label="All Europe" hidden></section>
<section id="post" class="panel" role="dialog" aria-modal="true" aria-labelledby="pt" hidden><header class="top"><h2 id="pt" tabindex="-1">Your postcard</h2><button type="button" class="x" id="px" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="cols"><img id="pi" alt=""><div><label for="pick">Finding from</label><select id="pick"></select><button type="button" id="pv" class="walk" hidden>Save the picture</button><p id="ps" role="status"></p><p><a id="pl"></a></p><p class="fineprint">You can also press and hold the picture to keep it. It is made on this device, and nothing is sent or stored.</p></div></div></section>
<section id="opening" aria-label="Opening" hidden><canvas></canvas><div><p id="oc"></p><button type="button" id="ok">Skip</button></div></section>
<button type="button" id="cw" hidden>All Europe</button>
<section id="scene" aria-labelledby="ct" hidden>
<header><h2 id="ct" class="sr" tabindex="-1">Europe as data</h2><div class="seg" id="cq" role="group" aria-label="Scene"><button type="button" data-scene="night" aria-pressed="true">Night view</button><button type="button" data-scene="lift" aria-pressed="false">Lift Europe</button></div><button type="button" class="x" id="cx" aria-label="Back to walking"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
<p id="cs"></p>
<div class="seg" id="cm" role="group" aria-label="What the height measures"><button type="button" data-m="pct" aria-pressed="true">Share of employees</button><button type="button" data-m="people" aria-pressed="false">Number of people</button></div>
<div id="ck"></div>
<div id="cr"><button type="button" id="cu" aria-label="Next higher country"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><p id="cv" aria-live="polite"></p><button type="button" id="cd" aria-label="Next lower country"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button><button type="button" id="cg"></button></div>
<div id="cj"></div>
<div id="ca"><button type="button" id="cp"><svg viewBox="0 0 24 24"><path class="off" d="M5 12a7 7 0 1 0 2.300-5.200M7 3v4h4"/><path class="on" d="m6 5 9 7-9 7zM18 5v14"/></svg><span>Skip</span></button><button type="button" id="cb" aria-label="Pause motion"><svg viewBox="0 0 24 24"><path class="off" d="M8.500 5v14M15.500 5v14"/><path class="on" d="M8 5v14l11-7z"/></svg><span>Pause motion</span></button><button type="button" id="cf"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14"/></svg><span>Table</span></button></div>
<p class="lim" id="cl">Technical exposure is an estimate. It does not predict job losses.</p></section>
<section id="table" class="panel" role="dialog" aria-modal="true" aria-labelledby="bt" hidden><header class="top"><h2 id="bt" tabindex="-1"></h2><button type="button" class="x" id="bx" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div id="bb"></div></section>
<section id="wait" hidden role="status"><p id="wt"></p><i><b id="wb"></b></i></section>
`;

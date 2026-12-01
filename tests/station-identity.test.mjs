import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STATIONS,archiveGuideMarkup} from '../src/archive-guide.js';
import {STATION_IDENTITIES,stationIdentity} from '../src/station-identity.js';
test('original identities follow Network reserved station roster',()=>{
 assert.deepEqual(STATION_IDENTITIES.map(x=>x.channel),STATIONS.map(x=>x.channel));
 assert.equal(new Set(STATION_IDENTITIES.map(x=>x.wordmark)).size,12);
 assert.equal(stationIdentity(54).wordmark,'SILICON');
 assert.equal(stationIdentity(50),null);
 assert.equal(stationIdentity('51'),null);
 assert.ok(STATION_IDENTITIES.every(x=>Object.isFrozen(x)&&/^#[0-9a-f]{6}$/i.test(x.accent)));
});
test('silent identity preview has explicit CRT toggle and reduced motion',()=>{
 const html=archiveGuideMarkup(), css=readFileSync('styles.css','utf8');
 assert.match(html,/NOT ON AIR/);assert.match(html,/data-archive-crt aria-pressed="false"/);
 assert.match(html,/CRT texture: Off/);assert.doesNotMatch(html,/<video|<audio|<iframe|autoplay=/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.reel-station-ident\{animation:none\}/);
 const sw=readFileSync('sw.js','utf8');assert.match(sw,/src\/station-identity\.js/);
});

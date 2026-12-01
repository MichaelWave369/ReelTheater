import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readGuide,guideRow,stepChannel,STATIONS,archiveGuideMarkup,MAX_BYTES} from '../src/archive-guide.js';
const bundle=()=>({schema:'REEL_ARCHIVE_GUIDE_V1',country:'US',epochMs:10000,endsAtMs:20000,
 registry:{schema:'REEL_ARCHIVE_REGISTRY_V1',revision:'r1',playbackAuthorized:false,publicationAuthorized:false,
 entries:['a','b'].map(id=>({assetId:id,identifier:'fixture_'+id,filename:'demo.mp4',title:'Fixture '+id,
 creator:'Fixture',attribution:'Fixture credit',licenseEvidence:'Synthetic only',reviewer:'Fixture reviewer',
 reviewedAtMs:10000,expiresAtMs:20000,territories:['US'],decision:'approved',mode:'scheduled-direct-stream'}))},
 catalog:{schema:'REEL_STATION_CATALOG_V1',playbackAuthorized:false,publicationAuthorized:false,
 programs:['a','b'].map(id=>({channel:54,category:'computing',assetId:id,identifier:'fixture_'+id,
 filename:'demo.mp4',durationMs:1000,durationEvidence:'Synthetic only'}))}});
test('upstream guide fixture parity and exact UTC boundaries',()=>{
 const session=readGuide(JSON.stringify(bundle()));assert.ok(session);
 assert.deepEqual(guideRow(session,54,11000),{status:'planned',current:'Fixture b',next:'Fixture a',offsetMs:0,startsAtMs:11000,endsAtMs:12000});
 assert.equal(guideRow(session,54,9999).status,'outside-window');
 assert.equal(guideRow(session,54,20000).status,'outside-window');
 assert.equal(guideRow(session,51,11000).status,'empty');
 assert.equal(guideRow(session,54,19999).next,null);
 assert.ok(Object.isFrozen(session.lineup[3].programs));
});
test('rejects malformed and authority-injected bundles, blocks revoked or expired stations',()=>{
 for(const input of ['{','null','x'.repeat(MAX_BYTES+1),JSON.stringify({...bundle(),schema:'v2'}),JSON.stringify({...bundle(),playbackAuthorized:true})])assert.equal(readGuide(input),null);
 for(const patch of [{decision:'revoked'},{expiresAtMs:19999},{territories:['GB']}]){
 const b=bundle();Object.assign(b.registry.entries[0],patch);
 assert.equal(guideRow(readGuide(JSON.stringify(b)),54,11000).status,'blocked');
 }
 const b=bundle();b.catalog.programs[0].mediaUrl='https://example.org';assert.equal(readGuide(JSON.stringify(b)),null);
});
test('twelve stations, remote-friendly controls and no media routes',()=>{
 assert.equal(STATIONS.length,12);assert.equal(stepChannel(62,1),51);assert.equal(stepChannel(51,-1),62);
 const html=archiveGuideMarkup();assert.match(html,/NOT ON AIR/);assert.match(html,/CH 051/);assert.match(html,/CH 062/);
 assert.doesNotMatch(html,/<video|<audio|<iframe|autoplay=/);
 const app=readFileSync('src/app.js','utf8');assert.match(app,/archiveGuideMarkup\(\)/);assert.match(app,/archiveCleanup\(\)/);
});

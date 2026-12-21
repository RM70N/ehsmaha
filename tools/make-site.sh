#!/usr/bin/env bash
# يجمّع _site كما تفعل خطوة "Assemble site" في .github/workflows/pages.yml (للاختبارات المحلية وCI الأداء). لا ينشر شيئاً.
set -e
cd "$(dirname "$0")/.."
rm -rf _site
mkdir -p _site
cp index.html roulette3d.html bomb3d.html tug3d.html xo.html ektheb-alay.html almeezan3d.html wesh-taghayar.html hallaha-qabli.html code-race.html callcenter3d.html la-tatayeh3d.html harf-alnajat3d.html color-rush3d.html color-rush3d-cover.webp dust-arena3d.html dust-arena3d-cover.webp space-odyssey.html space-odyssey-integration.js findball3d.html findball3d-integration.js ws-diag.html desktop-auth.html windows-app.html link-device.html desktop-link.js desktop-app-ui.js ehsemha-responsive-fixes.css ehsemha-perf.js fs-failover.js kick-chat-adapter.js dont-listen-to-me.html ehs-adaptive-quality.js kick-live-test.html ehsemha-perf.css code-race-banner.png discord-logo.png favicon.ico CNAME ehsmaha-stream-header.css ehsmaha-stream-header.js ehsmaha-stream-header-glue.js _site/
cp -r dhmx-welcome _site/dhmx-welcome
cp -r blhh-5k _site/blhh-5k
cp -r c7-welcome _site/c7-welcome
cp -r batmish _site/batmish
cp -r lia _site/lia
cp -r vendor _site/vendor
cp -r owner-studio _site/owner-studio
cp -r admin-center _site/admin-center
cp -r ops _site/ops
cp -r subathon _site/subathon
cp -r windows-app _site/windows-app
cp -r revival-system _site/revival-system
cp -r assets _site/assets
cp -r windows-launch-campaign _site/windows-launch-campaign
cp -r jam3atna _site/jam3atna
mkdir -p _site/about-experience
cp -r about-experience/previews-sq about-experience/posters _site/about-experience/
node tools/assemble-routes.js _site
cp index.html _site/404.html
touch _site/.nojekyll

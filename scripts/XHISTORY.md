# Collecting bookmarks & likes from X (layout as of December 2026)

X's History page no longer has `article[data-testid="tweet"]`, `time`, `tweetText`, `card.wrapper` or `videoPlayer`. Use this instead. Read-only: never click like, bookmark or follow.

1. Open `https://x.com/i/history` (Bookmarks) in the built-in browser. Replace KNOWN with the ids already in `data/library.json`, run the script, then poll `stat()` in separate calls (each call must return within 45 s).
2. When `RES` is `known10`, read `dump(0,80)`, `dump(80,160)` and so on. **Keep X as the only open tab (or front it with `tabs_select`) until you have finished:** a background tab stops loading, and the scroll ends early as `stuck`. If you see `stuck` well above the known posts, front or reload the tab and run again.
3. Open `https://x.com/i/history/likes` in the same tab and repeat. Navigating clears the results, so read them out first.

```js
window.KN=new Set(KNOWN);window.S=new Map();window.ORD=[];window.RES=null;
window.grab=()=>{for(const a of document.querySelectorAll('article')){const t=a.querySelector('a[id$="-time"]');const m=t&&t.getAttribute('href').match(/^\/(\w+)\/status\/(\d+)/);if(!m)continue;const id=m[2],tx=a.querySelector('[id$="-text"]'),at=a.querySelector('[id$="-attachments"]');
const o={id,h:m[1],d:new Date(Number((BigInt(id)>>22n)+1288834974657n)).toISOString().slice(0,10),t:(tx?tx.innerText:'').replace(/\s+/g,' '),at:(at?at.innerText:'').replace(/\s+/g,' ').slice(0,200),ln:[...new Set([...a.querySelectorAll('a[href^="http"]')].map(x=>x.href))],v:a.querySelector('video,[aria-label="Video"]')?1:0,
s:(a.querySelector('[data-engagement-action=bookmark] [aria-pressed=true]')?'b':'')+(a.querySelector('[data-engagement-action=like] [aria-pressed=true]')?'l':'')};if(!S.has(id))ORD.push(id);S.set(id,o)}};
(async()=>{let still=0;while(true){grab();let c=0;for(const id of ORD)c=KN.has(id)?c+1:0;if(c>=10){RES='known10';return}const y=scrollY;scrollBy(0,innerHeight*.8);await new Promise(r=>setTimeout(r,900));if(scrollY===y){if(++still>12){RES='stuck';return}}else still=0}})();
window.stat=()=>[RES,ORD.length,ORD.filter(i=>KN.has(i)).length,S.get(ORD.at(-1))?.d];
window.dump=(a,b)=>ORD.filter(i=>!KN.has(i)).slice(a,b).map(i=>JSON.stringify(S.get(i))).join('\n');stat()
```

`s` is the saved flag ("b", "l" or "bl"), read from the pressed buttons on each post.

**Details for kept posts.** On a tab at `https://cdn.syndication.twimg.com/tweet-result?id=<id>&lang=en&token=a`, `fetch('/tweet-result?id=…&lang=en&token=a')` returns JSON with the text, `entities.urls[].expanded_url` (real links, so t.co rarely needs resolving), `mediaDetails` (image paths, exact `video_info.duration_millis`), `article` (title, preview) and `quoted_tweet`. A `note_tweet` field means the text is cut: open the post on X for the rest.

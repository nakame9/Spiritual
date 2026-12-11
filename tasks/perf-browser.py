"""Local-only home instrumentation: python tasks/perf-browser.py, then port 8766.
Use ?profile=0 or ?profile=1; synthetic storage is isolated from production.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """<script>
(() => {
  const profile = new URLSearchParams(location.search).get('profile') === '1';
  if (profile) localStorage.setItem('laso-tuvi-input', JSON.stringify({nam:true,am:false,nhuan:false,ngay:15,thang:8,namSinh:1990,gio:5,noi:'vn-0',tz:'Asia/Bangkok'}));
  else localStorage.removeItem('laso-tuvi-input');
  const m = {profile, ua:navigator.userAgent, viewport:[innerWidth,innerHeight], lcp:null, cls:0, shifts:[]};
  let output;
  const report = () => { if (output) output.textContent = JSON.stringify(m); };
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) m.lcp = e.startTime;
    report();
  }).observe({type:'largest-contentful-paint',buffered:true});
  let firstShift=0, lastShift=0, session=0;
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) {
      m.shifts.push({at:e.startTime,value:e.value,targets:e.sources.map(s=>s.node?.id || s.node?.className || s.node?.nodeName)});
      if (e.startTime-lastShift < 1000 && e.startTime-firstShift < 5000) session += e.value;
      else {firstShift=e.startTime;session=e.value;}
      lastShift=e.startTime; m.cls=Math.max(m.cls,session);
    }
    report();
  }).observe({type:'layout-shift',buffered:true});
  addEventListener('DOMContentLoaded', () => {
    output = document.createElement('output'); output.id='perf-metrics'; output.hidden=true;
    document.body.append(output); report();
    document.addEventListener('submit', e => {
      if (e.target.id !== 'q-form') return;
      const start = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => {m.submitToPaint=performance.now()-start;report();}));
    }, true);
    document.addEventListener('click', e => {
      if (!e.target.closest('#ky-tab button')) return;
      const start=performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => {m.tabToPaint=performance.now()-start;report();}));
    }, true);
  });
  addEventListener('load', () => setTimeout(() => {
    const n=performance.getEntriesByType('navigation')[0];
    m.domContentLoaded=n.domContentLoadedEventEnd; m.load=n.loadEventEnd; report();
  }, 0));
})();
</script>"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if urlsplit(self.path).path in ('/tuvivietnam/frontend/', '/tuvivietnam/frontend/index.html'):
            body = (ROOT / 'tuvivietnam/frontend/index.html').read_text(encoding='utf-8')
            body = body.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + SCRIPT, 1).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


if __name__ == '__main__':
    print('Local performance probe: http://127.0.0.1:8766/tuvivietnam/frontend/?profile=0', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 8766), Handler).serve_forever()

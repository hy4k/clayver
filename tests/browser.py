import json, threading, pathlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
state=dict(context='',next_step='',revision=0,remaining=8)
flags=dict(calls=0,fail=False,deny=False)
reply=dict(reflection='We don’t know whether length is causing the problem.',question='Are learners stopping mid-mock, or finishing and getting stuck at the results?',next_step='Watch one learner complete the current mock before cutting questions.')
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root/'dist'),**kw)
 def log_message(self,*a): pass
 def do_POST(self):
  p=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  a=p['action']; code=200; d={}
  if a=='check': pass
  elif a=='get':d={'value':None,'revision':0}
  elif a=='resident_get':d=state.copy()
  elif a=='resident_save':
   if p['revision']!=state['revision'] or flags['fail']:code=409;d={'error':'Changed on another device.'}
   else:state.update(context=p['context'],next_step=p['next_step'],revision=state['revision']+1);d={'revision':state['revision']}
  elif a=='resident_jam':
   if flags['deny']:code=503;d={'error':'Resident temporarily unavailable.'}
   else: flags['calls']+=1;state['remaining']-=1;d={**reply,'remaining':state['remaining']}
  else:code=400;d={'error':'Unknown action'}
  self.send_response(code);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps(d).encode())
server=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 page=b.new_page(viewport={'width':1440,'height':1050});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/costudy/');page.get_by_text('No saved handoff yet.').wait_for();assert flags['calls']==0
 page.get_by_label('Approved handoff context').fill('Discussed: one learner names what to study next. Nothing shipped.')
 page.get_by_role('button',name='Save handoff').click();page.get_by_text('Handoff saved privately.').wait_for()
 page.get_by_label('Your thought').fill('The mock is too long; let’s cut it in half.')
 page.get_by_role('button',name='Start a Jam').click();page.get_by_text('ONE QUESTION',exact=True).wait_for();assert flags['calls']==1
 page.get_by_role('button',name='Keep next step').click();page.get_by_text('Saved the next step only.',exact=False).wait_for();assert state['next_step']==reply['next_step'];assert 'Nothing shipped' in state['context']
 page.locator('#costudy-resident').screenshot(path=str(root.parent/'resident-desktop.png'))
 page.set_viewport_size({'width':390,'height':844});page.locator('#costudy-resident').screenshot(path=str(root.parent/'resident-mobile.png'))
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.reload();page.get_by_text('Saved handoff loaded.').wait_for();assert page.get_by_label('Approved next step').input_value()==reply['next_step'];assert flags['calls']==1
 flags['deny']=True;page.get_by_label('Your thought').fill('Keep this draft');page.get_by_role('button',name='Start a Jam').click();page.get_by_text('Resident temporarily unavailable.',exact=False).wait_for();assert page.get_by_label('Your thought').input_value()=='Keep this draft'
 flags['fail']=True;page.get_by_label('Approved handoff context').fill('My unsaved edit');page.get_by_role('button',name='Save handoff').click();page.get_by_text('Changed on another device.',exact=False).wait_for();assert page.get_by_label('Approved handoff context').input_value()=='My unsaved edit';assert 'Nothing shipped' in state['context']
 page.goto(base+'/costudy-in/');assert page.locator('#costudy-resident').count()==0;assert flags['calls']==1;assert not errors,errors
 for w in [360,430]:
  page.set_viewport_size({'width':w,'height':850});page.goto(base+'/costudy/');page.get_by_text('Saved handoff loaded.').wait_for();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 b.close()
server.shutdown()
print('Browser tests passed: 1440, 360, 390, 430px; save/reload, keep next step, draft preservation, other-studio isolation and no automatic calls. Synthetic data only.')

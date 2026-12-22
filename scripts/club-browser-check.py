import asyncio,json,uuid,urllib.request,os
from playwright.async_api import async_playwright
# Run only against an isolated local server. Creates disposable test rooms.
base=os.environ.get('CLUB_TEST_URL','http://127.0.0.1:18885')
from urllib.parse import urlparse
assert urlparse(base).hostname in ('localhost','127.0.0.1'), 'Use a local test server'

def api(id,body):
 return json.load(urllib.request.urlopen(urllib.request.Request(base+'/api',json.dumps({'id':id,**body}).encode(),{'Content-Type':'application/json'})))
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=await b.new_context(viewport={'width':1440,'height':900});page=await ctx.new_page();errors=[];bad=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:bad.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  await page.goto(base+'/?design=club');await page.wait_for_selector('.clubLobby');await page.wait_for_timeout(500)
  assert await page.locator('.clubGameGrid>button').count()==21
  assert await page.locator('.clubFeatured').count()==0
  resources=await page.evaluate('performance.getEntriesByType("resource").map(x=>({name:x.name.split("/").pop(),bytes:x.encodedBodySize}))')
  assert not any(x['name'].startswith(('three-','Snow-','Pool-','Cricket-')) for x in resources)
  transferred=sum(x['bytes'] for x in resources)
  print('Lobby transferred bytes:',transferred,flush=True)
  assert transferred < 500 * 1024, 'Guest lobby exceeds the 500 KiB cold-load budget'
  for w,h in [(320,740),(390,844),(844,390),(1280,720)]:
   await page.set_viewport_size({'width':w,'height':h});assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth'),('home',w)
  await page.set_viewport_size({'width':1440,'height':900})
  ids=[str(uuid.uuid4()) for i in range(10)]
  g=api(ids[0],{'type':'create','mode':'poker','name':'Sai','gender':'Male','start':1000,'seconds':60,'blind':5});code=g['code']
  for i in range(1,10):api(ids[i],{'type':'join','code':code,'name':'Friend '+str(i),'gender':'Male'})
  await page.evaluate('(id)=>localStorage.riverId=id',ids[0]);await page.goto(base+'/?table='+code);await page.wait_for_selector('#club-room-tools .tableTools')
  for panel in ['Chat','Scores','Table']:
   if panel!='Chat':await page.get_by_label('Table options',exact=True).click()
   await page.get_by_role('button',name=panel,exact=True).click();await page.wait_for_selector('.drawer');await page.get_by_role('button',name='Close panel').click()
  await page.get_by_role('button',name='More controls').click();await page.get_by_role('button',name='Sound, rewards & help',exact=True).click();await page.get_by_role('dialog',name='Player settings').wait_for();await page.keyboard.press('Escape')
  await page.get_by_role('button',name='Deal cards',exact=True).click()
  for w,h in [(1440,900),(390,844),(320,740),(844,390)]:
   await page.set_viewport_size({'width':w,'height':h});await page.wait_for_timeout(150);assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth'),('poker',w)
   await page.screenshot(path=f'/tmp/club-ten-{w}.png')
  # Play to a genuine flop for the homepage artwork.
  g=api(ids[0],{'type':'poll','code':code})
  while g['turn']>=0 and len(g['board'])<3:
   g=api(ids[g['turn']],{'type':'call','code':code,'seq':g['seq']})
  await page.set_viewport_size({'width':1440,'height':900});await page.wait_for_timeout(1500)
  center=await page.locator('.centerTable').bounding_box()
  await page.screenshot(path='/tmp/club-poker-flop.png',clip={'x':center['x']-90,'y':center['y']-60,'width':center['width']+180,'height':center['height']+120})
  # Fold remaining opponents to produce a real result modal.
  while g['turn']>=0:g=api(ids[g['turn']],{'type':'fold','code':code,'seq':g['seq']})
  await page.get_by_role('dialog',name='Hand result',exact=True).wait_for();await page.set_viewport_size({'width':390,'height':844});await page.screenshot(path='/tmp/club-result-mobile.png')
  assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth')
  await page.get_by_role('button',name='View table').click()
  await ctx.set_offline(True);await page.wait_for_selector('.connectionChai');await ctx.set_offline(False);await page.wait_for_selector('.connectionChai',state='hidden',timeout=15000)
  print('Poker 10 seats, controls, results, reconnect passed',flush=True)
  for mode in ['pool','surf']:
   id=str(uuid.uuid4());g=api(id,{'type':'create','mode':mode,'solo':True,'name':'Sai','gender':'Male','seconds':60})
   await page.evaluate('(id)=>localStorage.riverId=id',id);await page.goto(base+'/?table='+g['code']);await page.wait_for_selector('#club-room-tools .tableTools')
   await page.set_viewport_size({'width':1280,'height':720})
   if mode=='pool':
    await page.get_by_role('button',name='Start game',exact=True).click();await page.get_by_role('button',name='Shoot',exact=False).wait_for()
    await page.screenshot(path='/tmp/club-pool-playing-desktop.png')
    await page.set_viewport_size({'width':390,'height':844});await page.screenshot(path='/tmp/club-pool-playing-mobile.png')
    await page.get_by_role('button',name='Shoot',exact=False).click();await page.get_by_text('Balls in motion',exact=True).wait_for()
   else:
    await page.get_by_role('button',name='Paddle out',exact=False).wait_for(timeout=60000)
    await page.screenshot(path='/tmp/club-surf-lobby.png');await page.get_by_role('button',name='Paddle out',exact=False).click()
    await page.wait_for_selector('.surfExpanded');await page.wait_for_timeout(1200);await page.screenshot(path='/tmp/club-surf-heat.png')
    await page.set_viewport_size({'width':390,'height':844});await page.screenshot(path='/tmp/club-surf-mobile.png',timeout=120000)
   assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth'),mode
   print(mode,'playing passed',flush=True)
  print('Browser errors:',errors,'HTTP errors:',bad,flush=True);assert not errors;assert not bad
  await b.close()
asyncio.run(main())

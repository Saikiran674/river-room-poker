"""Run against a local server on port 18885. Does not touch production rooms."""
import asyncio,json,uuid,urllib.request,sys,os
from playwright.async_api import async_playwright
base=os.environ.get('SNOW_TEST_URL','http://127.0.0.1:18885');stage=sys.argv[1] if len(sys.argv)>1 else 'final'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=await browser.new_context(viewport={'width':1000,'height':740})
  user=str(uuid.uuid4());req=urllib.request.Request(base+'/api',json.dumps({'id':user,'type':'create','mode':'snow','solo':True,'name':'Visual Review','gender':'Male'}).encode(),{'Content-Type':'application/json'});room=json.load(urllib.request.urlopen(req))
  await ctx.add_init_script('localStorage.riverId='+json.dumps(user));page=await ctx.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  await page.goto(base+'/?table='+room['code']);button=page.get_by_role('button',name='Drop in',exact=True);await button.wait_for(timeout=90000);await button.click(timeout=90000)
  await page.wait_for_function("Number(document.querySelector('[data-speed]')?.textContent)>15",timeout=90000)
  await page.screenshot(path='/tmp/snow-'+stage+'.png',timeout=90000)
  if stage=='final':
   for quality in ['low','balanced','high','auto']:
    await page.get_by_label('Graphics quality').select_option(quality)
    if quality!='auto':await page.wait_for_function("document.querySelector('.summitGame canvas').dataset.quality === '"+quality+"'")
   await page.set_viewport_size({'width':390,'height':844});await page.wait_for_timeout(250);await page.screenshot(path='/tmp/snow-final-mobile.png',timeout=90000);assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth');print('Mobile fits',flush=True)
   await page.get_by_role('button',name='Full screen',exact=True).click();await page.get_by_role('button',name='Exit full screen',exact=True).wait_for();await page.get_by_role('button',name='Exit full screen',exact=True).click()
  print(stage,'errors',errors,flush=True);await browser.close();assert not errors
asyncio.run(main())

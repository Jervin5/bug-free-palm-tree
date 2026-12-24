"""Optional browser regression. Requires Playwright with Chromium. Starts a fresh temporary server."""
from playwright.sync_api import sync_playwright
from subprocess import Popen,PIPE
import os,secrets
admin=secrets.token_hex(16)
server=Popen(['node','server.mjs'],env={**os.environ,'PORT':'0','FORMA_DB':':memory:','FORMA_ADMIN':admin},stdout=PIPE,text=True)
server.stdout.readline()
url=server.stdout.readline().strip()
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--enable-unsafe-swiftshader'])
  errors=[]
  def visit():
   p=b.new_page(viewport={'width':1440,'height':1100})
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.set_default_timeout(12000)
   p.goto(url);p.wait_for_selector('article');return p
  def click(sel):
   p.locator(sel).first.click()
  def act(name):
   click('[data-act="'+name+'"]')
  def fill(**kw):
   for k,v in kw.items():p.fill('[name="'+k+'"]',v)
  def has(t):p.locator('dialog').get_by_text(t,exact=False).first.wait_for()
  p=visit();p.wait_for_timeout(950)
  for width in [360,390,768,1024,1440]:
   p.set_viewport_size({'width':width,'height':900 if width<800 else 1100})
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
   if width in [390,1440]:p.screenshot(path='previews/Shop-'+str(width)+'.png')
  p.screenshot(path='previews/Catalog.png',full_page=True)
  act('next');assert 'key count' in p.inner_text('h1');act('prev')
  click('#cats [data-cat="Audio"]');assert p.locator('article').count()==5
  click('#cats [data-cat="All"]')
  p.fill('#query','glide');assert p.locator('article').count()==1;p.fill('#query','')
  p.select_option('#sort','low');assert 'Daybreak' in p.locator('.name').first.inner_text()
  p.select_option('#sort','default');act('filter');click('#available');act('reset')
  print('PASS responsive layouts, slideshow, search, filters and sorting',flush=True)
  p.evaluate('window.scrollTo({top:0,behavior:"instant"})')
  click('.inspect');p.wait_for_selector('canvas:visible')
  act('right');act('spin');act('spin');click('dialog [data-act=save]')
  p.wait_for_selector('dialog .liked')
  p.wait_for_timeout(600);p.screenshot(path='previews/Studio.png')
  act('more');click('.info [data-act=add]');has('Shopping bag')
  act('minus');p.wait_for_selector('.quantity b:text("1")')
  fill(code='FORMA10');click('#coupon button');has('₹4,049')
  act('checkout');act('register')
  fill(name='Asha Demo',email='asha@example.com',password='DemoTesting123')
  click('#register button.primary');has('Shopping bag')
  act('checkout');fill(phone='9000000000',pin='560001',city='Bengaluru',street='Sample street 10')
  click('#checkout button.primary');has('Order confirmed')
  act('close');p.reload();p.wait_for_selector('article');act('wishlist');has('Pulse H1');act('close')
  print('PASS live 3D rotation, wishlist, bag, coupon, registration and checkout',flush=True)
  shopper=p;p=visit();act('account');fill(email='admin@forma.local',password=admin);click('#login button.primary')
  act('manage');act('edit');fill(stock='22');click('#product button.primary');has('22 units')
  act('close');act('account');click('dialog [data-act=orders]')
  for s in ['Packed','Shipped','Delivered']:
   has('Mark as '+s);act('advance')
  p.wait_for_selector('[data-act=advance]',state='detached')
  print('PASS independent manager session, inventory edit and shipping updates',flush=True)
  p=shopper;p.set_viewport_size({'width':390,'height':844})
  act('account');click('dialog [data-act=orders]');act('review');fill(body='Great sound');click('#review button.primary');has('My orders');act('close')
  click('.cardtext .add');p.wait_for_selector('#bag em');act('cart');act('checkout')
  assert p.input_value('[name=city]')=='Bengaluru'
  click('#checkout button.primary');has('Order confirmed');act('cancel');act('confirm');has('Cancelled')
  act('close');act('account');act('logout');p.wait_for_selector('dialog',state='hidden')
  assert not errors,errors
  print('PASS mobile review, saved address, cancellation and sign-out')
finally:server.terminate();server.wait()

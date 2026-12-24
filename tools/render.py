import os
from playwright.sync_api import sync_playwright
import base64
# From Forma run python -m http.server 5987 --bind 127.0.0.1 -d public in one terminal.
# In a second terminal run python tools/render.py with Playwright and Chromium installed.
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.goto('http://127.0.0.1:5987/catalog.js')
 n=p.evaluate("""async()=>{window.items=(await import('/catalog.js')).items;window.c=document.createElement('canvas');window.studio=(await import('/studio.js')).studio(c,true);return items.length}""")
 for i in range(n):
  x=p.evaluate("i=>{studio.load(items[i][3],items[i][4]);return c.toDataURL('image/webp',.95)}",i)
  open('public/img/'+str(i+1)+'.webp','wb').write(base64.b64decode(x.split(',')[1]))

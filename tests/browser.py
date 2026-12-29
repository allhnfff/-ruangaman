"""Run a local server and exercise user-visible behavior in isolated Chromium contexts."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import tempfile, os, subprocess, time

root=Path(__file__).resolve().parents[1]
out=root/'artifacts'
out.mkdir(exist_ok=True)
def serve(demo,folder,port):
    args=['node','server.mjs']+(['--demo'] if demo else [])
    env=dict(os.environ,PORT=str(port),DATA_DIR=folder,GOOGLE_CLIENT_ID='',GOOGLE_CLIENT_SECRET='',APP_ORIGIN='')
    p=subprocess.Popen(args,cwd=root,env=env,stdout=subprocess.PIPE,text=True,encoding='utf-8')
    code='' if demo else p.stdout.readline().strip().split()[-1]
    assert 'RuangAman' in p.stdout.readline()
    return p,code

def visit(browser,url,num=None,width=1280,height=820):
    page=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce').new_page()
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text[:200]) if 'Content Security Policy' in e.text or 'violates' in e.text else None)
    page.set_default_timeout(4500)
    page.goto(url+'#talk')
    page.wait_for_selector('#join')
    if num is not None:
        if type(num)==str:page.fill('#code',num)
        else:page.select_option('#actor',str(num))
        page.check('#consent')
        page.click('#enter')
        page.wait_for_selector('#owner:visible,#chat:visible')
        if not page.locator('#owner').is_visible(): page.wait_for_selector('#connected.live')
    return page

def op(page,action):
    page.locator(f'[data-op="{action}"]:visible').last.click()

def send(page,msg):
    page.fill('#message',msg)
    page.click('#send')
    expect(page.locator('.mine .bubble').last).to_have_text(msg)

def no_overflow(page):
    dw=page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    assert dw<=1,(page.viewport_size,dw)
    if page.locator('#chat').is_visible():
        assert page.locator('#send').bounding_box()['y']+48<=page.viewport_size['height']+1

errors=[]
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    proc,_=serve(True,tmp,4421)
    b=p.chromium.launch()
    try:
        url='http://127.0.0.1:4421/'
        login=visit(b,url)
        login.screenshot(path=out/'intro.png')
        op(login,'help')
        expect(login.locator('#content')).to_contain_text('SAPA 129')
        login.keyboard.press('Escape')
        alice=visit(b,url,0)
        bob=visit(b,url,1)
        teen=visit(b,url,3,375,780)
        mod=visit(b,url,5)
        for w,h in [(320,650),(375,740),(390,820),(768,840),(844,390),(1024,780),(1440,900)]:
            for v in (login,teen,mod):
                v.set_viewport_size({'width':w,'height':h})
                no_overflow(v)
        teen.set_viewport_size({'width':375,'height':740})
        teen.screenshot(path=out/'phone.png')
        alice.screenshot(path=out/'class.png')
        start=time.monotonic()
        send(alice,'Ada yang ingin belajar bareng?')
        expect(bob.locator('.bubble')).to_have_text('Ada yang ingin belajar bareng?')
        print('Group delivery and UI assertion (ms)',round((time.monotonic()-start)*1000),flush=True)
        send(bob,'Boleh. Kita mulai dari mana?')
        expect(alice.locator('.bubble')).to_have_count(2)
        send(alice,'Bagaimana kalau kita bahas cara mendukung teman?')
        expect(bob.locator('.bubble')).to_have_count(3)
        bob.screenshot(path=out/'group.png')
        expect(teen.locator('.bubble')).to_have_count(0)
        op(teen,'openSide')
        op(teen,'dm')
        expect(teen.locator('#roomList')).to_contain_text('ditutup')
        op(teen,'group')
        teen.locator('[data-id="motivation"]').click()
        expect(teen.locator('#title')).to_have_text('Motivation')
        send(teen,'Semoga harimu menyenangkan.')
        op(bob,'options')
        op(bob,'askDM')
        op(bob,'request')
        expect(alice.locator('#badge')).to_have_text('1')
        op(alice,'dm')
        op(alice,'accept')
        expect(alice.locator('#title')).to_have_text('Lili Senja')
        bob.locator('.rowRoom[data-id^="dm/"]').click()
        expect(bob.locator('#title')).to_have_text('Awan Teduh')
        send(alice,'Boleh mendengar ceritaku?')
        expect(bob.locator('.bubble')).to_have_text('Boleh mendengar ceritaku?')
        expect(mod.locator('#owner')).not_to_contain_text('Boleh mendengar ceritaku?')
        op(bob,'options')
        op(bob,'askReport')
        op(bob,'report')
        expect(mod.locator('#reports')).to_contain_text('Boleh mendengar ceritaku?')
        op(mod,'remove')
        expect(bob.locator('.bubble')).to_have_count(0)
        send(alice,'Terima kasih sudah membaca.')
        op(bob,'options')
        op(bob,'askBlock')
        op(bob,'block')
        expect(bob.locator('#title')).to_have_text('Education')
        expect(alice.locator('#title')).to_have_text('Education')
        expect(bob.locator('.bubble')).to_have_count(1)
        bob.fill('#message','nomor saya 0812 3456 7890')
        bob.click('#send')
        expect(bob.locator('#writeError')).to_contain_text('Peringatan')
        expect(bob.locator('.bubble')).to_have_count(1)
        op(bob,'profile')
        op(bob,'unblock')
        expect(bob.locator('.bubble')).to_have_count(3)
        print('PASS two adult contexts, minor, owner, DM, report, takedown, block and filter',flush=True)
    finally:
        b.close();proc.terminate();proc.wait()
    proc,code=serve(False,tmp,4422)
    b=p.chromium.launch()
    try:
        url='http://127.0.0.1:4422/'
        admin=visit(b,url,code)
        people=[]
        for n in range(2):
            op(admin,'invite')
            admin.check('#checked')
            op(admin,'issue')
            invitation=admin.locator('#issued').input_value()
            op(admin,'close')
            people.append(visit(b,url,invitation,390,844))
        send(people[0],'Halo teman belajar.')
        expect(people[1].locator('.bubble')).to_have_text('Halo teman belajar.')
        people[1].reload()
        expect(people[1].locator('.bubble')).to_have_text('Halo teman belajar.')
        people[1].screenshot(path=out/'pilot.png')
        expect(admin.locator('#people')).not_to_contain_text('Kode aktif')
        admin.screenshot(path=out/'admin.png')
        admin.locator('[data-op="pause"]').first.click()
        op(admin,'confirmPause')
        expect(people[1].locator('#join')).to_be_visible()
        op(admin,'resume')
        admin.locator('[data-op="renew"]').first.click()
        op(admin,'confirmRenew')
        renewed=admin.locator('#issued').input_value()
        assert renewed!=invitation
        returned=visit(b,url,renewed)
        expect(returned.locator('.bubble')).to_have_text('Halo teman belajar.')
        print('PASS persistent mode, enrollment, two invited users, reload and live suspension',flush=True)
    finally:
        b.close();proc.terminate();proc.wait()
assert not errors,errors
print('PASS no browser exceptions or CSP errors')

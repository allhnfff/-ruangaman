"""Portfolio flow with fictional data. Requires Python Playwright and Chromium."""
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
out = root / 'artifacts'
out.mkdir(exist_ok=True)
url = 'http://127.0.0.1:4423/'
errors = []


def new_page(browser, index=None):
    page = browser.new_page(viewport={'width': 1366, 'height': 865}, reduced_motion='reduce')
    page.set_default_timeout(15000)
    page.on('pageerror', lambda ex: errors.append(str(ex)))
    page.on('console', lambda c: errors.append(c.text[:150]) if 'Content Security Policy' in c.text else None)
    page.goto(url)
    page.wait_for_selector('.hero')
    if index is not None:
        page.click('#signin')
        page.select_option('#actor', str(index))
        page.check('#consent')
        page.click('#enter')
        page.wait_for_selector('#profile:visible')
    return page


def go(page, route):
    page.evaluate("r => location.hash=r", route)
    page.wait_for_selector('body[data-route="' + route + '"]')
    page.wait_for_selector('#portal .pad, #portal .hero, #portal .heading, #owner:visible, #chat:visible')


def main(browser):
    home = new_page(browser)
    home.screenshot(path=out / 'home.png')
    home.fill('#journal', 'Catatan lokal')
    home.locator('#paper').click()
    with home.expect_download() as dl:
        home.click('#download')
    assert dl.value.suggested_filename.endswith('.png')
    home.set_viewport_size({'width': 390, 'height': 850})
    home.evaluate('scrollTo(0,0)')
    home.screenshot(path=out / 'mobile.png')
    home.click('#navButton')
    home.click('#links a[href="#learn"]')
    expect(home.locator('.resource')).to_have_count(15)
    home.click('button:text-is("Jurnal")')
    expect(home.locator('.resource')).to_have_count(2)
    home.fill('#search', 'sleman')
    expect(home.locator('.resource')).to_have_count(1)
    print('PASS home, canvas export, mobile navigation and resources', flush=True)

    a = new_page(browser, 0)
    b = new_page(browser, 1)
    doctor = new_page(browser, 6)
    owner = new_page(browser, 5)
    owner.click('#editLetters')
    owner.fill('#copy', 'Salam dari tim uji')
    owner.click('#publish button')
    expect(owner.locator('#dialog')).not_to_be_visible()
    go(home, 'home')
    home.click('[data-letter="0"]')
    expect(home.locator('.letter')).to_contain_text('Salam dari tim uji')
    home.keyboard.press('Escape')
    go(a, 'learn')
    a.click('[data-save="0"]')
    expect(a.locator('[data-save="0"]')).to_have_text('Tersimpan')
    a.reload()
    a.click('button:text-is("Tersimpan"):not([data-save])')
    expect(a.locator('.resource')).to_have_count(1)
    go(a, 'mood')
    a.check('[name=score][value="4"]')
    a.fill('[name=memo]', 'Contoh hari yang tenang')
    a.click('#moodForm button')
    expect(a.locator('#moodList')).to_contain_text('Contoh hari yang tenang')
    a.wait_for_selector('#toast:empty', state='attached')
    a.screenshot(path=out / 'mood.png')
    go(b, 'mood')
    expect(b.locator('#moodList')).not_to_contain_text('Contoh hari yang tenang')
    go(a, 'help')
    a.check('#careForm [name=consent]')
    a.click('#careForm button')
    expect(doctor.locator('#requests')).to_contain_text('Awan Teduh')
    expect(doctor.locator('#requests')).not_to_contain_text('Contoh hari yang tenang')
    doctor.click('#requests button')
    doctor.fill('#answer textarea', 'Jadwal uji pagi')
    doctor.click('#answer button')
    expect(a.locator('#requests')).to_contain_text('Jadwal uji pagi')
    a.once('dialog', lambda d: d.accept())
    a.click('#requests button')
    expect(doctor.locator('#requests')).not_to_contain_text('Awan Teduh')
    print('PASS letters, favorites, mood and live consent withdrawal', flush=True)

    for width in (320, 375, 768, 1024, 1180):
        b.set_viewport_size({'width': width, 'height': 780})
        for route in ('home', 'games', 'learn', 'account', 'help', 'mood'):
            go(b, route)
            b.wait_for_selector('.hero, .heading')
            extra = b.evaluate('document.documentElement.scrollWidth - innerWidth')
            assert extra <= 1, (width, route, extra)
    print('PASS responsive pages at five widths', flush=True)
    home.close()
    owner.close()
    doctor.close()
    a.set_default_timeout(35000)
    b.set_default_timeout(35000)
    b.set_viewport_size({'width': 390, 'height': 844})
    go(a, 'games')
    go(b, 'games')
    expect(a.locator('.mapArt')).to_have_count(5)
    a.locator('.mapArt').evaluate_all('images => Promise.all(images.map(i=>i.decode()))')
    a.screenshot(path=out / 'lobby.png', full_page=True)
    a.click('[data-enter=garden][data-multi]')
    code = a.locator('#lobbyCode').inner_text()
    a.wait_for_selector('#world canvas')
    b.click('[data-join=garden]')
    b.fill('#roomCode', code)
    b.click('#joinRoom button')
    b.wait_for_selector('#world canvas')
    expect(a.locator('#players')).to_contain_text('Lili Senja', timeout=15000)
    a.click('#mapList summary')
    a.locator('#targets button').first.click()
    expect(b.locator('#points')).to_have_text('1 / 10', timeout=25000)
    a.click('#doIt')
    expect(b.locator('#points')).to_have_text('2 / 10', timeout=15000)
    a.click('#exitGame')
    expect(b.locator('#players')).to_have_text('Kamu', timeout=15000)
    b.click('#exitGame')
    print('PASS real WebGL and two synchronized players', flush=True)
    a.click('[data-enter=garden]:not([data-multi])')
    a.wait_for_selector('#world canvas')
    a.click('#mapList summary')
    for i in (0, 1, 2):
        a.locator('#targets button').nth(i).click()
        expect(a.locator('#points')).to_have_text(str(2*i+1)+' / 10', timeout=25000)
        a.click('#doIt')
        expect(a.locator('#points')).to_have_text(str(2*i+2)+' / 10', timeout=15000)
    a.click('#mapList summary')
    a.evaluate('scrollTo(0,0)')
    a.keyboard.down('ArrowDown')
    a.wait_for_timeout(780)
    a.keyboard.up('ArrowDown')
    a.screenshot(path=out / 'garden.png')
    a.click('#exitGame')
    for name in ('puzzle', 'draw', 'friendship', 'world'):
        a.click('[data-enter=' + name + ']:not([data-multi])')
        a.wait_for_selector('#world canvas')
        a.wait_for_timeout(400)
        a.screenshot(path=out / (name + '.png'))
        a.click('#exitGame')
    assert not errors, errors
    print('PASS five 3D scenes without page or CSP exceptions', flush=True)


if __name__ == '__main__':
    with sync_playwright() as playwright:
        proc = subprocess.Popen(['node', 'server.mjs', '--demo'], cwd=root, env=dict(os.environ, PORT='4423'), stdout=subprocess.PIPE)
        try:
            assert b'RuangAman' in proc.stdout.readline()
            browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
            try:
                main(browser)
            finally:
                browser.close()
        finally:
            proc.terminate()
            proc.wait()

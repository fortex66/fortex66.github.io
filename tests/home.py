"""Responsive portfolio, lazy entry, history, accessibility and the bilingual lamp tour."""
import os
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = os.environ.get('PORTFOLIO_URL', 'http://localhost:4173/dist/').rstrip('/')+'/'
out = Path(os.environ.get('SCREENSHOT_DIR', 'home-screenshots'))
out.mkdir(parents=True, exist_ok=True)
history = ['countryman','plc-ai','local-llm','vision','process','g90',
           'embedded','water','battery','viewer','smartfarm','journey']
tour = ['smartfarm','journey','battery','viewer','embedded','water',
        'process','vision','g90','local-llm','countryman','plc-ai']
featured = ['plc-ai','process','g90','water']
errors = []
expect.set_options(timeout=30000)


def track(page):
    page.set_default_timeout(90000)
    page.on('response', lambda r: errors.append((r.status,r.url)) if r.status >= 400 else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    page.add_init_script("""{
        window.contexts = 0;
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            if(kind.startsWith('webgl')) window.contexts++;
            return get.call(this,kind,...args);
        };
    }""")


def no_scene(page):
    requests = page.evaluate("performance.getEntriesByType('resource').map(e=>e.name)")
    assert not [s for s in requests if re.search(r'/(?:three\.|scene[-.]|twin/|assets/factory-|imgs/)',s)], requests
    assert page.evaluate("contexts") == 0


def check_language(page, lang):
    expect(page.locator('html')).to_have_attribute('lang', lang)
    expect(page.locator('#home .lang [aria-pressed=true]')).to_have_attribute('data-lang', lang)
    expect(page.locator('#home .role [lang]:visible')).to_have_attribute('lang', lang)


def language_preference(page):
    # An explicit URL overrides this visit without replacing the user's choice.
    page.goto(root)
    check_language(page, 'en')
    for choice, override in [('ko', 'en'), ('en', 'ko')]:
        page.locator(f'#home .lang [data-lang={choice}]').click()
        check_language(page, choice)
        assert page.evaluate("localStorage.getItem('portfolio-lang')") == choice
        page.reload()
        check_language(page, choice)
        page.goto(root + '?lang=' + override)
        check_language(page, override)
        page.goto(root)
        check_language(page, choice)
    no_scene(page)
    print('PASS English default, saved Korean and English choices, and direct language links')


def home_sizes(page):
    page.goto(root)
    check_language(page, 'en')
    assert page.evaluate("factoryState.mode==='home' && document.getElementById('tour').hidden")
    no_scene(page)
    for lang in ['ko','en']:
        page.locator('.lang [data-lang='+lang+']').click()
        for w,h in [(1440,900),(1280,720),(390,844),(360,800),(320,700),(355,800),(780,960),(1040,880)]:
            page.set_viewport_size({'width':w, 'height':h})
            page.evaluate('window.scrollTo(0,0); document.fonts.ready')
            prefix=f'{lang}-{w}'
            expect(page.locator('.timeline .record')).to_have_count(2)
            expect(page.locator('.education .record')).to_have_count(2)
            expect(page.locator('.highlight .glyph')).to_have_count(4)
            expect(page.locator('.questions article')).to_have_count(3)
            expect(page.locator('.linework [data-bay]')).to_have_count(12)
            assert page.locator('.highlight').evaluate_all('nodes=>nodes.map(n=>n.dataset.detail)')==featured
            assert page.locator('.highlight').evaluate_all('nodes=>nodes.map(n=>n.offsetTop)').count(
                page.locator('.highlight').first.evaluate('n=>n.offsetTop')) == (4 if w>1040 else 2 if w>=355 else 1)
            assert page.locator('#home').evaluate("""h=>document.documentElement.scrollWidth<=innerWidth &&
                [...h.querySelectorAll('.record,.questions article,.highlight')].every(el=>el.scrollWidth<=el.clientWidth+1)"""),prefix
            assert page.locator('.linework').evaluate("""el=> {
                const box=el.getBoundingClientRect();
                const bays=Array.from(el.querySelectorAll('[data-bay]'));
                return bays[0].getBoundingClientRect().left>=box.left && bays.at(-1).getBoundingClientRect().right<=box.right;
            }""")
            if w==1440: assert page.locator('.highlights').evaluate('el=>el.getBoundingClientRect().bottom<=900'),prefix
            if w==1280: assert page.locator('.education .record').first.evaluate('el=>el.getBoundingClientRect().bottom<=720'),prefix
            if w<=780:
                expect(page.locator('.drawing')).to_be_hidden()
                expect(page.locator('.menu')).to_be_visible()
            if w in (1440,1280,390,360,320):
                page.screenshot(path=out/(prefix+'-home.png'), full_page=True)
            toggle=page.locator('#history-toggle')
            toggle.click()
            expect(toggle).to_have_attribute('aria-expanded','true')
            rows=page.locator('.history-row')
            assert rows.evaluate_all('nodes=>nodes.map(n=>n.dataset.open)')==history
            assert rows.evaluate_all('nodes=>nodes.every(n=>n.querySelectorAll("svg").length===1 && n.lastElementChild.matches("svg") && n.scrollWidth<=n.clientWidth+1)'),prefix
            if w in (390,1440):
                page.evaluate('window.scrollTo(0,0)')
                rect=page.locator('#history').bounding_box()
                page.screenshot(path=out/(prefix+'-history.png'),full_page=True,
                                clip=dict(rect,x=0,width=w,height=rect['height']+24))
            page.locator('#fold-history').click()
            expect(toggle).to_have_attribute('aria-expanded','false')
            expect(toggle).to_be_focused()
    assert page.evaluate('new Set([...document.querySelectorAll("[id]")].map(el=>el.id)).size===document.querySelectorAll("[id]").length')
    no_scene(page)
    print('PASS bilingual responsive home and history, including exact breakpoints')


def text_routes(page):
    page.set_viewport_size({'width':390,'height':844})
    page.locator('.menu').click()
    page.locator('#nav a[href="#selected"]').click()
    expect(page.locator('.menu')).to_have_attribute('aria-expanded','false')
    expect(page).to_have_url(root+'#selected')
    page.locator('[data-detail=plc-ai]').click()
    expect(page.locator('#dialog-content')).to_contain_text('No equipment deployment')
    page.keyboard.press('Escape')
    expect(page.locator('[data-detail=plc-ai]')).to_be_focused()
    for section in ['home','career','selected','interests','reach','history','top']:
        page.goto(root+'#'+section)
        assert page.locator('#'+section).evaluate("""el=>['top','home'].includes(el.id)? scrollY===0 :
            el.getBoundingClientRect().top>=document.querySelector('#home header').offsetHeight-1"""),section
        if section=='history': expect(page.locator('#history')).to_be_visible()
    no_scene(page)
    for route in ['#list','#projects','#about','#contact','#experience','#identity','#invalid','#project/missing','#road/missing','#home']:
        page.goto(root+route)
        page.reload()
        expected='list' if route in ['#projects','#list'] else 'about' if route in ['#contact','#identity','#experience','#about'] else 'home'
        expect(page.locator('#portfolio')).to_have_attribute('data-mode',expected)
        if expected!='home':
            if route in ('#list','#about'):
                page.keyboard.press('Escape')
            else:
                page.locator('#return-home').click()
            expect(page.locator('#home')).to_be_visible()
        no_scene(page)
    print('PASS text routes, aliases, keyboard return and zero 3D assets/contexts')


def round_trip(browser,w,h):
    mobile=w<780
    page=browser.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
    track(page)
    page.goto(root)
    check_language(page, 'en')
    page.evaluate('document.fonts.ready')
    def choose(selector):
        target=page.locator(selector)
        target.tap() if mobile else target.click()
    choose('.lang [data-lang=ko]')
    choose('#history-toggle')
    choose('[data-sort=old]')
    choose('.lang [data-lang=en]')
    expect(page.locator('#history-toggle')).to_have_attribute('aria-expanded','true')
    expect(page.locator('[data-sort=old]')).to_have_attribute('aria-pressed','true')
    assert page.locator('.history-row').evaluate_all('nodes=>nodes.map(n=>n.dataset.open)')==history[::-1]
    assert page.evaluate('factoryStops.map(p=>p.id)')==tour
    choose('.lang [data-lang=ko]')
    choose('[data-sort=new]')
    choose('[data-open=countryman]')
    expect(page.locator('.contributions li')).to_have_count(4)
    expect(page.locator('#dialog-title')).to_have_text('MINI 컨트리맨')
    expect(page.locator('.dialog-close')).to_be_focused()
    for _ in range(5):
        page.keyboard.press('Tab')
        assert page.evaluate('document.activeElement.closest("dialog")!==null')
    choose('#dialog-language')
    expect(page.locator('#dialog-title')).to_have_text('MINI Countryman')
    choose('#dialog-language')
    page.locator('#project-dialog').evaluate('el=>el.scrollTop=0')
    page.screenshot(path=out/f'notes-{w}.png')
    no_scene(page)
    pos=page.evaluate('scrollY')
    choose('.inspect-cell')
    expect(page).to_have_url(root+'#project/countryman')
    page.wait_for_selector('.webgl-ready')
    expect(page.locator('#position')).to_have_text('05 / 06')
    expect(page.locator('#signals .readout span')).to_have_text(['GAP','FLUSH','MES'])
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','true')
    page.screenshot(path=out/f'countryman-detail-{w}.png')
    choose('#factory-back')
    expect(page).to_have_url(root+'#road/countryman')
    expect(page.locator('#position')).to_have_text('11 / 12')
    expect(page.locator('#dispatch')).to_be_hidden()
    page.screenshot(path=out/f'countryman-road-{w}.png')
    choose('#return-home')
    expect(page.locator('[data-open=countryman]')).to_be_focused()
    assert abs(page.evaluate('scrollY')-pos)<2,(pos,page.evaluate('scrollY'))
    expect(page.locator('#history-toggle')).to_have_attribute('aria-expanded','true')
    page.go_back()
    expect(page.locator('#position')).to_have_text('11 / 12')
    page.go_forward()
    expect(page.locator('#home')).to_be_visible()
    expect(page.locator('[data-open=countryman]')).to_be_focused()
    assert page.evaluate('contexts===1 && document.querySelectorAll("#identity-canvas").length===1')
    page.close()
    print(f'PASS {w} MINI history → notes → detail → road → restored document and history')


def delayed_entry(browser):
    page=browser.new_page(reduced_motion='reduce',viewport={'width':390,'height':844})
    track(page)
    held=[]
    page.route('**/scene-*.js',lambda r:held.append(r))
    page.goto(root)
    page.locator('.visit a[href="#road"]').click()
    for _ in range(100):
        if held:break
        page.wait_for_timeout(50)
    assert len(held)==1
    page.locator('#return-home').click()
    held[0].continue_()
    page.wait_for_load_state('networkidle')
    assert page.evaluate('contexts===0 && factoryState.mode==="home"')
    page.locator('.visit a[href="#overview"]').click()
    page.wait_for_selector('.webgl-ready')
    assert page.evaluate('contexts===1 && factoryState.mode==="factory"')
    assert len(held)==1
    page.keyboard.press('End')
    expect(page.locator('#bay-map [aria-current]')).to_have_attribute('data-stop','11')
    page.locator('.mode-nav [data-mode=road]').click()
    expect(page).to_have_url(root+'#road/plc-ai')
    page.go_back()
    expect(page.locator('#bay-map [aria-current]')).to_have_attribute('data-stop','11')
    page.close()
    print('PASS exit during module loading and re-entry with a single canvas')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader'])
        page=browser.new_page(reduced_motion='reduce', locale='ko-KR')
        track(page)
        language_preference(page)
        home_sizes(page)
        text_routes(page)
        page.close()
        round_trip(browser,1440,900)
        round_trip(browser,390,844)
        delayed_entry(browser)
        browser.close()
    assert not errors,errors
    print('PASS no browser errors or missing assets')

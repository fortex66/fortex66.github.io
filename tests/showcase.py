"""Shared factory, year navigation, deep links, signals and accessible project notes."""
import os
import re
from hashlib import sha256
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import expect, sync_playwright


def check_signals(page, plc=False):
    """Verify the three readouts and the leaders to their projected anchors."""
    tags = page.locator('#signals .readout')
    expect(page.locator('#signals')).to_be_visible()
    expect(tags).to_have_count(3)
    if plc:
        expect(tags.locator('span')).to_have_text(['GRIPPER', 'PART SENSOR', 'PLC'])
        expect(tags.locator('b')).to_have_text(['Open', 'Detected', 'Run'])
    width, height = page.viewport_size['width'], page.viewport_size['height']
    for tag in tags.all():
        expect(tag).to_be_visible()
        box = tag.bounding_box()
        assert box['x'] >= 0 and box['x'] + box['width'] <= width + 1, (width, box)
        assert box['y'] >= 0 and box['y'] + box['height'] <= height + 1, (height, box)
        assert tag.locator('b').inner_text().strip()
    assert page.locator('#signals svg').evaluate('''svg => {
        const paths = svg.querySelectorAll('path'), pins = svg.querySelectorAll('circle');
        return paths.length === 3 && pins.length === 3 && [...paths].every((path, i) => {
            const end = path.getPointAtLength(path.getTotalLength());
            const pin = pins[i];
            return path.getTotalLength() > 0 &&
                Math.hypot(end.x - pin.cx.baseVal.value, end.y - pin.cy.baseVal.value) < .1;
        });
    }''')


def record_image(request):
    image_url = request.url.split('?')[0]
    if re.search(r'\.(gif|webp|png|jpe?g|avif)$', image_url, re.I):
        images.append(image_url)

out=Path(os.environ.get('SCREENSHOT_DIR','/tmp/factory-floor-qa'));out.mkdir(parents=True,exist_ok=True)
url=os.environ.get('PORTFOLIO_URL','http://localhost:4173').rstrip('/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(120000)  # Allow software WebGL shader compilation in CI.
    expect.set_options(timeout=30000)  # A software-rendered frame can finish after the DOM updates.
    errors,images=[],[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',record_image)
    page.goto(url,wait_until='networkidle');page.wait_for_selector('.webgl-ready')
    expect(page.locator('.mode-nav button')).to_have_text(['FACTORY','LIST','ABOUT'])
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#signals')).to_be_hidden()
    expect(page.locator('#first-frame')).to_have_css('opacity','0')
    expect(page.locator('#cell-map button')).to_have_count(3)
    page.screenshot(path=str(out/'factory.png'))
    page.mouse.move(660,550)
    page.mouse.wheel(0,800)
    page.keyboard.press('PageDown')
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','factory')
    assert page.evaluate("!location.hash && scrollY === 0")
    expect(page.locator('#cell-map strong')).to_have_text(['2025 – Present','2020 – 2023','2018 – 2025'])
    expect(page.locator('#cell-map small')).to_have_text('+ 2024 contract')
    starts=['PLC AI Studio','Water Treatment SCADA','EV Battery Management']
    # Pick each model directly. One click opens its first project.
    for i,(x,y) in enumerate([(365,370),(720,391),(1085,420)]):
        page.mouse.click(x,y)
        expect(page.locator('#portfolio')).to_have_attribute('data-mode','project')
        expect(page.locator('#station-title')).to_have_text(starts[i])
        expect(page.locator('#signals')).to_be_visible()
        check_signals(page,plc=i==0)
        page.screenshot(path=str(out/f'period-{i}.png'))
        page.keyboard.press('Escape')
        expect(page.locator(f'#cell-map [data-zone="{i}"]')).to_be_focused()
        page.wait_for_function("() => !document.querySelector('#cell-map').hidden", polling='raf')
    # Keyboard access, project links and continuous previous/next between periods.
    page.keyboard.press('Enter')
    expect(page.locator('#station-title')).to_have_text(starts[2])
    page.keyboard.press('ArrowLeft')
    expect(page.locator('#station-title')).to_have_text('ForTex-Viewer')
    page.keyboard.press('ArrowRight')
    expect(page.locator('#station-title')).to_have_text(starts[2])
    page.locator('#sequence [data-stop="4"]').click()
    expect(page.locator('#station-title')).to_have_text('Variable Control Technology Development')
    page.locator('#project-next').click()
    expect(page.locator('#station-title')).to_have_text(starts[1])
    expect(page.locator('#station-category')).to_contain_text('2024 contract')
    expect(page.locator('#position')).to_have_text('06 / 11')
    page.go_back()
    expect(page.locator('#sequence [aria-current]')).to_have_attribute('data-stop','4')
    page.go_forward()
    expect(page.locator('#station-title')).to_have_text(starts[1])
    page.locator('#sequence [data-stop="10"]').click()
    page.locator('#project-next').click()
    expect(page.locator('#cell-map')).to_be_visible()
    page.locator('#cell-map [data-zone="0"]').click()
    expect(page.locator('#station-title')).to_have_text(starts[0])
    check_signals(page,plc=True)
    page.locator('#station-open').click()
    expect(page.locator('#dialog-title')).to_have_text('PLC AI Studio')
    page.keyboard.press('Escape')
    expect(page.locator('#station-open')).to_be_focused()
    page.locator('#factory-back').click()
    expect(page.locator('#cell-map')).to_be_visible()
    page.locator('.mode-nav [data-mode="list"]').click()
    assert page.locator('.project-row').count()==11
    assert page.locator('.era-heading h3').all_text_contents()==['SL Corporation','Industrial Automation Company','University Years']
    assert page.locator('.career-projects').nth(1).locator('.project-name').evaluate_all("nodes=>nodes.map(n=>n.dataset.project)")==['water','embedded','viewer']
    page.screenshot(path=str(out/'list.png'))
    for button in page.locator('.project-name').all():
        title=button.locator('h3').inner_text();button.click()
        if button.get_attribute('data-project')=='water':
            assert '2024.06 — 2024.09' in page.locator('#dialog-content').inner_text()
            assert 'Contract project commissioned by Industrial Automation Company' in page.locator('#dialog-content').inner_text()
        if button.get_attribute('data-project')=='viewer':
            assert '2021 · Industrial Automation Company' in page.locator('#dialog-content').inner_text()
        assert page.locator('#dialog-title').inner_text()==title
        assert page.locator('.system-flow').is_visible()
        assert page.locator('#dialog-content img').count()==0
        assert not re.search(r'[가-힣]',page.locator('#project-dialog').inner_text())
        page.keyboard.press('Escape')
        assert button.evaluate('e=>e===document.activeElement')
    page.locator('.locate-project[data-stop="5"]').click()
    assert page.locator('#station-title').inner_text()=='Water Treatment SCADA'
    page.screenshot(path=str(out/'water.png'))
    page.locator('.mode-nav [data-mode="about"]').click()
    about=page.locator('#about-panel').inner_text()
    for phrase in ['SL Corporation','Production Engineering Center','Software Developer','Computer Science','2018.03 — 2025.02']:
        assert phrase in about
    assert 'SA Team' not in about and 'Yeungnam' not in about
    for removed in ['RECOGNITION','CREDENTIALS','SQLD','Mentoring','Engineer Information Processing']:
        assert removed not in about
    page.screenshot(path=str(out/'about.png'))
    for w,h in [(320,568),(844,390),(568,320),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.locator('.mode-nav [data-mode="factory"]').click()
        page.wait_for_function("() => factoryState.portrait === (innerWidth <= innerHeight)")
        expect(page.locator('#cell-map')).to_be_visible()
        assert page.evaluate('''() => {
            const targets = document.querySelectorAll('#cell-map button, .site-header button, .factory-footer button:not([hidden])');
            return [...targets].every(el=>{
                const r=el.getBoundingClientRect();
                if (!r.width) return true;
                return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
                    el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            });
        }'''), (w,h)
        page.screenshot(path=str(out/f'map-{w}.png'))
    page.touchscreen.tap(120,444)
    expect(page.locator('#station-title')).to_have_text(starts[1])
    check_signals(page)
    page.screenshot(path=str(out/'mobile-water.png'))
    page.locator('#project-back').tap()
    expect(page.locator('#station-title')).to_have_text('Variable Control Technology Development')
    page.locator('#factory-back').tap()
    page.locator('#cell-map [data-zone="0"]').tap()
    expect(page.locator('#station-title')).to_have_text(starts[0])
    page.screenshot(path=str(out/'mobile-sl.png'))
    page.locator('#motion-toggle').tap()
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','false')
    before=sha256(page.locator('canvas').screenshot()).hexdigest()
    page.wait_for_timeout(500)
    assert before!=sha256(page.locator('canvas').screenshot()).hexdigest()
    page.locator('#motion-toggle').tap()
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','true')
    frozen=sha256(page.locator('canvas').screenshot()).hexdigest()
    page.wait_for_timeout(350)
    assert frozen==sha256(page.locator('canvas').screenshot()).hexdigest()
    page.close()

    # Direct links and browser history should also work when the renderer is absent.
    fallback=browser.new_page(has_touch=True,viewport={'width':390,'height':844})
    fallback.on('pageerror',lambda e:errors.append(str(e)))
    fallback.on('request',record_image)
    fallback.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a)}")
    fallback.goto(url+'/#list',wait_until='networkidle')
    expect(fallback.locator('.project-row')).to_have_count(11)
    assert fallback.evaluate("!performance.getEntriesByType('resource').some(r=>r.name.includes('three.'))")
    fallback.goto(url+'/#experience')
    expect(fallback.locator('#about-panel')).to_be_visible()
    fallback.goto(url+'/#cell/automation')
    fallback.wait_for_selector('.scene-unavailable',state='attached')
    expect(fallback.locator('#dialog-title')).to_have_text(starts[1])
    expect(fallback.locator('#motion-toggle')).to_be_hidden()
    fallback.keyboard.press('Escape')
    expect(fallback.locator('.project-name[data-project="water"]')).to_be_focused()
    fallback.locator('.wordmark').click()
    fallback.touchscreen.tap(126,575)
    expect(fallback.locator('#dialog-title')).to_have_text(starts[2])
    fallback.keyboard.press('Escape')
    expect(fallback.locator('#list-panel')).to_be_visible()
    fallback.goto(url+'/#project/water')
    expect(fallback.locator('#dialog-title')).to_have_text('Water Treatment SCADA')
    fallback.keyboard.press('Escape')
    fallback.locator('.mode-nav [data-mode="list"]').click()
    fallback.locator('.project-name[data-project="plc-ai"]').click()
    expect(fallback.locator('#dialog-title')).to_have_text('PLC AI Studio')
    assert not re.search(r'[가-힣]',fallback.locator('body').inner_text())
    allowed={urljoin(url+'/', 'assets/'+asset) for asset in ['factory-hall.webp','factory-hall-mobile.webp']}
    assert set(images)==allowed, set(images)
    assert not errors,errors
    browser.close()
    print('PASS factory picking, keyboard, touch, year selection and cross-period navigation, project notes, anchored sensor labels, mobile layouts, reduced motion, no project photos, deep links, history, WebGL fallback')

"""ROAD, factory overview, project inspections and accessible static fallbacks."""
import os
import re
from hashlib import sha256
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import expect, sync_playwright


ROAD_TITLES = [
    'PLC AI Studio', 'Local LLM × LabVIEW', 'G90 · GV90 Manufacturing Process Development',
    'Vision Robot Active Align', 'Variable Control Technology Development',
    'Water Treatment SCADA', 'Industrial Embedded Controllers', 'ForTex-Viewer',
    'EV Battery Management', 'JourneyMate', 'SmartFarm',
]
CHAPTER_STARTS = [0,5,8]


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


def check_road(page, index):
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','road')
    expect(page.locator('.mode-nav [data-mode="road"]')).to_have_attribute('aria-current','page')
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[index])
    expect(page.locator('#position')).to_have_text(f'{index+1:02} / 11')
    expect(page.locator('#sequence [aria-current]')).to_have_attribute('data-stop',str(index))
    expect(page.locator('#signals')).to_be_hidden()
    expect(page.locator('#cell-map')).to_be_hidden()
    if index:
        expect(page.locator('#road-cue')).to_be_hidden()


def check_controls(page):
    """Every displayed button fits the screen and receives a tap at its center."""
    blocked=page.evaluate("""() => {
        const targets=document.querySelectorAll(
            '#cell-map button, #bay-map button, .site-header button, .factory-footer button, #station-open');
        return [...targets].filter(el=>{
            const r=el.getBoundingClientRect();
            if(!r.width || !r.height)return false;
            return r.left<0 || r.top<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
                !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }).map(el=>el.id || el.getAttribute('aria-label') || el.textContent);
    }""")
    assert not blocked, (page.viewport_size,blocked)


def swipe(cdp,start,end):
    for event,y in [('touchStart',start),('touchMove',end),('touchEnd',None)]:
        cdp.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[{'x':150,'y':y}] if y else []})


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
    starts=[ROAD_TITLES[i] for i in CHAPTER_STARTS]
    expect(page.locator('.mode-nav button')).to_have_text(['ROAD','OVERVIEW','LIST','ABOUT'])
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#first-frame')).to_have_css('opacity','0')
    check_road(page,0)
    expect(page.locator('#road-cue')).to_be_visible()
    expect(page.locator('#sequence [data-stop]:visible')).to_have_count(11)
    assert page.locator('#sequence [data-stop]').evaluate_all(
        "marks => marks.map(mark => mark.getAttribute('aria-label'))") == ROAD_TITLES
    expect(page.locator('#position')).to_be_visible()
    expect(page.locator('#project-back')).to_be_hidden()
    expect(page.locator('#project-next')).to_be_hidden()
    check_controls(page)
    page.screenshot(path=str(out/'road.png'))

    # ROAD keeps the current stop while reading notes. A trackpad gesture
    # with a long tail of small deltas advances exactly once.
    page.locator('#station-open').click()
    expect(page.locator('#dialog-title')).to_have_text(starts[0])
    page.mouse.wheel(0,200)
    page.keyboard.press('Escape')
    expect(page.locator('#station-open')).to_be_focused()
    check_road(page,0)
    page.evaluate("""() => {
        window.dispatchEvent(new WheelEvent('wheel',{deltaY:100,ctrlKey:true}));
        for(let i=0;i<20;i++)window.dispatchEvent(new WheelEvent('wheel',{deltaY:10}));
    }""")
    check_road(page,1)
    page.mouse.wheel(0,-100)
    check_road(page,0)
    expect(page.locator('#road-cue')).to_be_hidden()

    # One continuous route across both career boundaries, with browser history.
    page.locator('#sequence [data-stop="4"]').click()
    page.mouse.wheel(0,100)
    check_road(page,5)
    expect(page).to_have_url(url+'/#road/water')
    page.go_back()
    check_road(page,4)
    page.go_forward()
    check_road(page,5)
    page.locator('#sequence [data-stop="7"]').click()
    page.keyboard.press('ArrowRight')
    check_road(page,8)
    page.keyboard.press('ArrowLeft')
    check_road(page,7)
    page.locator('#sequence [data-stop="10"]').click()
    check_road(page,10)
    page.locator('.wordmark').click()
    check_road(page,0)
    expect(page.locator('#road-cue')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page).to_have_url(url+'/#overview')
    expect(page.locator('#cell-map button')).to_have_count(3)
    page.screenshot(path=str(out/'factory.png'))
    page.mouse.move(660,550)
    page.mouse.wheel(0,800)
    page.keyboard.press('PageDown')
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','factory')
    assert page.evaluate("location.hash === '#overview' && scrollY === 0")
    expect(page.locator('#cell-map strong')).to_have_text(['2025 – Present','2020 – 2023','2018 – 2025'])
    expect(page.locator('#cell-map small')).to_have_text('+ 2024 contract')
    expect(page.locator('#cell-map em')).to_have_text(['01','02','03'])
    # OVERVIEW is the same assembly viewed from above. The scroll wheel
    # and keyboard move the one vehicle. Each footprint opens its project.
    expect(page.locator('#bay-map button')).to_have_count(11)
    expect(page.locator('#bay-map button[aria-current]')).to_have_attribute('data-stop','2')
    page.keyboard.press('End')
    expect(page.locator('#map-phase')).to_contain_text('Assembly complete')
    page.locator('.mode-nav [data-mode="road"]').click()
    check_road(page,10)
    expect(page.locator('#build-stage')).to_have_text('Assembly complete')
    page.keyboard.press('Escape')
    for i in [0,2,5,7,8]:
        button=page.locator(f'#bay-map [data-stop="{i}"]')
        button.hover()
        expect(page.locator('#map-instruction')).to_have_text(ROAD_TITLES[i])
        button.click()
        check_road(page,i)
        if i in CHAPTER_STARTS:
            page.screenshot(path=str(out/f'period-{i}.png'))
        page.keyboard.press('Escape')
        expect(page.locator('#bay-map [aria-current]')).to_have_attribute('data-stop',str(i))
        zone=sum(start<=i for start in CHAPTER_STARTS)-1
        expect(page.locator(f'#cell-map [data-zone="{zone}"]')).to_be_focused()
    # The overview date buttons and legacy links lead to the same stops.
    page.keyboard.press('Enter')
    check_road(page,8)
    page.goto(url+'/#factory')
    expect(page.locator('#cell-map')).to_be_visible()
    page.locator('#cell-map [data-zone="1"]').click()
    check_road(page,5)
    expect(page).to_have_url(url+'/#road/water')
    page.locator('.mode-nav [data-mode="factory"]').click()
    page.locator('.mode-nav [data-mode="road"]').click()
    check_road(page,5)
    page.keyboard.press('Home')
    check_road(page,0)
    page.goto(url+'/#cell/automation')
    check_road(page,5)
    page.keyboard.press('End')
    check_road(page,10)
    page.goto(url+'/#road/water')
    check_road(page,5)
    page.goto(url+'/#road')
    check_road(page,0)

    # The separate inspection view retains per-chapter navigation and
    # live readouts. Scrolling stops at the last chapter fixture.
    page.locator('#station-open').click()
    page.locator('#project-dialog .inspect-cell').click()
    expect(page).to_have_url(url+'/#project/plc-ai')
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','project')
    expect(page.locator('#position')).to_have_text('01 / 05')
    expect(page.locator('#sequence button:visible')).to_have_count(5)
    check_signals(page,plc=True)
    page.locator('#station-open').click()
    expect(page.locator('#dialog-title')).to_have_text('PLC AI Studio')
    page.mouse.wheel(0,200)
    page.keyboard.press('Escape')
    expect(page.locator('#station-open')).to_be_focused()
    expect(page.locator('#station-title')).to_have_text(starts[0])
    for i in range(1,5):
        page.wait_for_timeout(220)
        page.mouse.wheel(0,100)
        expect(page.locator('#position')).to_have_text(f'0{i+1} / 05')
        expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[i])
    page.wait_for_timeout(220)
    page.mouse.wheel(0,200)
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[4])
    expect(page.locator('#project-next')).to_have_text('Overview →')
    page.go_back()
    expect(page.locator('#sequence [aria-current]')).to_have_attribute('data-stop','3')
    page.go_forward()
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[4])
    page.locator('#sequence [data-stop="2"]').click()
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[2])
    page.locator('#factory-back').click()
    check_road(page,2)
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
    expect(page).to_have_url(url+'/#project/water')
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','project')
    expect(page.locator('#station-title')).to_have_text(starts[1])
    check_signals(page)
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
        page.locator('.wordmark').click()
        page.wait_for_function("() => factoryState.portrait === (innerWidth <= innerHeight)")
        check_road(page,0)
        expect(page.locator('#sequence [data-stop]:visible')).to_have_count(11)
        expect(page.locator('#position')).to_be_visible()
        check_controls(page)
        page.screenshot(path=str(out/f'road-{w}.png'))
        page.locator('.mode-nav [data-mode="factory"]').click()
        expect(page.locator('#cell-map')).to_be_visible()
        check_controls(page)
        page.screenshot(path=str(out/f'map-{w}.png'))
    page.locator('#bay-map [data-stop="5"]').tap()
    check_road(page,5)
    page.screenshot(path=str(out/'mobile-water.png'))
    cdp=page.context.new_cdp_session(page)
    swipe(cdp,320,430)
    check_road(page,4)
    swipe(cdp,430,320)
    check_road(page,5)
    page.locator('#station-open').tap()
    expect(page.locator('#dialog-title')).to_have_text(starts[1])
    page.keyboard.press('Escape')
    page.locator('.wordmark').tap()
    check_road(page,0)
    page.screenshot(path=str(out/'mobile-sl.png'))

    page.goto(url+'/#project/water')
    expect(page.locator('#station-category')).to_contain_text('2024 Contract')
    check_signals(page)
    swipe(cdp,430,320)
    expect(page.locator('#station-title')).to_have_text('Industrial Embedded Controllers')
    page.locator('#project-back').tap()
    expect(page.locator('#station-title')).to_have_text(starts[1])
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
    fallback.goto(url)
    fallback.wait_for_selector('.scene-unavailable',state='attached')
    check_road(fallback,0)
    expect(fallback.locator('#first-frame')).to_be_visible()
    assert fallback.locator('#first-frame').evaluate(
        "img=>img.naturalWidth>0 && img.currentSrc.endsWith('/factory-road-mobile.webp')")
    expect(fallback.locator('#motion-toggle')).to_be_hidden()
    fallback.locator('#station-open').tap()
    expect(fallback.locator('#dialog-title')).to_have_text(starts[0])
    expect(fallback.locator('#project-dialog .inspect-cell')).to_have_count(0)
    fallback.keyboard.press('Escape')
    expect(fallback.locator('#station-open')).to_be_focused()

    # Exercise normal-motion wheel pacing independently of GPU frame times.
    assert fallback.evaluate('''() => {
        let now=5000;
        const send=(step,deltaY=100)=>{
            now+=step;
            dispatchEvent(new WheelEvent('wheel',{deltaY}));
            return factoryState.active;
        };
        performance.now=()=>now;
        try {
            return [send(0,16),send(40,32),send(310),send(400),send(730),
                    send(300),send(20,-100),send(35,-100)];
        } finally {
            delete performance.now;
        }
    }''') == [0,1,1,1,1,2,1,1]

    # Each overview date opens the chapter's first project notes without WebGL.
    for i,route in enumerate(['overview','factory','overview']):
        fallback.goto(url+'/#'+route)
        expect(fallback.locator('#cell-map')).to_be_visible()
        fallback.locator(f'#cell-map [data-zone="{i}"]').tap()
        expect(fallback.locator('#dialog-title')).to_have_text(starts[i])
        fallback.keyboard.press('Escape')
        expect(fallback.locator('#list-panel')).to_be_visible()
    for route in ['cell/automation','project/water']:
        fallback.goto(url+'/#'+route)
        expect(fallback.locator('#dialog-title')).to_have_text(starts[1])
        fallback.keyboard.press('Escape')
        expect(fallback.locator('.project-name[data-project="water"]')).to_be_focused()
    fallback.locator('.mode-nav [data-mode="list"]').click()
    fallback.locator('.project-name[data-project="plc-ai"]').click()
    expect(fallback.locator('#dialog-title')).to_have_text('PLC AI Studio')
    assert not re.search(r'[가-힣]',fallback.locator('body').inner_text())
    posters={urljoin(url+'/', 'assets/factory-'+name+'.webp') for name in ('road','road-mobile')}
    allowed=posters | {urljoin(url+'/', 'assets/factory-'+name+'.webp') for name in ('works','works-mobile')}
    assert posters <= set(images) <= allowed, set(images)
    assert not errors,errors
    browser.close()
    print('PASS ROAD navigation across periods, shared overhead station selection, keyboard, touch swipes, year selection, gesture locking, inspection bounds, project notes, anchored sensor labels, mobile layouts, reduced motion, no project photos, deep links, history, WebGL fallback')

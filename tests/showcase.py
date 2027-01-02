"""ROAD, factory overview, project inspections and accessible static fallbacks."""
import os
import re
from hashlib import sha256
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import expect, sync_playwright


ROAD_TITLES = [
    'SmartFarm', 'JourneyMate', 'EV Battery Management',
    'ForTex-Viewer Web', 'Jigger Dyeing Machine HMI', 'Water Treatment SCADA',
    'Variable Dispensing Control', 'Active Align Equipment',
    'Genesis G90 & GV90 Lamp Assembly', 'Local LLM × LabVIEW', 'MINI Countryman', 'PLC AI Studio',
]
PERIODS = [
    'Fall 2023', '2023', '2023.09 – 2024.06', '2024', '2024.09 – 2025.03',
    '2024.06 – 2024.09', '2026', '2026', 'SL · 2025.07 – 2026.12', '2026', 'Late 2026', '2026',
]
EXTRA_FACTS = {
    'water': ('Team', 'Team of three, in collaboration with the controls team'),
    'process': ('Status', 'Testing complete · No production deployment'),
    'vision': ('Models', 'Genesis G90, GV90 and GV70, Kia EV4'),
    'local-llm': ('Status', 'Prototype · No field deployment'),
    'plc-ai': ('Status', 'Latest checks and performance not yet evaluated. No equipment deployment.'),
}
CHAPTER_STARTS = [0, 3, 6]
CHAPTER_IDS = [
    ['smartfarm', 'journey', 'battery'],
    ['viewer', 'embedded', 'water'],
    ['process', 'vision', 'g90', 'local-llm', 'countryman', 'plc-ai'],
]
ROAD_IDS = [project for chapter in CHAPTER_IDS for project in chapter]
LAST = len(ROAD_IDS) - 1
SIGNAL_LABELS = {
    'smartfarm': ['GROWER', 'MARKET', 'BUYER'],
    'journey': ['DISCOVER', 'COMMUNITY', 'TRAVEL GROUP'],
    'battery': ['BMS', 'FAN PWM', 'REMOTE'],
    'viewer': ['LS PLC', 'TEMPERATURE', 'SETPOINT'],
    'embedded': ['BOARD', 'FIRMWARE', 'DYE BATH'],
    'water': ['INLET', 'PUMP', 'REMOTE'],
    'process': ['NOZZLE', 'FEEDBACK', 'FLOW'],
    'vision': ['ALIGN', 'X OFFSET', 'FOCUS'],
    'g90': ['ROBOT L', 'LAMP', 'ROBOT R'],
    'local-llm': ['LABVIEW', 'ROUTE', 'LOCAL LLM'],
    'countryman': ['GAP', 'FLUSH', 'MES'],
    'plc-ai': ['GRIPPER', 'PART SENSOR', 'PLC'],
}


def check_signals(page, project):
    """Verify the three readouts and the leaders to their projected anchors."""
    tags = page.locator('#signals .readout')
    expect(page.locator('#signals')).to_be_visible()
    expect(tags).to_have_count(3)
    expect(tags.locator('span')).to_have_text(SIGNAL_LABELS[project])
    if project == 'plc-ai':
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
    expect(page.locator('#station-card')).to_have_attribute('data-project', ROAD_IDS[index])
    zone = sum(start <= index for start in CHAPTER_STARTS) - 1
    expect(page.locator('#portfolio')).to_have_attribute('data-zone', str(zone))
    expect(page.locator('#position')).to_have_text(f'{index+1:02} / {len(ROAD_IDS)}')
    expect(page.locator('#sequence [aria-current]')).to_have_attribute('data-stop',str(index))
    expect(page.locator('#signals')).to_be_hidden()
    expect(page.locator('#cell-map')).to_be_hidden()
    if index:
        expect(page.locator('#road-cue')).to_be_hidden()
    if ROAD_IDS[index] == 'countryman':
        expect(page.locator('#build-stage')).to_have_text('Bumper fitting')
        expect(page.locator('#dispatch')).to_be_hidden()
        expect(page.locator('#inspection')).to_be_hidden()
    elif index == LAST:
        expect(page.locator('#build-stage')).to_have_text('Final inspection')


def check_map(page):
    """Match the actual touch targets to the 11 m pitch of the 27 m wide floor."""
    expect(page.locator('#bay-map button')).to_have_count(len(ROAD_IDS))
    assert page.locator('#line-map').evaluate("""(map, titles) => {
        const portrait = innerWidth <= innerHeight;
        const rect = map.getBoundingClientRect();
        const [axis, size, cross] = portrait ? ['top','height','width'] : ['left','width','height'];
        const pitch = rect[size] / titles.length;
        if (Math.abs(rect[cross] - pitch * 27 / 11) > 1) return false;
        return [...map.querySelectorAll('#bay-map button')].every((button, i) => {
            const box = button.getBoundingClientRect();
            return +button.dataset.stop === i && button.getAttribute('aria-label').includes(titles[i]) &&
                Math.abs(box[axis] - rect[axis] - i*pitch) < 1 && Math.abs(box[size] - pitch) < 1 &&
                Math.abs(box[cross] - rect[cross]) < 1;
        });
    }""", ROAD_TITLES), page.viewport_size
    check_controls(page)


def check_notes(page, index):
    """ROAD, LIST and fallback notes must use the same project as the 3D view."""
    project = ROAD_IDS[index]
    expect(page.locator('#dialog-title')).to_have_text(ROAD_TITLES[index])
    notes = page.locator('#dialog-content')
    assert notes.locator('.dialog-summary').inner_text().strip()
    assert notes.locator('.project-description').inner_text().strip()
    tasks, flow, tools, links = page.evaluate("""i => {
        const {tasks,flow,stack,links=[]} = factoryStops[i];
        return [tasks,flow,stack,links.map(link=>link.url)];
    }""", index)
    assert 3 <= len(tasks) <= 4 and all(tasks), project
    expect(notes.locator('.contributions li')).to_have_text(tasks)
    expect(notes.locator('.system-flow small')).to_have_text(['01','02','03','04'])
    assert len(flow) == 4 and all(flow)
    for item, label in zip(notes.locator('.system-flow li').all(), flow):
        expect(item).to_contain_text(label)
    facts = [('Employment' if project == 'g90' else 'Period', PERIODS[index])]
    if project in EXTRA_FACTS:
        facts.append(EXTRA_FACTS[project])
    assert tools and all(tools)
    facts.append(('Tools', ' · '.join(tools)))
    expect(notes.locator('dt')).to_have_text([label for label, _ in facts])
    expect(notes.locator('dd')).to_have_text([value for _, value in facts])
    urls = notes.locator('.project-links a').evaluate_all("nodes => nodes.map(a=>a.href)")
    assert urls == links and all(u.startswith('https://') for u in urls), (project, urls)
    if project in ('smartfarm','journey','viewer','water','battery'):
        assert any(u.startswith('https://github.com/fortex66/') for u in urls), project
    if project == 'local-llm':
        assert all(word in ' '.join(tasks) for word in ['spoken', 'written Korean', 'Python', 'LabVIEW'])
    if project == 'water':
        assert 'Measured reconnection times using server logs' in tasks
    if project == 'countryman':
        assert len(tasks) == 4 and all(word in ' '.join(tasks) for word in
            ['traceability', 'I/O', 'gap and flush', 'laser marking'])
    assert notes.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    expect(notes.locator('img')).to_have_count(0)
    assert not re.search(r'[가-힣]',page.locator('#project-dialog').inner_text())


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
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    page.on('request',record_image)
    page.add_init_script("localStorage.setItem('portfolio-lang','en')")
    page.goto(url+'/#road',wait_until='networkidle');page.wait_for_selector('.webgl-ready')
    assert page.evaluate("factoryState.lang") == 'en'
    assert page.evaluate("factoryStops.map(p=>p.id)") == ROAD_IDS
    assert page.evaluate("factoryStops.filter(p=>p.isExit).map(p=>p.id)") == ['plc-ai']
    assert page.evaluate("factoryStops.map(p=>p.order)") == [i for chapter in CHAPTER_IDS for i in range(len(chapter))]
    starts=[ROAD_TITLES[i] for i in CHAPTER_STARTS]
    expect(page.locator('.mode-nav button')).to_have_text(['ROAD','OVERVIEW','LIST','ABOUT'])
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#first-frame')).to_have_css('opacity','0')
    check_road(page,0)
    expect(page.locator('#road-cue')).to_be_visible()
    expect(page.locator('#sequence [data-stop]:visible')).to_have_count(len(ROAD_IDS))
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
    page.locator('#sequence [data-stop="2"]').click()
    page.mouse.wheel(0,100)
    check_road(page,3)
    expect(page).to_have_url(url+'/#road/viewer')
    page.go_back()
    check_road(page,2)
    page.go_forward()
    check_road(page,3)
    page.locator('#sequence [data-stop="5"]').click()
    page.keyboard.press('ArrowRight')
    check_road(page,6)
    expect(page).to_have_url(url+'/#road/process')
    page.keyboard.press('ArrowLeft')
    check_road(page,5)
    expect(page).to_have_url(url+'/#road/water')
    page.locator('#sequence [data-stop="9"]').click()
    check_road(page,9)
    for key,i in [('ArrowRight',10),('ArrowRight',11),('ArrowLeft',10),('ArrowLeft',9)]:
        page.keyboard.press(key)
        check_road(page,i)
        expect(page).to_have_url(url+'/#road/'+ROAD_IDS[i])
    page.locator(f'#sequence [data-stop="{LAST}"]').click()
    check_road(page,LAST)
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
    expect(page.locator('#cell-map strong')).to_have_text(['2018 – 2025','2020 – 2023','2025 – 2026'])
    assert 'contract' not in page.locator('#cell-map').inner_text().lower()
    expect(page.locator('#cell-map em')).to_have_text(['01','02','03'])
    # OVERVIEW is the same assembly viewed from above. The scroll wheel
    # and keyboard move the one vehicle. Each footprint opens its project.
    check_map(page)
    expect(page.locator('#bay-map button[aria-current]')).to_have_attribute('data-stop','2')
    page.keyboard.press('End')
    expect(page.locator('#map-phase')).to_contain_text('Final inspection')
    page.locator('.mode-nav [data-mode="road"]').click()
    check_road(page,LAST)
    page.keyboard.press('Escape')
    for i in [0,2,3,5,10,LAST,6]:
        button=page.locator(f'#bay-map [data-stop="{i}"]')
        button.hover()
        expect(page.locator('#map-instruction')).to_have_text(ROAD_TITLES[i])
        if ROAD_IDS[i] == 'countryman':
            expect(page.locator('#map-phase')).to_contain_text('Bumper fitting')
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
    check_road(page,6)
    page.goto(url+'/#factory')
    expect(page.locator('#cell-map')).to_be_visible()
    page.locator('#cell-map [data-zone="1"]').click()
    check_road(page,3)
    expect(page).to_have_url(url+'/#road/viewer')
    page.locator('.mode-nav [data-mode="factory"]').click()
    page.locator('.mode-nav [data-mode="road"]').click()
    check_road(page,3)
    page.keyboard.press('Home')
    check_road(page,0)
    page.goto(url+'/#cell/undergraduate')
    check_road(page,0)
    page.goto(url+'/#cell/automation')
    check_road(page,3)
    page.keyboard.press('End')
    check_road(page,LAST)
    page.goto(url+'/#road/water')
    check_road(page,5)
    page.goto(url+'/#road')
    check_road(page,0)

    # The separate inspection view retains per-chapter navigation and
    # live readouts. Scrolling stops at the last chapter fixture.
    page.locator('#station-open').click()
    page.locator('#project-dialog .inspect-cell').click()
    expect(page).to_have_url(url+'/#project/smartfarm')
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','project')
    expect(page.locator('#position')).to_have_text('01 / 03')
    expect(page.locator('#sequence button:visible')).to_have_count(3)
    check_signals(page,'smartfarm')
    for i in (1,2):
        page.keyboard.press('ArrowRight')
        expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[i])
        check_signals(page,ROAD_IDS[i])
    page.keyboard.press('ArrowRight')
    expect(page.locator('#position')).to_have_text('03 / 03')
    expect(page.locator('#project-next')).to_have_text('Overview →')

    page.goto(url+'/#cell/sl')
    check_road(page,6)
    page.locator('#station-open').click()
    page.locator('#project-dialog .inspect-cell').click()
    expect(page).to_have_url(url+'/#project/process')
    expect(page.locator('#position')).to_have_text('01 / 06')
    expect(page.locator('#sequence button:visible')).to_have_count(6)
    check_signals(page,'process')
    page.locator('#station-open').click()
    expect(page.locator('#dialog-title')).to_have_text(starts[2])
    page.mouse.wheel(0,200)
    page.keyboard.press('Escape')
    expect(page.locator('#station-open')).to_be_focused()
    expect(page.locator('#station-title')).to_have_text(starts[2])
    for i in range(7,len(ROAD_IDS)):
        page.wait_for_timeout(220)
        page.mouse.wheel(0,100)
        expect(page.locator('#position')).to_have_text(f'{i-CHAPTER_STARTS[2]+1:02} / 06')
        expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[i])
        expect(page).to_have_url(url+'/#project/'+ROAD_IDS[i])
        check_signals(page,ROAD_IDS[i])
    page.wait_for_timeout(220)
    page.mouse.wheel(0,200)
    expect(page).to_have_url(url+'/#project/plc-ai')
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[LAST])
    expect(page.locator('#project-next')).to_have_text('Overview →')
    page.go_back()
    expect(page.locator('#sequence [aria-current]')).to_have_attribute('data-stop','10')
    expect(page.locator('#position')).to_have_text('05 / 06')
    check_signals(page,'countryman')
    page.go_forward()
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[LAST])
    page.locator('#sequence [data-stop="8"]').click()
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[8])
    page.locator('#factory-back').click()
    check_road(page,8)
    page.locator('.mode-nav [data-mode="list"]').click()
    catalog=page.locator('#list-panel')
    expect(catalog.locator('.project-row')).to_have_count(len(ROAD_IDS))
    expect(catalog.locator('.era-heading h3')).to_have_text(['Yeungnam University','Industrial Automation Company','SL Corporation'])
    expect(catalog.locator('.project-name h3')).to_have_text(ROAD_TITLES)
    for i,chapter in enumerate(CHAPTER_IDS):
        buttons=catalog.locator('.career-projects').nth(i).locator('.project-name')
        assert buttons.evaluate_all("nodes=>nodes.map(n=>n.dataset.project)")==chapter
    page.screenshot(path=str(out/'list.png'))
    for i, button in enumerate(catalog.locator('.project-name').all()):
        button.click()
        check_notes(page,i)
        page.keyboard.press('Escape')
        expect(button).to_be_focused()
    catalog.locator('.locate-project[data-stop="5"]').click()
    expect(page).to_have_url(url+'/#project/water')
    expect(page.locator('#portfolio')).to_have_attribute('data-mode','project')
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[5])
    expect(page.locator('#position')).to_have_text('03 / 03')
    check_signals(page,'water')
    page.screenshot(path=str(out/'water.png'))
    for i in (4,3):
        page.keyboard.press('ArrowLeft')
        expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[i])
        check_signals(page,ROAD_IDS[i])
    page.locator('.mode-nav [data-mode="about"]').click()
    about=page.locator('#about-panel')
    for phrase in ['SL Corporation','Production Technology Research Institute · FA Team','2025.07 – 2026.12',
                   'Industrial Automation Company','Development Team · Controls Software Developer','2020.10 – 2023.06',
                   'DGIST','Starting spring 2027','M.S. in Artificial Intelligence','Yeungnam University',
                   'Bachelor’s degree in Information and Communication Engineering','2018.03 – 2025.02']:
        expect(about).to_contain_text(phrase)
    for removed in ['RECOGNITION','CREDENTIALS','SQLD','Mentoring','Engineer Information Processing',
                    'SA Team','Present','Production Engineering Center','2024.06','2024.09']:
        assert removed.lower() not in about.inner_text().lower()
    for link in ['https://github.com/fortex66','https://fortex66.tistory.com/']:
        expect(about.locator(f'a[href="{link}"]')).to_be_visible()
    page.screenshot(path=str(out/'about.png'))
    for w,h in [(1280,720),(320,568),(844,390),(568,320),(360,800),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.locator('.wordmark').click()
        page.wait_for_function("() => factoryState.portrait === (innerWidth <= innerHeight)")
        check_road(page,0)
        expect(page.locator('#sequence [data-stop]:visible')).to_have_count(len(ROAD_IDS))
        expect(page.locator('#position')).to_be_visible()
        check_controls(page)
        page.screenshot(path=str(out/f'road-{w}.png'))
        page.locator('.mode-nav [data-mode="factory"]').click()
        expect(page.locator('#cell-map')).to_be_visible()
        check_map(page)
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
    expect(page.locator('#dialog-title')).to_have_text(ROAD_TITLES[5])
    page.keyboard.press('Escape')
    page.locator('.wordmark').tap()
    check_road(page,0)
    page.screenshot(path=str(out/'mobile-smartfarm.png'))
    page.locator('#sequence [data-stop="10"]').tap()
    check_road(page,10)
    page.screenshot(path=str(out/'mobile-countryman.png'))
    swipe(cdp,430,320)
    check_road(page,LAST)
    page.screenshot(path=str(out/'mobile-sl.png'))
    swipe(cdp,320,430)
    check_road(page,10)
    page.locator('#station-open').tap()
    check_notes(page,10)
    page.locator('#project-dialog .inspect-cell').tap()
    expect(page).to_have_url(url+'/#project/countryman')
    expect(page.locator('#position')).to_have_text('05 / 06')
    check_signals(page,'countryman')
    page.locator('#project-next').tap()
    expect(page.locator('#position')).to_have_text('06 / 06')
    check_signals(page,'plc-ai')
    page.locator('#project-back').tap()
    check_signals(page,'countryman')
    page.locator('#factory-back').tap()
    check_road(page,10)

    # Independently resolve every public project ID in both 3D modes.
    for i,project in enumerate(ROAD_IDS):
        page.goto(url+'/#road/'+project)
        check_road(page,i)
        page.goto(url+'/#project/'+project)
        expect(page.locator('#portfolio')).to_have_attribute('data-mode','project')
        expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[i])
        check_signals(page,project)

    page.goto(url+'/#project/water')
    expect(page.locator('#station-category')).to_have_text('Industrial Automation Company / 2024.06 – 2024.09')
    check_signals(page,'water')
    swipe(cdp,320,430)
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[4])
    page.locator('#project-back').tap()
    expect(page.locator('#station-title')).to_have_text(starts[1])
    page.locator('#project-next').tap()
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[4])
    page.locator('#project-next').tap()
    expect(page.locator('#station-title')).to_have_text(ROAD_TITLES[5])
    page.locator('#motion-toggle').tap()
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','false')
    canvas=page.locator('#identity-canvas')
    before=sha256(canvas.screenshot()).hexdigest()
    page.wait_for_timeout(500)
    assert before!=sha256(canvas.screenshot()).hexdigest()
    page.locator('#motion-toggle').tap()
    expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed','true')
    frozen=sha256(canvas.screenshot()).hexdigest()
    page.wait_for_timeout(350)
    assert frozen==sha256(canvas.screenshot()).hexdigest()
    page.close()

    # Direct links and browser history should also work when the renderer is absent.
    fallback=browser.new_page(has_touch=True,viewport={'width':390,'height':844})
    earlier_images=len(images)
    fallback.on('pageerror',lambda e:errors.append(str(e)))
    fallback.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    fallback.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    fallback.on('request',record_image)
    fallback.add_init_script("localStorage.setItem('portfolio-lang','en')")
    fallback.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a)}")
    fallback.goto(url+'/#list',wait_until='networkidle')
    expect(fallback.locator('#list-panel .project-row')).to_have_count(len(ROAD_IDS))
    assert fallback.evaluate("!performance.getEntriesByType('resource').some(r=>r.name.includes('three.'))")
    fallback.goto(url+'/#projects')
    expect(fallback.locator('#list-panel')).to_be_visible()
    for alias in ['experience','about','identity','contact']:
        fallback.goto(url+'/#'+alias)
        expect(fallback.locator('#about-panel')).to_be_visible()
    assert len(images) == earlier_images, images[earlier_images:]
    fallback.goto(url+'/#road')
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
    routes=[('cell/automation',3)] + [('project/'+project,i) for i,project in enumerate(ROAD_IDS)]
    for route,i in routes:
        fallback.goto(url+'/#'+route)
        check_notes(fallback,i)
        expect(fallback.locator('#project-dialog .inspect-cell')).to_have_count(0)
        fallback.keyboard.press('Escape')
        expect(fallback.locator(f'#list-panel .project-name[data-project="{ROAD_IDS[i]}"]')).to_be_focused()
    fallback.locator('.mode-nav [data-mode="list"]').click()
    fallback.locator('#list-panel .project-name[data-project="plc-ai"]').click()
    expect(fallback.locator('#dialog-title')).to_have_text('PLC AI Studio')
    assert not re.search(r'[가-힣]',fallback.locator('body').inner_text())
    posters={urljoin(url+'/', 'assets/factory-'+name+'.webp') for name in ('road','road-mobile')}
    allowed=posters | {urljoin(url+'/', 'assets/factory-'+name+'.webp') for name in ('works','works-mobile')}
    assert posters <= set(images) <= allowed, set(images)
    assert not errors,errors
    browser.close()
    print('PASS 12 ROAD and project routes, bumper/final inspection split, overhead selection, keyboard, touch swipes, year selection, gesture locking, inspection bounds, project notes and links, anchored sensor labels, mobile layouts, reduced motion, no project photos, history, WebGL fallback')

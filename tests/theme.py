"""Theme controls across the portfolio, text views and a paused WebGL tour."""
import os
import re

from playwright.sync_api import expect, sync_playwright

from home import errors, no_scene, root, track


SIZES = [(1440, 900), (1024, 768), (781, 980), (780, 980), (390, 844),
         (360, 800), (320, 700), (844, 390), (568, 320)]
HOME = '#home header'
TOUR = '#tour header'
DIALOG = '#project-dialog'


def check_theme(page, area, theme, saved=True):
    toggle = page.locator(area + ' button.theme-toggle')
    expect(toggle).to_be_visible()
    expect(toggle).to_have_accessible_name(re.compile(r'\S'))
    expect(toggle).to_have_attribute('aria-pressed', str(theme == 'light').lower())
    expect(page.locator('html')).to_have_attribute('data-theme', theme)
    if saved:
        assert page.evaluate("localStorage.getItem('portfolio-theme')") == theme
    return toggle


def check_layout(page, header, panel):
    """All visible header actions must receive a pointer at their center."""
    page.evaluate('document.fonts.ready')
    failures = page.evaluate("""([header,panel]) => {
        const bad = [];
        for (const el of document.querySelector(header).querySelectorAll('button, a')) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const hit = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
            if (r.left < -1 || r.right > innerWidth+1 || r.top < -1 ||
                r.bottom > innerHeight+1 || !el.contains(hit))
                bad.push(el.id || el.getAttribute('aria-label') || el.textContent);
        }
        for (const el of [document.documentElement,document.querySelector(header),
                          document.querySelector(panel)]) {
            if (el.scrollWidth > el.clientWidth+1) bad.push('overflow: '+(el.id || el.tagName));
        }
        return bad;
    }""", [header, panel])
    assert not failures, (page.viewport_size, page.url, failures)
    if header == HOME:
        expect(page.locator('#home .lang button:visible')).to_have_count(2)
        compact = page.viewport_size['width'] <= 780
        expect(page.locator('#home .menu:visible')).to_have_count(int(compact))
        expect(page.locator('#nav a:visible')).to_have_count(0 if compact else 5)
    if header == TOUR:
        expect(page.locator('#tour .mode-nav button:visible')).to_have_count(4)
        expect(page.locator('#return-home')).to_be_visible()
        expect(page.locator('#tour-language')).to_be_visible()


def keyboard_and_history(page):
    # An OS light preference must not override the site's default or a saved choice.
    page.goto(root)
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    toggle = check_theme(page, HOME, 'dark', saved=False)
    color = page.locator('#name').evaluate('el=>getComputedStyle(el).color')
    toggle.focus()
    page.keyboard.press('Space')
    check_theme(page, HOME, 'light')
    expect(toggle).to_be_focused()
    no_scene(page)
    page.reload()
    check_theme(page, HOME, 'light')
    assert page.locator('#name').evaluate('el=>getComputedStyle(el).color') != color
    page.locator('#history-toggle').click()
    page.locator('[data-sort=old]').click()
    order = page.locator('.history-row').evaluate_all('rows=>rows.map(r=>r.dataset.open)')
    assert len(order) == 12 and order[-1] == 'countryman'
    y = page.evaluate('scrollY')
    assert y > 0
    toggle.press('Enter')
    check_theme(page, HOME, 'dark')
    assert abs(page.evaluate('scrollY') - y) < 2
    expect(page.locator('#history-toggle')).to_have_attribute('aria-expanded', 'true')
    expect(page.locator('[data-sort=old]')).to_have_attribute('aria-pressed', 'true')
    assert page.locator('.history-row').evaluate_all('rows=>rows.map(r=>r.dataset.open)') == order
    source = page.locator('[data-open=countryman]')
    source.click()
    expect(page.locator('#dialog-title')).to_have_text('MINI Countryman')
    check_theme(page, DIALOG, 'dark').press('Space')
    check_theme(page, DIALOG, 'light')
    expect(page.locator('#dialog-title')).to_have_text('MINI Countryman')
    page.locator('#dialog-language').click()
    expect(page.locator('#dialog-title')).to_have_text('MINI 컨트리맨')
    check_theme(page, DIALOG, 'light')
    page.keyboard.press('Escape')
    expect(source).to_be_focused()
    check_theme(page, HOME, 'light').click()
    no_scene(page)
    page.reload()
    check_theme(page, HOME, 'dark')
    expect(page.locator('html')).to_have_attribute('lang', 'ko')
    no_scene(page)
    print('PASS default, keyboard, saved themes, history order, scroll and bilingual notes')


def text_layouts(page):
    for lang in ('ko', 'en'):
        page.goto(root + '?lang=' + lang)
        expect(page.locator('html')).to_have_attribute('lang', lang)
        for route, header, panel in [('home', HOME, '#home'), ('list', TOUR, '#list-panel'),
                                     ('about', TOUR, '#about-panel')]:
            page.goto(root + '?lang=' + lang + '#' + route)
            expect(page.locator(panel)).to_be_visible()
            for w, h in SIZES:
                page.set_viewport_size({'width': w, 'height': h})
                for theme in ('dark', 'light'):
                    toggle = check_theme(page, header, theme)
                    check_layout(page, header, panel)
                    toggle.click()
                    expect(page.locator('html')).to_have_attribute('lang', lang)
                    expect(page.locator(panel)).to_be_visible()
            check_theme(page, header, 'dark')
            no_scene(page)
    print('PASS responsive KO/EN home, LIST and ABOUT in both themes, zero 3D requests')


def mobile_project(browser):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True,
                            has_touch=True, reduced_motion='reduce')
    track(page)
    page.goto(root + '#history')
    check_theme(page, HOME, 'dark', saved=False).tap()
    page.locator('[data-open=countryman]').tap()
    check_theme(page, DIALOG, 'light')
    check_layout(page, '#project-dialog .dialog-top', '#dialog-content')
    no_scene(page)
    page.locator('#project-dialog .inspect-cell').tap()
    page.wait_for_selector('.webgl-ready')
    for action, title in [(None, 'MINI Countryman'), ('#tour-language', 'MINI 컨트리맨')]:
        if action:
            page.locator(action).tap()
        expect(page.locator(TOUR + ' .theme-toggle')).to_be_hidden()
        expect(page.locator('meta[name=theme-color]')).to_have_attribute('content', '#0b1119')
        assert page.locator('#portfolio').evaluate('el=>getComputedStyle(el).colorScheme') == 'dark'
        assert page.evaluate("localStorage.getItem('portfolio-theme')") == 'light'
        check_layout(page, TOUR, '#portfolio')
        expect(page).to_have_url(root + '#project/countryman')
        expect(page.locator('#station-title')).to_have_text(title)
        expect(page.locator('#position')).to_have_text('05 / 06')
        expect(page.locator('#motion-toggle')).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('#signals .readout span')).to_have_text(['GAP','FLUSH','MES'])
        assert page.evaluate("""()=>contexts===1 && factoryState.paused &&
            factoryStops[factoryState.active].id==='countryman' &&
            document.querySelectorAll('#identity-canvas').length===1""")
    page.locator('#station-open').tap()
    check_theme(page, DIALOG, 'light')
    assert page.locator(DIALOG).evaluate('el=>getComputedStyle(el).backgroundColor') == 'rgb(255, 255, 255)'
    page.locator('.dialog-close').tap()
    page.locator('#factory-back').tap()
    for mode in ('road', 'factory'):
        if mode == 'factory':
            page.locator('.mode-nav [data-mode=factory]').tap()
        expect(page.locator('#portfolio')).to_have_attribute('data-mode', mode)
        expect(page.locator(TOUR + ' .theme-toggle')).to_be_hidden()
        assert page.locator('#portfolio').evaluate('el=>getComputedStyle(el).colorScheme') == 'dark'
    page.locator('.mode-nav [data-mode=list]').tap()
    check_theme(page, TOUR, 'light')
    assert page.locator('#portfolio').evaluate('el=>getComputedStyle(el).colorScheme') == 'light'
    page.locator('#return-home').tap()
    check_theme(page, HOME, 'light')
    expect(page.locator('html')).to_have_attribute('lang', 'ko')
    expect(page.locator('meta[name=theme-color]')).to_have_attribute('content', '#ffffff')
    assert page.evaluate("contexts===1 && factoryState.paused")
    page.close()
    print('PASS mobile dark 3D, light notes, list and home, saved theme intact in one WebGL context')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--no-sandbox', '--enable-webgl', '--enable-unsafe-swiftshader'])
        page = browser.new_page(color_scheme='light', reduced_motion='reduce')
        track(page)
        keyboard_and_history(page)
        text_layouts(page)
        page.close()
        mobile_project(browser)
        browser.close()
    assert not errors, errors

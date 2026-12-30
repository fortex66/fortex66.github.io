"""Exercise drive-out controls and the same Three.js scene across views."""
import os
import re
from playwright.sync_api import expect, sync_playwright

url = os.environ.get('PORTFOLIO_URL', 'http://localhost:4173').rstrip('/')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=[
        '--no-sandbox', '--enable-webgl', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 820, 'height': 520}, reduced_motion='reduce')
    page.set_default_timeout(120000)
    expect.set_options(timeout=30000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def instrument(route):
        # Step just the scene clock. Browser input, layout and transitions
        # are left alone, including the real hashchange event.
        response = route.fetch()
        source = response.text().replace('requestAnimationFrame(frame)', '0')
        source = source.replace("window.dispatchEvent(new CustomEvent('factory-ready'", """
          window.qa={
            road, draw, advanceDeparture,
            inspect(t){time=t;draw();return road.tools[factoryState.active].auxiliary.userData.view.eye.toArray();},
            roadPose(){
              const car=road.vehicle.car.getWorldPosition(camera.position.clone());
              return [car.z,camera.position.z];
            },
            get t(){return driveTime;},
            at(t){driveTime=t;draw();},
            shutter(){return road.carrier.parent.getObjectByName('Dispatch shutter').children;},
            wheels(){return road.vehicle.car.getObjectsByProperty('name','Rolling wheel');}
          };
          window.dispatchEvent(new CustomEvent('factory-ready'""")
        route.fulfill(response=response, body=source)

    page.route('**/scene-*.js', instrument)
    page.goto(url + '/#road')
    page.wait_for_selector('.webgl-ready')
    button = page.locator('#dispatch')
    motion = page.locator('#motion-toggle')
    expect(button).to_be_hidden()
    assert page.evaluate("qa.road.tools[0].auxiliary.children.length===4")
    monitor = page.locator('#inspection')
    phase = monitor.locator('.reading b')
    region = monitor.locator('.reading span')
    passed = monitor.locator('.inspection-results li[data-state=pass]')
    measurement = re.compile(r'\d+(?:\.\d+)?\s*mm\b')
    live_value = monitor.locator('.reading output')

    def outline():
        # Check the rendered bounds too, so SVG scaling or CSS positioning
        # cannot silently place a valid polygon outside the camera feed.
        shape = monitor.locator('.viewfinder svg polygon')
        expect(shape).to_be_visible()
        return shape.evaluate("""polygon => {
            const frame=polygon.closest('.viewfinder').getBoundingClientRect();
            const box=polygon.getBoundingClientRect();
            if(!polygon.checkVisibility({opacityProperty:true}) ||
                box.width<2 || box.height<2 || box.left<frame.left-1 || box.right>frame.right+1 ||
                box.top<frame.top-1 || box.bottom>frame.bottom+1)throw Error('Invalid inspection outline');
            return polygon.getAttribute('points');
        }""")

    def check_results(completed):
        expect(passed).to_have_count(completed)
        values = monitor.locator('.inspection-results output:visible').filter(has_text=measurement)
        expect(values).to_have_count(completed)
        expect(passed.filter(has_text='PASS').locator('output:visible').filter(has_text=measurement)).to_have_count(completed)
        return values.all_inner_texts()

    expect(monitor).to_be_visible()
    assert page.evaluate("qa.inspect(.35)") != page.evaluate("qa.inspect(1.53)")
    frozen = page.evaluate("qa.inspect(1.53)")
    expect(phase).to_have_text('Settle')
    assert page.evaluate("qa.inspect(2.1)") == frozen
    expect(phase).to_have_text('Capture')
    expect(region).to_have_text('Lower flange')
    target = outline()
    expect(live_value).not_to_have_text(measurement)
    page.evaluate('qa.inspect(2.30)')
    expect(phase).to_have_text('PASS')
    expect(live_value).to_be_visible()
    expect(live_value).to_have_text(measurement)
    assert outline() == target
    value = live_value.inner_text()
    page.evaluate('qa.inspect(2.65)')
    expect(live_value).to_have_text(value)
    expect(monitor.locator('.viewfinder svg polygon')).to_be_hidden()

    def check_inspection(delta, completed):
        # Advance the final inspection independently of the looping scene clock.
        # The car, lift and shutter must stay put even during the results hold.
        assert page.evaluate("""delta => {
            qa.advanceDeparture(delta);
            qa.draw();
            const p=qa.road.vehicle.car.position;
            return qa.t===null && p.y>.65 && p.z===0 && qa.shutter()[0].position.y<.3;
        }""", delta)
        expect(monitor).to_be_visible()
        return check_results(completed)

    # Keep the OS preference set to reduce. A visitor who presses Play
    # should see the car and camera travel together, even on a wheel reversal.
    def wheel_frame(delta, target):
        page.mouse.wheel(0, delta)
        page.wait_for_function('i => factoryState.active===i', arg=target)
        return page.evaluate('() => {qa.draw(.05);return qa.roadPose()}')

    expect(motion).to_have_attribute('aria-pressed', 'true')
    first = page.evaluate('qa.roadPose()')
    second = wheel_frame(100, 1)
    expect(monitor).to_be_hidden()
    assert all(b < a for a, b in zip(first, second))
    for _ in range(2):
        motion.click()
        expect(motion).to_have_attribute('aria-pressed', 'false')
        moving = wheel_frame(-100, 0)
        assert all(b < mid < a for a, b, mid in zip(first, second, moving)), moving
        motion.click()
        expect(motion).to_have_attribute('aria-pressed', 'true')
        assert wheel_frame(100, 1) == second

    page.keyboard.press('End')
    page.evaluate('qa.draw()')
    expect(button).to_have_text('Play drive-out')
    expect(monitor).to_be_visible()
    expect(region).to_have_text('Lower flange')
    expect(phase).to_have_text('Move')
    check_results(0)
    page.keyboard.press('PageDown')
    assert page.evaluate("""() => {
        qa.advanceDeparture(30);
        return qa.t===null && qa.shutter().length===11 &&
          qa.shutter()[0].position.y<.3 && qa.wheels().length===4;
    }""")

    # Explicit play overrides reduced motion for the inspection and drive-out.
    # Repeated advance gestures cannot skip a region or restart the scan.
    button.click()
    check_inspection(2.0, 0)
    expect(button).to_be_hidden()
    expect(phase).to_have_text('Capture')
    outlines, previous = set(), []
    for n, zone in enumerate(['Lower flange', 'Lamp pocket', 'Pillar', 'Roof rail'], 1):
        values = check_inspection(.3 if n==1 else 2.4, n)
        expect(region).to_have_text(zone)
        assert values[:-1] == previous
        previous = values
        target = outline()
        assert target not in outlines, zone
        outlines.add(target)
        if n==2:
            page.keyboard.press('PageDown')
            assert check_inspection(0, 2) == values
            motion.click()
            assert check_inspection(30, 2) == values
            assert outline() == target
            motion.click()
    assert check_inspection(1.5, 4) == previous
    assert previous == page.evaluate("""() => qa.road.vehicle.gauges.finished.map(
        ({a,b}) => (a.distanceTo(b)*1000).toFixed(1)+' mm')""")
    assert len(set(previous)) == 4
    expect(phase).to_have_text('Complete')
    assert page.evaluate("qa.advanceDeparture(.11).t===0")
    page.evaluate('qa.draw()')
    expect(button).to_have_text('Skip to overview')
    expect(monitor).to_be_hidden()
    expect(page.locator('#station-card')).to_be_hidden()
    motion.click()
    assert page.evaluate("qa.advanceDeparture(.1).t===0")
    motion.click()
    assert page.evaluate("qa.advanceDeparture(.1).t===.1")
    assert page.evaluate("""() => {
        qa.at(4);
        const car=qa.road.vehicle.car;
        return car.position.y<.18 && car.position.z<-10 &&
          qa.shutter().every(p=>p.position.y>5.4) &&
          qa.wheels().every(w=>Math.abs(w.rotation.x*.384 + car.position.z)<1e-7);
    }""")
    assert page.evaluate("""() => {
        qa.at(13);
        return qa.shutter()[0].position.y<.3 && qa.road.vehicle.car.position.z===-28.1;
    }""")
    page.evaluate("qa.at(15.4)")
    expect(page).to_have_url(url + '/#overview')
    expect(motion).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#bay-map [aria-current]')).to_have_attribute('data-stop', '10')
    assert page.evaluate("""() => {
        const {carrier,tools}=qa.road;
        return !carrier.visible && tools.reduce((sum,t)=>sum+t.auxiliary.children.length,0)===27;
    }""")
    page.locator('#bay-map [data-stop="10"]').click()
    assert page.evaluate("""() => {
        qa.draw();
        return qa.road.carrier.visible && qa.road.vehicle.car.position.z===0 &&
          qa.wheels().every(w=>!w.rotation.x) && !qa.advanceDeparture(30);
    }""")
    check_results(0)

    # Check normal arrival, pausing, reverse navigation, and the compact UI.
    page.emulate_media(reduced_motion='no-preference')
    expect(motion).to_have_attribute('aria-pressed', 'false')
    check_inspection(12, 4)
    expect(button).to_be_visible()
    # Inspecting the last bench must hold the vehicle even with motion on.
    zoom = page.locator('#equipment-zoom')
    zoom.click()
    expect(button).to_be_hidden()
    assert page.evaluate("!qa.advanceDeparture(60)")
    page.keyboard.press('Escape')
    expect(button).to_be_visible()
    assert page.evaluate("!qa.advanceDeparture(60)")
    page.keyboard.press('ArrowLeft')
    page.keyboard.press('ArrowRight')
    check_inspection(0, 0)
    expect(region).to_have_text('Lower flange')
    check_inspection(2.5, 1)
    check_inspection(7.2, 4)
    expect(phase).to_have_text('Complete')
    assert page.evaluate("qa.advanceDeparture(1.41).t===0")
    page.keyboard.press('ArrowLeft')
    expect(button).to_be_hidden()
    expect(page.locator('#station-card')).to_be_visible()
    assert page.evaluate("qa.t===null && !document.querySelector('[data-driving]')")
    page.set_viewport_size({'width': 390, 'height': 844})
    page.keyboard.press('End')
    check_inspection(0, 0)
    check_inspection(9.7, 4)
    assert monitor.evaluate("""el => {
        const box=el.getBoundingClientRect();
        const rows=el.querySelectorAll('.reading,.inspection-results,.inspection-results li');
        return box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight &&
            [...rows].every(row=>row.scrollWidth<=row.clientWidth+1 && row.scrollHeight<=row.clientHeight+1);
    }""")
    assert page.evaluate("qa.advanceDeparture(1.41).t===0")
    expect(button).to_have_text('Skip to overview')
    button.click()
    expect(page).to_have_url(url + '/#overview')
    expect(page.locator('#bay-map [aria-current]')).to_be_focused()
    assert not errors, errors
    print('PASS reduced motion override for wheel travel, four inspection results before automatic and explicit drive-out, shutter, wheels, overview, replay, pause, reverse and skip')
    browser.close()

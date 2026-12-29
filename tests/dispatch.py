"""Exercise drive-out controls and the same Three.js scene across views."""
import os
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
    expect(monitor).to_be_visible()
    assert page.evaluate("qa.inspect(.35)") != page.evaluate("qa.inspect(1.53)")
    frozen = page.evaluate("qa.inspect(1.53)")
    expect(monitor.locator('b')).to_have_text('Settle')
    assert page.evaluate("qa.inspect(2.1)") == frozen
    expect(monitor.locator('b')).to_have_text('Capture')
    expect(monitor.locator('.reading span')).to_have_text('Lower flange')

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
    page.keyboard.press('PageDown')
    assert page.evaluate("""() => {
        qa.advanceDeparture(30);
        return qa.t===null && qa.shutter().length===11 &&
          qa.shutter()[0].position.y<.3 && qa.wheels().length===4;
    }""")

    # Explicit play overrides reduced motion just for this sequence.
    button.click()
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

    # Check normal arrival, pausing, reverse navigation, and the compact UI.
    page.emulate_media(reduced_motion='no-preference')
    expect(motion).to_have_attribute('aria-pressed', 'false')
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
    assert page.evaluate("!qa.advanceDeparture(1) && qa.advanceDeparture(1.5).t===0")
    page.keyboard.press('ArrowLeft')
    expect(button).to_be_hidden()
    expect(page.locator('#station-card')).to_be_visible()
    assert page.evaluate("qa.t===null && !document.querySelector('[data-driving]')")
    page.set_viewport_size({'width': 390, 'height': 844})
    page.keyboard.press('End')
    button.click()
    page.evaluate('qa.advanceDeparture(.01)')
    expect(button).to_have_text('Skip to overview')
    button.click()
    expect(page).to_have_url(url + '/#overview')
    expect(page.locator('#bay-map [aria-current]')).to_be_focused()
    assert not errors, errors
    print('PASS reduced motion override for wheel travel, automatic and explicit drive-out, shutter, wheels, overview, replay, pause, reverse and skip')
    browser.close()

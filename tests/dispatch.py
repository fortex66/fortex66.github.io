"""Exercise drive-out controls and the same Three.js scene across views."""
import os
import re
from decimal import Decimal
from playwright.sync_api import expect, sync_playwright

url = os.environ.get('PORTFOLIO_URL', 'http://localhost:4173').rstrip('/') + '/?lang=en'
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
            get readings(){return finalReadings.length;},
            at(t){driveTime=t;draw();},
            shutter(){return road.carrier.parent.getObjectByName('Dispatch shutter').children;},
            wheels(){return road.vehicle.car.getObjectsByProperty('name','Rolling wheel');}
          };
          window.dispatchEvent(new CustomEvent('factory-ready'""")
        route.fulfill(response=response, body=source)

    page.route('**/scene-*.js', instrument)
    page.goto(url + '#road')
    page.wait_for_selector('.webgl-ready')
    button = page.locator('#dispatch')
    motion = page.locator('#motion-toggle')
    expect(button).to_be_hidden()
    assert page.evaluate("qa.road.tools[0].auxiliary.children.length===4")
    monitor = page.locator('#inspection')
    phase = monitor.locator('.reading b')
    region = monitor.locator('.reading span')
    passed = monitor.locator('.inspection-results li[data-state=pass]')
    failed = monitor.locator('.inspection-results li[data-state=fail]')
    specs = monitor.locator('.inspection-results li .spec:visible')
    measurement = re.compile(r'(\d+(?:\.\d+)?)\s*mm\b')
    specification = re.compile(r'(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)')
    live_value = monitor.locator('.reading output')
    live_spec = monitor.locator('.reading .spec')

    def within_tolerance(value, spec):
        nominal, tolerance = map(Decimal, specification.search(spec).groups())
        assert tolerance > 0
        return abs(Decimal(measurement.search(value).group(1)) - nominal) <= tolerance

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

    def check_results(completed, failures=0):
        expect(specs).to_have_text([specification] * 4)
        expect(passed).to_have_count(completed - failures)
        expect(failed).to_have_count(failures)
        values = monitor.locator('.inspection-results output:visible').filter(has_text=measurement)
        expect(values).to_have_count(completed)
        expect(passed.filter(has_text='PASS').locator('output:visible').filter(has_text=measurement)).to_have_count(completed - failures)
        return values.all_text_contents()

    expect(monitor).to_be_visible()
    assert page.evaluate("qa.inspect(.35)") != page.evaluate("qa.inspect(1.53)")
    frozen = page.evaluate("qa.inspect(1.53)")
    expect(phase).to_have_text('Settle')
    assert page.evaluate("qa.inspect(2.1)") == frozen
    expect(phase).to_have_text('Capture')
    expect(region).to_have_text('Lower flange')
    target = outline()
    expect(live_spec).to_be_visible()
    expect(live_spec).to_have_text(specification)
    shell_spec = live_spec.text_content()
    expect(live_value).not_to_have_text(measurement)
    page.evaluate('qa.inspect(2.30)')
    expect(phase).to_have_text('PASS')
    expect(live_value).to_be_visible()
    expect(live_value).to_have_text(measurement)
    assert outline() == target
    value = live_value.text_content()
    expect(live_spec).to_have_text(shell_spec)
    assert within_tolerance(value, shell_spec)
    page.evaluate('qa.inspect(2.65)')
    expect(live_value).to_have_text(value)
    expect(monitor.locator('.viewfinder svg polygon')).to_be_hidden()

    def check_inspection(delta, completed, failures=0):
        # Advance the final inspection independently of the looping scene clock.
        # The car, lift and shutter must stay put even during the results hold.
        assert page.evaluate("""delta => {
            qa.advanceDeparture(delta);
            qa.draw();
            const p=qa.road.vehicle.car.position;
            return qa.t===null && p.y>.65 && p.z===0 && qa.shutter()[0].position.y<.3;
        }""", delta)
        expect(monitor).to_be_visible()
        return check_results(completed, failures)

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

    # Inspect the actors on both sides of the new handoff. The same two
    # panels must stay on the car between bumper fitting and final scan.
    def check_handoff(index):
        return page.evaluate("""index=>{
            qa.draw();
            const {tools,vehicle,carrier}=qa.road, bumper=tools[10], booth=tools[11];
            const feed=vehicle.feeds[10], seat=index>=10?vehicle.car:feed.nest;
            const parts=seat.children.filter(o=>o.userData.stage===10);
            if(factoryState.active!==index || parts.length!==2 || vehicle.feeds[11] ||
               booth.tick || booth.group.children.length || !booth.auxiliary.userData.view ||
               bumper.auxiliary.userData.view || qa.readings!==0 ||
               qa.t!==null || qa.shutter()[0].position.y>.3 ||
               Math.abs(carrier.position.z-(8.1-11*index))>.001)throw Error('Invalid handoff '+index);
            if(index>=10){
              const wrists=bumper.group.getObjectsByProperty('name','Tool spindle');
              const pads=bumper.supply.getObjectsByProperty('name','Front contact pad');
              if(feed.release!==1 || wrists.length!==2 || pads.length!==2 ||
                wrists.concat(pads).some(o=>Math.abs(o.getWorldPosition(carrier.position.clone()).x)<2))
                throw Error('Bumper tools did not retract');
            }else if(feed.release!==0)throw Error('Grippers did not return');
            return parts.map(o=>o.uuid).sort();
        }""", index)

    page.keyboard.press('End')
    panels = check_handoff(11)
    for index in [10, 9, 10, 11, 10, 9]:
        page.keyboard.press('ArrowLeft' if index < page.evaluate('factoryState.active') else 'ArrowRight')
        assert check_handoff(index) == panels
        if index == 10:
            expect(monitor).to_be_hidden()
            expect(button).to_be_hidden()
    # The lamp demo must never release a vehicle, even with motion on.
    page.keyboard.press('ArrowRight')
    assert check_handoff(10) == panels
    motion.click()
    assert page.evaluate('!qa.advanceDeparture(30) && !qa.readings && qa.t===null')
    motion.click()
    page.keyboard.press('End')
    assert check_handoff(11) == panels
    expect(button).to_have_text('Play drive-out')
    expect(monitor).to_be_visible()
    expect(region).to_have_text('Lower flange')
    expect(phase).to_have_text('Move')
    check_results(0)
    finished_specs = specs.all_text_contents()
    page.keyboard.press('PageDown')
    assert page.evaluate("""() => {
        qa.advanceDeparture(30);
        return qa.t===null && qa.shutter().length===11 &&
          Math.abs(qa.shutter()[0].parent.position.z+121.75)<.001 &&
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
    expect(specs).to_have_text(finished_specs)
    assert all(within_tolerance(value, spec) for value, spec in zip(previous, finished_specs))
    expect(region).to_have_text('4 of 4 passed')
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
          Math.abs(qa.road.planCamera.position.z+53.95)<.001 &&
          qa.shutter().every(p=>p.position.y>5.4) &&
          qa.wheels().every(w=>Math.abs(w.rotation.x*.384 + car.position.z)<1e-7);
    }""")
    assert page.evaluate("""() => {
        qa.at(13);
        const {carrier,vehicle}=qa.road;
        const roof=carrier.parent.getObjectByName('Assembly hall roof');
        const center=roof.getWorldPosition(carrier.position.clone()).z;
        return qa.shutter()[0].position.y<.3 && vehicle.car.position.z===-28.1 &&
          Math.abs(qa.roadPose()[0]+141)<.001 && Math.abs(center+53)<.001 &&
          center-roof.scale.y/2<-122 && center+roof.scale.y/2>16;
    }""")
    page.evaluate("qa.at(15.4)")
    expect(page).to_have_url(url + '#overview')
    expect(motion).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#bay-map [aria-current]')).to_have_attribute('data-stop', '11')
    assert page.evaluate("""() => {
        const {carrier,tools}=qa.road;
        return !carrier.visible && tools.length===12 &&
          tools.reduce((sum,t)=>sum+t.auxiliary.children.length,0)===29;
    }""")
    page.locator('#bay-map [data-stop="11"]').click()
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
        const rows=el.querySelectorAll('.reading,.result-head,.inspection-results,.inspection-results li');
        return box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight &&
            [...rows].every(row=>row.scrollWidth<=row.clientWidth+1 && row.scrollHeight<=row.clientHeight+1);
    }""")
    assert page.evaluate("qa.advanceDeparture(1.41).t===0")
    expect(button).to_have_text('Skip to overview')
    button.click()
    expect(page).to_have_url(url + '#overview')
    expect(page.locator('#bay-map [aria-current]')).to_be_focused()

    # Change only the lamp measurement, leaving the nominal and tolerance fixed.
    # A failed exposure must still allow the last two inspections, but no exit.
    original = page.evaluate("""() => {
        const gauge=qa.road.vehicle.gauges.finished[1], original=gauge.mm;
        gauge.mm=210;
        return original;
    }""")
    page.locator('#bay-map [data-stop="11"]').click()
    check_inspection(0, 0)
    expect(specs).to_have_text(finished_specs)
    button.click()
    check_inspection(4.4, 1)
    check_inspection(.3, 2, failures=1)
    expect(phase).to_have_text('FAIL')
    expect(failed).to_contain_text('Lamp pocket')
    expect(failed.locator('span')).to_have_text('FAIL')
    expect(failed.locator('output')).to_have_text('210.0 mm')
    assert not within_tolerance(failed.locator('output').text_content(), finished_specs[1])
    # Correcting the input cannot change a captured measurement.
    page.evaluate('mm => qa.road.vehicle.gauges.finished[1].mm=mm', original)
    held = check_inspection(30, 4, failures=1)
    assert held[1] == '210.0 mm'
    expect(region).to_have_text('3 of 4 passed')
    expect(phase).to_have_text('HOLD')
    page.keyboard.press('PageDown')
    assert check_inspection(30, 4, failures=1) == held
    expect(phase).to_have_text('HOLD')
    expect(button).to_have_text('Reinspect')
    button.click()
    check_inspection(0, 0)
    assert check_inspection(9.7, 4) == previous
    expect(phase).to_have_text('Complete')
    assert page.evaluate("qa.advanceDeparture(1.41).t===0")
    assert not errors, errors
    print('PASS reduced motion override for wheel travel, four inspection results, tolerance interlock, automatic and explicit drive-out, shutter, wheels, overview, replay, pause, reverse and skip')
    browser.close()

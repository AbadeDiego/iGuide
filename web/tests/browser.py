"""Run against a local web build with Playwright and Chromium."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    context = browser.new_context(geolocation={'latitude':-8.52061,'longitude':-39.30717,'accuracy':5},permissions=['geolocation'])
    page = context.new_page()
    def wait_until(expression):
        for _ in range(100):
            if page.evaluate(expression):
                return
            page.wait_for_timeout(40)
        raise AssertionError(expression)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(os.getenv('TEST_URL','http://127.0.0.1:8080'))
    expect(page.locator('#accessChoice')).to_be_visible()
    page.click('#skipAccess')
    page.evaluate("location.hash='local/matriz'")
    expect(page.locator('#listenNow')).to_be_visible()
    expect(page.locator('.accessControls')).to_be_hidden()
    page.click('#access')
    page.click('#enableAccess')
    expect(page.locator('.accessControls')).to_be_visible()
    page.click('#access')
    page.click('#disableAccess')
    expect(page.locator('.accessControls')).to_be_hidden()
    page.evaluate("location.hash='explorar'")
    expect(page.locator('article.card')).to_have_count(23)
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    for width in [320,390,768,1440]:
        page.set_viewport_size({'width':width,'height':844})
        for route in ['mapa','guia','salvos','sobre','local/matriz','local/ilha-grande','explorar']:
            page.evaluate('(route)=>location.hash=route',route)
            page.wait_for_timeout(80)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,route)
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate("""async()=>{const imgs=[...document.querySelectorAll('.frames img,.landscape img,.track img')];await Promise.all(imgs.map(i=>i.decode()));return imgs.length===39&&imgs.every(i=>i.naturalWidth>=1024)}""")
    page.fill('input[type=search]','conceicao')
    expect(page.locator('article.card')).to_have_count(2)
    page.locator('article .save').first.click()
    page.click('nav a[href="#salvos"]')
    expect(page.locator('.single')).to_have_count(1)
    page.click('.single')
    page.evaluate('new Promise((resolve,reject)=>{let a=document.querySelector("audio");a.ontimeupdate=()=>{if(a.currentTime>0)resolve(true)};setTimeout(reject,4500)})')
    page.click('nav a[href="#mapa"]')
    page.click('#fit')
    page.locator('.photoPin').first.click()
    page.click('.openStory')
    page.click('#listenNow')
    page.click('[data-jump="10"]')
    assert page.evaluate('document.querySelector("audio").currentTime>=10')
    page.locator('summary').first.click()
    expect(page.locator('details p').first).to_be_visible()
    page.click('nav a[href="#guia"]')
    expect(page.locator('.dial')).to_have_attribute('aria-valuenow','0')
    page.click('#toggle')
    expect(page.locator('.dial')).to_have_attribute('aria-valuenow','1')
    page.click('#toggle')
    page.click('#download')
    expect(page.locator('#storage')).to_contain_text('13 áudios',timeout=20000)
    context.set_offline(True)
    page.reload()
    page.click("#enableAccess")
    expect(page.locator('.dial')).to_have_attribute('aria-valuenow','1')
    page.click('nav a[href="#salvos"]')
    page.click('.imageLink')
    page.click('#listenNow')
    page.evaluate('new Promise((resolve,reject)=>{let a=document.querySelector("audio");a.ontimeupdate=()=>{if(a.currentTime>0)resolve(true)};setTimeout(reject,4500)})')
    page.click('nav a[href="#guia"]')
    page.click('#download')
    expect(page.locator('#storage')).to_contain_text('removidos')
    context.set_offline(False)
    context.clear_permissions()
    page.click('#toggle')
    expect(page.locator('#gpsmsg')).to_contain_text('bloqueada')
    # Preferências, legendas nos três players e navegação por teclado.
    page.click('nav a[href="#explorar"]')
    page.click('.listen')
    expect(page.locator('.gallery .subtitles')).to_be_visible()
    page.locator('#access').focus()
    page.keyboard.press('Enter')
    expect(page.locator('#accessPanel')).to_be_visible()
    page.click('#accessPanel [data-preference=captions]')
    expect(page.locator('.gallery .subtitles')).to_be_hidden()
    page.click('[data-preference=largeText]')
    page.keyboard.press('Escape')
    expect(page.locator('#access')).to_be_focused()
    page.click('nav a[href="#salvos"]')
    page.click('.single')
    page.click('#access')
    page.click('#accessPanel [data-preference=captions]')
    page.keyboard.press('Escape')
    expect(page.locator('.favorites .subtitles')).to_be_visible()
    page.evaluate("location.hash='local/matriz'")
    page.reload()
    page.click("#enableAccess")
    expect(page.locator('html')).to_have_class('largeText')
    page.click('#listenNow')
    expect(page.locator('.deck .subtitles')).to_contain_text('Imagine Cabrobó')
    page.click('[data-jump="10"]')
    expect(page.locator('.deck .subtitles')).not_to_contain_text('Imagine Cabrobó')
    page.click('.deck [data-preference=captions]')
    expect(page.locator('.deck .subtitles')).to_be_hidden()
    page.click('.deck [data-preference=captions]')
    # Simula a voz do dispositivo e, depois, um navegador sem síntese.
    page.evaluate("""() => {
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
        speak: u => window.spoken = [u.lang,u.text],
        cancel: () => window.stopped = true
      }})
      window.SpeechSynthesisUtterance = class {constructor(t){this.text=t}}
    }""")
    page.click('#describe')
    assert page.evaluate("document.querySelector('audio').paused")
    assert page.evaluate('window.spoken') == ['pt-BR',page.locator('#photoText').text_content()]
    page.click('#listenNow')
    expect(page.locator('#describe')).to_have_text('Audiodescrição')
    assert page.evaluate('window.stopped')
    page.evaluate("Object.defineProperty(window,'speechSynthesis',{value:null})")
    page.click('#describe')
    expect(page.locator('#photoText')).to_be_visible()
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # O catálogo em texto continua acessível mesmo sem o tradutor.
    context.set_offline(True)
    address = page.url
    page.click('main .librasLink')
    expect(page.locator('#librasStatus')).to_contain_text('indisponível')
    expect(page.locator('#transcript p').first).to_be_visible()
    assert len(context.pages) == 1 and page.url == address
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    context.set_offline(False)
    # O teste simula o widget dentro da moldura, sem enviar texto ao serviço.
    page.route('https://vlibras.gov.br/app/vlibras-plugin.js', lambda route: route.fulfill(
        content_type='text/javascript',
        body="""window.VLibras = {Widget: function() {}};
        window.VLibrasWidget = {open() {window.opens = (window.opens || 0)+1}};
        window.vlibras = {
            isLoaded: true, isOpen: true, isWelcomeFinished: false,
            translate(text) {
              parent.requests.push(text);
              return new Promise(resolve => parent.finish = resolve);
            },
            status: 'idle', countGloss: {count:0,max:0},
            pause() {this.status='paused'},
            stop() {this.status='idle';this.countGloss={count:0,max:0}},
            setSpeed(r) {this.rate=r},
            play(gloss) {
              if(gloss) {
                parent.played.push(gloss);
                this.countGloss={count:1,max:7};
              }
              this.status='playing';
            }
        };"""))
    page.evaluate('window.requests=[]; window.played=[]')
    page.click('main .librasLink')
    dock = page.locator('#signDock')
    frame = page.locator('.deck #signDock iframe')
    expect(frame).to_be_visible()
    expect(page.locator('main .librasLink')).to_have_attribute('aria-expanded','true')
    expect(page.locator('#librasStatus')).to_contain_text('avatar')
    assert page.evaluate('window.requests') == []
    assert page.evaluate('typeof window.VLibras') == 'undefined'
    expect(page.frame_locator('#signDock iframe').locator('script[src*=vlibras-plugin]')).to_have_count(1)
    # Pausa durante o carregamento, sem iniciar o som quando o avatar fica pronto.
    page.click('#listenNow')
    seek = page.locator('.wave input')
    seek.evaluate("el=>{el.value=0;el.dispatchEvent(new Event('input'))}")
    frame.evaluate('el=>el.contentWindow.vlibras.isWelcomeFinished=true')
    expect(page.locator('#librasStatus')).to_be_empty()
    assert frame.evaluate('el=>el.contentWindow.opens') == 1
    assert page.evaluate('window.played') == []
    segment = page.locator('#segment')
    expect(segment).to_contain_text('Pausado')
    page.click('#listenNow')
    wait_until("document.querySelector('.deck audio').currentTime > .12")
    assert page.evaluate('window.requests') == []
    assert page.evaluate('window.played[0]').startswith('IMAGINE CABROBÓ')
    page.click('#listenNow')
    assert frame.evaluate("el=>el.contentWindow.vlibras.status") == 'paused'
    audio = page.locator('.deck audio')
    position = audio.evaluate('a=>a.currentTime')
    page.click('#fullSigns')
    expect(page.locator('.deck.cinema')).to_be_visible()
    style_button = page.locator('#captionStyle')
    captions = page.locator('.deck .subtitles')
    style_button.click()
    expect(page.locator('[data-position=bottom]')).to_have_attribute('aria-pressed','true')
    page.click('[data-size=extra]')
    page.click('[data-tone=high]')
    expect(captions).to_have_css('background-color','rgb(0, 0, 0)')
    assert captions.evaluate('e=>parseFloat(getComputedStyle(e).fontSize) >= 30')
    page.click('[data-page=colors]')
    page.click('[data-ink="#ffda52"]')
    expect(captions).to_have_css('color','rgb(255, 218, 82)')
    fade = page.locator('#backFade')
    fade.press('End')
    expect(page.locator('#fadeValue')).to_have_text('100%')
    expect(captions).to_have_css('background-color','rgba(0, 0, 0, 0)')
    fade.press('Home')
    fade.press('PageUp')
    expect(captions).to_have_css('background-color','rgba(0, 0, 0, 0.9)')
    page.locator('#customInk').fill('#111111')
    expect(captions).to_have_css('color','rgb(17, 17, 17)')
    assert captions.evaluate('e=>getComputedStyle(e).textShadow !== "none"')
    page.click('[data-page=style]')
    page.click('[data-tone=light]')
    expect(captions).to_have_css('background-color','rgb(255, 255, 255)')
    for width,height in [(390,844),(844,390)]:
        page.set_viewport_size({'width':width,'height':height})
        for side in ['top','bottom']:
            page.click('[data-position='+side+']')
            avatar, text = frame.bounding_box(), captions.bounding_box()
            if side == 'top':
                assert text['y'] + text['height'] <= avatar['y'] + 1
            else:
                assert avatar['y'] + avatar['height'] <= text['y'] + 1
    style_button.click()
    expect(page.locator('#captionTools')).to_be_hidden()
    for width,height in [(320,640),(390,844),(844,390),(1280,800)]:
        page.set_viewport_size({'width':width,'height':height})
        assert page.evaluate('''() => ['#signDock iframe','.deck .subtitles','#fullSigns',
        '#listenNow','.speed','.wave','.deck [data-preference=captions]'].every(s=>{
            const r=document.querySelector(s).getBoundingClientRect();
            return r.width>0 && r.height>0 && r.left>=0 && r.top>=0 &&
              r.bottom<=innerHeight+1 && r.right<=innerWidth+1
        })'''), (width,height)
    page.click('#fullSigns')
    expect(page.locator('.deck.cinema')).to_have_count(0)
    page.wait_for_timeout(150)
    assert audio.evaluate('a=>a.paused && a.currentTime') == position
    page.click('#listenNow')
    assert frame.evaluate("el=>el.contentWindow.vlibras.status") == 'playing'
    assert page.evaluate('window.played.length') == 1
    # A tela cheia não remove o iframe e ignora a pausa interna entre trechos.
    page.click('#fullSigns')
    expect(page.locator('.deck.cinema')).to_be_visible()
    initial = frame.bounding_box()
    expect(page.locator('.deck.quiet')).to_be_attached(timeout=6000)
    page.wait_for_timeout(300)
    expect(captions).to_have_css('background-color','rgb(255, 255, 255)')
    enlarged = frame.bounding_box()
    assert enlarged['width'] * enlarged['height'] > initial['width'] * initial['height']
    for width, height in [(390,844),(844,390),(1280,800)]:
        page.set_viewport_size({'width':width,'height':height})
        box = frame.bounding_box()
        captions = page.locator('.deck .subtitles').bounding_box()
        assert box['width'] >= width - 24
        assert box['y'] + box['height'] <= captions['y'] + 1
        assert height - 15 <= captions['y'] + captions['height'] <= height
    expect(page.locator('.deck .subtitles')).to_be_visible()
    box = frame.bounding_box()
    page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
    expect(page.locator('.deck.quiet')).to_have_count(0)
    page.keyboard.press('Escape')
    expect(page.locator('.deck.cinema')).to_have_count(0)
    assert page.evaluate('window.played.length') == 1
    # A fala termina primeiro. A legenda só avança quando o avatar conclui.
    audio.evaluate('a=>a.currentTime=4.39')
    wait_until("document.querySelector('.deck audio').paused")
    expect(page.locator('.deck .subtitles')).to_contain_text('Imagine Cabrobó')
    expect(page.locator('#listenNow')).to_have_attribute('aria-label','Pausar áudio e Libras')
    page.click('#listenNow')
    expect(segment).to_contain_text('Pausado')
    page.click('#listenNow')
    assert audio.evaluate('a=>a.paused')
    finish_sign = "el=>Object.assign(el.contentWindow.vlibras,{status:'idle',countGloss:{count:7,max:7}})"
    frame.evaluate(finish_sign)
    expect(segment).to_contain_text('Trecho 2 de')
    expect(page.locator('.deck .subtitles')).to_contain_text('Entre o rio')
    wait_until("document.querySelector('.deck audio').currentTime > 4.5")
    assert page.evaluate('window.played.length') == 2
    # Agora o avatar termina primeiro. O áudio continua sem pular para a frase seguinte.
    frame.evaluate(finish_sign)
    page.click('.speed')
    wait_until("document.querySelector('#signDock iframe').contentWindow.vlibras.rate === 1.25")
    assert audio.evaluate('a=>!a.paused')
    expect(segment).to_contain_text('Trecho 2 de')
    page.click('#listenNow')
    page.click('[data-jump="10"]')
    assert audio.evaluate('a=>a.paused && a.currentTime>=11.98')
    page.click('[data-jump="-10"]')
    expect(segment).to_contain_text('Pausado')
    assert audio.evaluate('a=>a.paused && a.currentTime<8.92')
    seek.evaluate("el=>{el.value=el.max;el.dispatchEvent(new Event('input'))}")
    expect(segment).to_contain_text('Trecho 19 de 19')
    page.click('#listenNow')
    wait_until("!document.querySelector('.deck audio').paused")
    frame.evaluate(finish_sign)
    audio.evaluate('a=>a.currentTime=a.duration')
    expect(segment).to_have_text('Concluído')
    page.click('#listenNow')
    expect(segment).to_contain_text('Trecho 1 de')
    wait_until("!document.querySelector('.deck audio').paused")
    page.click('#listenNow')
    assert page.evaluate('window.played.length') == 4
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size({'width':width,'height':844})
        for expanded in [True,False]:
            frame.evaluate('(el,value)=>el.contentWindow.vlibras.isExpanded=value',expanded)
            expect(dock).to_have_class('expanded' if expanded else '')
            assert frame.evaluate("""el=>{
              const r = el.getBoundingClientRect(), bounds = s=>document.querySelector(s).getBoundingClientRect();
              const photo = bounds('.portrait'), deck = bounds('.deck');
              return r.top>=bounds('.accessControls').bottom && r.top>=bounds('.transport').bottom &&
                  (photo.bottom<=r.top || photo.right<=r.left) &&
                  r.left>=deck.left && r.right<=deck.right &&
                  r.bottom<=bounds('#transcript').top && document.documentElement.scrollWidth<=innerWidth;
            }"""), (width,expanded)
    page.click('main .librasLink')
    expect(frame).to_have_count(0)
    expect(page.locator('main .librasLink')).to_have_attribute('aria-expanded','false')
    page.click('#access')
    page.click('#accessPanel .librasLink')
    expect(page.locator('#accessPanel')).not_to_be_visible()
    expect(frame).to_be_visible()
    assert len(context.pages) == 1 and page.url == address
    expect(page.frame_locator('#signDock iframe').locator('script[src*=vlibras-plugin]')).to_have_count(1)
    page.evaluate("location.hash='local/ilha-grande'")
    expect(page.locator('main .story')).to_be_visible()
    expect(dock).to_be_hidden()
    assert page.evaluate('window.played.length') == 4
    page.click('main .librasLink')
    expect(page.frame_locator('#signDock iframe').locator('script[src*=vlibras-plugin]')).to_have_count(1)
    page.locator('#signDock iframe').evaluate('el=>el.contentWindow.vlibras.isWelcomeFinished=true')
    expect(page.locator('#librasStatus')).to_contain_text('resumo')
    assert page.evaluate('window.requests.at(-1)') == page.locator('.story p').first.inner_text()
    page.evaluate("window.finish('')")
    expect(page.locator('#librasStatus')).to_contain_text('indisponível')
    expect(dock).to_be_hidden()
    assert page.evaluate('window.played.length') == 4
    assert len(context.pages) == 1
    assert not errors,errors
    print('OK: telas, fotos, salvos, mapa, áudio, GPS, offline e Libras no player')
    browser.close()

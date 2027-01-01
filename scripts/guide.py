"""검수 안내용 번호 붙인 폰 화면. 로컬 서버(LOCAL_STORE)와 시험용 로그인 뒤 실행한다: python3 guide.py 저장폴더 인증서예시.pdf"""
import re, sys
from playwright.sync_api import sync_playwright
U, OUT = "http://localhost:3100", sys.argv[1]
MARK = """(ms)=>{document.querySelectorAll('.gm').forEach(e=>e.remove());for(const [el,t,c] of ms){const r=el.getBoundingClientRect(),d=document.createElement('div');d.className='gm';d.style.cssText=`position:absolute;left:${r.left+scrollX-4}px;top:${r.top+scrollY-4}px;width:${r.width+8}px;height:${r.height+8}px;border:3px solid ${c};border-radius:14px;z-index:99;pointer-events:none`;const b=document.createElement('span');b.textContent=t;b.style.cssText=`position:absolute;right:-3px;top:-27px;height:26px;min-width:26px;padding:0 8px;border-radius:13px;background:${c};color:#fff;font:800 15px/26px sans-serif;text-align:center`;d.append(b);document.body.append(d)}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome"); c = b.new_context(viewport={"width": 390, "height": 1000}, device_scale_factor=2); g = c.new_page()
    def mark(name, *ms, focus=None):
        els = [[g.locator(s).first.element_handle(), t, "#D9480F" if t.isdigit() else "#218549"] for s, t in ms]
        g.evaluate("e=>scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-150))", (focus and g.locator(focus).first.element_handle()) or els[0][0])
        g.wait_for_timeout(200); g.evaluate(MARK, els); g.screenshot(path=f"{OUT}/{name}.png")
    g.route("**/cdn1.domeggook.com/**", lambda r: r.fulfill(path="public/img/bag.webp", content_type="image/webp"))
    r = c.request.get(U + "/api/auth/kakao?next=/find", max_redirects=0); st = re.search(r"state=([^&]+)", r.headers["location"]).group(1)
    g.goto(f"{U}/api/auth/kakao/callback?code=guide&state={st}")
    g.goto(U + "/find?q=시험"); g.click('[aria-label^="시험 상품 9 담기"]'); g.wait_for_url("**/goods/d100009**"); g.goto(U + "/goods/d100009")
    g.click("text=인증서 보고 직접 적기"); g.fill("#cert [name=no]", "12345"); g.fill("#cert [name=name]", "천연 수세미"); g.fill("#cert [name=end]", "2027-01-31")
    mark("테스트1_인증_직접_적기", ("#cert summary", "1"), ("#cert [name=no]", "2"), ("#cert [name=name]", "3"), ("#cert [name=end]", "4"), ("text=인증 저장", "5"), focus="#cert summary")
    g.click("text=인증 저장"); g.wait_for_selector("text=요청 문구 복사")
    g.goto(U); mark("테스트2_만료_알림", ("section:has-text('확인할 인증') .item", "1"), focus="text=확인할 인증")
    g.goto(U + "/goods/d100009"); mark("테스트2_요청_문구", ("#cert .st", "결과"), ("text=요청 문구 복사", "2"), focus="#cert")
    g.set_input_files("#cert [type=file]", sys.argv[2]); mark("테스트3_인증서_올리기", ("#cert [type=file]", "1"), ("text=인증서 올리기", "2"), focus="#cert h3")
    g.click("text=인증서 올리기"); g.wait_for_selector("text=인증서를 보관했어요"); mark("테스트3_인증서_열기", ("text=인증서를 보관했어요", "결과"), ("text=열어 보기", "3"), ("#cert >> text='지우기'", "4"), focus="#cert h3")
    b.close()

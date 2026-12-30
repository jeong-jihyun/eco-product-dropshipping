"""검수 안내용 번호 붙인 폰 화면. 로컬 서버(LOCAL_STORE)와 시험용 로그인 뒤 실행한다: python3 guide.py 저장폴더"""
import re, sys
from playwright.sync_api import sync_playwright
U, OUT = "http://localhost:3100", sys.argv[1]
MARK = """(ms)=>{document.querySelectorAll('.gm').forEach(e=>e.remove());for(const [el,t,c] of ms){const r=el.getBoundingClientRect(),d=document.createElement('div');d.className='gm';d.style.cssText=`position:absolute;left:${r.left+scrollX-4}px;top:${r.top+scrollY-4}px;width:${r.width+8}px;height:${r.height+8}px;border:3px solid ${c};border-radius:14px;z-index:99;pointer-events:none`;const b=document.createElement('span');b.textContent=t;b.style.cssText=`position:absolute;right:-3px;top:-27px;height:26px;min-width:26px;padding:0 8px;border-radius:13px;background:${c};color:#fff;font:800 15px/26px sans-serif;text-align:center`;d.append(b);document.body.append(d)}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome"); c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); g = c.new_page()
    def mark(name, *ms, focus=None):
        els = [[g.locator(s).first.element_handle(), t, "#D9480F" if t.isdigit() else "#218549"] for s, t in ms]
        g.evaluate("e=>scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-150))", (focus and g.locator(focus).first.element_handle()) or els[0][0])
        g.wait_for_timeout(200); g.evaluate(MARK, els); g.screenshot(path=f"{OUT}/{name}.png")
    g.goto(U + "/find"); mark("테스트1_상품_찾기", ("[name=q]", "1"), (".find .btn", "2"), (".cat >> nth=0", "3"), focus="h1")
    r = c.request.get(U + "/api/auth/kakao?next=/find", max_redirects=0); st = re.search(r"state=([^&]+)", r.headers["location"]).group(1)
    g.goto(f"{U}/api/auth/kakao/callback?code=guide&state={st}"); g.click('[aria-label="면 장바구니 담기"]'); g.wait_for_url("**/goods/p4**")
    g.fill("[name=price]", "5000"); g.wait_for_timeout(200); mark("테스트2_손해_경고", ("[name=price]", "1"), ("form .st", "결과"), focus="[name=price]")
    g.goto(U + "/my"); g.fill("[name=shop]", "지현 초록가게"); g.fill("[name=minMargin]", "30"); g.click('text="저장"'); g.wait_for_selector("text=저장했어요")
    mark("테스트3_내_기준", ("[name=shop]", "1"), ("[name=minMargin]", "2"), ("form .btn", "3"), focus="h1")
    g.goto(U + "/goods/p4"); g.click("text=이 상품 빼기"); g.wait_for_selector('text="지우기"'); mark("테스트4_상품_빼기", ('text="지우기"', "2"), focus="#remove")
    b.close()

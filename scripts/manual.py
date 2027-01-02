from ed import put,got
"""앱 안 사용법(/guide) 사진. 시험용 서버를 띄운 뒤 저장소 맨 위에서 실행한다: python3 scripts/manual.py"""
import io, re
from PIL import Image
from playwright.sync_api import sync_playwright
U = "http://localhost:3100"
MARK = """(ms)=>{document.querySelectorAll('.gm').forEach(e=>e.remove());for(const [el,t] of ms){const r=el.getBoundingClientRect(),d=document.createElement('div');d.className='gm';d.style.cssText=`position:absolute;left:${r.left+scrollX-4}px;top:${r.top+scrollY-4}px;width:${r.width+8}px;height:${r.height+8}px;border:3px solid #D9480F;border-radius:14px;z-index:99;pointer-events:none`;const b=document.createElement('span');b.textContent=t;b.style.cssText='position:absolute;right:-3px;top:-27px;height:26px;min-width:26px;padding:0 8px;border-radius:13px;background:#D9480F;color:#fff;font:800 15px/26px sans-serif;text-align:center';d.append(b);document.body.append(d)}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--lang=ko"], env={"LANGUAGE": "ko", "LANG": "ko_KR.UTF-8"}); c = b.new_context(viewport={"width": 390, "height": 1000}, device_scale_factor=2, locale="ko-KR"); g = c.new_page()
    g.route("**/cdn1.domeggook.com/**", lambda r: r.fulfill(path="public/img/bag.webp", content_type="image/webp"))
    def pic(name, box, *ms, cut=0):
        g.evaluate("()=>{document.activeElement?.blur();document.querySelector('.nav').style.display='none';scrollTo(0,0)}"); g.wait_for_timeout(300)
        g.evaluate(MARK, [[g.locator(s).first.element_handle(), t] for s, t in ms])
        z = g.locator(box).first.bounding_box(); y = max(0, z["y"] - 12)
        im = Image.open(io.BytesIO(g.screenshot(full_page=True, clip={"x": 0, "y": y, "width": 390, "height": min(z["height"] + 24, cut or 9999)}))).convert("RGB")
        im.save(f"public/guide/{name}.webp", quality=82); print(name, im.size); g.evaluate("()=>{document.querySelectorAll('.gm').forEach(e=>e.remove());document.querySelector('.nav').style.display=''}")
    g.goto(U + "/login"); pic("login", "main", (".btn.kakao", "1"), (".btn.naver", "1"), (".btn.google", "1"), cut=540)
    r = c.request.get(U + "/api/auth/kakao?next=/find", max_redirects=0); g.goto(f"{U}/api/auth/kakao/callback?code=manual&state=" + re.search(r"state=([^&]+)", r.headers["location"]).group(1))
    g.goto(U + "/find?q=에코백"); pic("pick", "main", (".find .btn", "1"), (".plus", "2"), cut=920)
    g.locator(".plus").first.click(); g.wait_for_url("**/goods/d*"); D = g.url.split("?")[0]; g.goto(D)
    tab = lambda n: g.click(f'[role=tab]:has-text("{n}")')
    g.click("text=비용 자세히 고치기"); pic("price", "#price", ("#price [name=price]", "1"), ("#price details", "2"), ("text=가격 저장", "3")); g.click("text=가격 저장"); g.wait_for_selector("text=가격을 저장했습니다")
    tab("인증"); pic("cert", "#cert", ("#cert summary", "1"), ("text=인증 없이 팔기", "2"), ("#cert [type=file]", "3")); g.click("text=인증 없이 팔기"); g.wait_for_selector("text=인증 없는 상품")
    tab("판매 글"); g.wait_for_selector(".tiptap .shot"); g.wait_for_function("[...document.querySelectorAll('.tiptap img')].every(i=>i.naturalWidth)"); g.locator(".tiptap p").nth(1).click(); g.keyboard.press("End"); g.keyboard.type(" 친환경이라 안심하십시오."); g.click("#claim >> text='저장하고 문구 점검'"); g.wait_for_selector("#claim .hit"); g.wait_for_timeout(500); g.evaluate("()=>{const e=document.querySelector('.paper');e.style.maxHeight='330px';e.scrollTop=0;const s=document.createElement('style');s.id='ms';s.textContent='#claim>.note{display:none}.tiptap .react-renderer,.tiptap .shot{max-height:150px;overflow:hidden}';document.head.append(s)}"); pic("text", "#claim", (".tiptap p", "1"), (".tiptap .shot", "2"), ("[aria-label='사진 넣기']", "3"), ("#claim >> text='저장하고 문구 점검'", "4"), ("#claim .hit", "5"))
    g.evaluate("document.querySelector('#ms').remove()"); g.locator(".tiptap .frame-cut").first.click(position={"x": 60, "y": 60}); g.wait_for_selector("[aria-label='사진 자르기']"); g.evaluate("document.querySelector('.paper').scrollTop=0"); pic("photo", "#claim .edit", cut=460)
    g.click("[aria-label='친환경 문장 지우기']"); g.wait_for_selector("#claim >> text=점검 끝남"); tab("승인"); pic("approve", "#sale", ("#sale .points", "1"), ("#sale button", "2")); g.click("#sale button"); g.wait_for_selector("#list"); pic("upload", "#list", ("text=상세 이미지 만들기", "2"), ("#list >> text=/판매가 .* 복사/", "3"), ("text=상품 대표 사진 열기", "4"), ("#list >> text=판매처에 올렸습니다", "5"))
    tab("인증"); g.click("text=인증번호 넣기"); g.click("#cert summary"); g.fill("#cert [name=no]", "예시-1"); g.fill("#cert [name=name]", "면 에코백"); g.fill("#cert [name=end]", __import__("time").strftime("%Y-%m-%d", __import__("time").localtime(__import__("time").time() + 30 * 86400))); g.click("text=인증 저장"); g.wait_for_selector("text=요청 문구 복사")
    g.goto(U); g.evaluate("()=>{const a=[...document.querySelectorAll('section')].filter(e=>/^(확인할 인증|판매 승인할)/.test(e.textContent)),d=document.createElement('div');d.id='both';d.className='home';a[0].before(d);d.append(...a)}"); pic("keep", "#both", ("#both section:nth-child(1) .item", "1"), ("#both section:nth-child(2) .item", "2"))
    import subprocess, tempfile, os
    T = tempfile.mkdtemp(); subprocess.run(["node", "scripts/sample-orders.mjs", T], check=True)
    g.goto(U + "/orders/upload"); g.set_input_files("#upload [type=file]", T + "/예시 주문 파일.xlsx"); g.wait_for_selector("text=비밀번호가 걸린"); g.fill("#upload [type=text]", "1234"); pic("order", "#upload", ("#upload [type=file]", "2"), ("#upload [type=text]", "2"), ("text=파일 열기", "2")); g.click("text=파일 열기"); g.click("text=/주문 .*건 저장하기/"); g.wait_for_url("**/check**")
    while g.locator(".need").count(): n = g.locator(".need").count(); pic("link", ".need", (".need .pickp button", "3"), cut=640); g.locator(".need .pickp button").first.click(); g.wait_for_function(f"document.querySelectorAll('.need').length<{n}")
    g.goto(U + "/orders/sheet"); g.click(".seg >> text=도매꾹"); g.set_input_files("#form [type=file]", T + "/예시 도매꾹 양식.xlsx"); g.click("text=이대로 등록"); g.wait_for_selector("text=엑셀로 받기"); pic("sheet", "#sheet", ("text=엑셀로 받기", "4"), ("text=도매꾹에 발주했습니다", "5"))
    b.close()

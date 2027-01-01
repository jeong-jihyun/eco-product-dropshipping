"""검수 안내용 번호 붙인 폰 화면. 로컬 서버(LOCAL_STORE)와 시험용 로그인 뒤 실행한다: python3 guide.py 저장폴더 인증서예시.pdf"""
import base64, re, sys
from playwright.sync_api import sync_playwright
U, OUT = "http://localhost:3100", sys.argv[1]
MARK = """(ms)=>{document.querySelectorAll('.gm').forEach(e=>e.remove());for(const [el,t,c] of ms){const r=el.getBoundingClientRect(),d=document.createElement('div');d.className='gm';d.style.cssText=`position:absolute;left:${r.left+scrollX-4}px;top:${r.top+scrollY-4}px;width:${r.width+8}px;height:${r.height+8}px;border:3px solid ${c};border-radius:14px;z-index:99;pointer-events:none`;const b=document.createElement('span');b.textContent=t;b.style.cssText=`position:absolute;right:-3px;top:-27px;height:26px;min-width:26px;padding:0 8px;border-radius:13px;background:${c};color:#fff;font:800 15px/26px sans-serif;text-align:center`;d.append(b);document.body.append(d)}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome"); c = b.new_context(viewport={"width": 390, "height": 1000}, device_scale_factor=2); g = c.new_page()
    def area(name, box, title, *ms, zoom=None):
        """왼쪽은 전체 화면에서의 위치, 오른쪽은 그 칸을 크게. box: 표시할 칸, ms: 누를 곳 번호, zoom: 크게 볼 범위(기본은 box)"""
        g.evaluate("()=>{document.querySelectorAll('.gm').forEach(e=>e.remove());document.querySelector('.nav').style.visibility='hidden';scrollTo(0,0)}")
        full = g.screenshot(full_page=True); H = g.evaluate("document.documentElement.scrollHeight"); r = g.locator(box).first.bounding_box()
        g.evaluate(MARK, [[g.locator(s).first.element_handle(), t, "#D9480F" if t.isdigit() else "#218549"] for s, t in ms])
        z = g.locator(zoom or box).first.bounding_box(); zoomed = g.screenshot(full_page=True, clip={"x": 0, "y": max(0, z["y"] - 34), "width": 390, "height": min(z["height"] + 48, 1500)})
        g.evaluate("()=>{document.querySelectorAll('.gm').forEach(e=>e.remove());document.querySelector('.nav').style.visibility=''}")
        k = 250 / 390; u = lambda b_: "data:image/png;base64," + base64.b64encode(b_).decode(); q = c.new_page(); q.set_viewport_size({"width": 760, "height": 900})
        q.set_content(f"""<body style="margin:0;padding:24px;background:#eef3ef;font-family:sans-serif;display:grid;grid-template-columns:250px 1fr;gap:28px;align-items:start;box-sizing:border-box">
<h1 style="grid-column:1/3;margin:0;font-size:24px">{title}</h1><b style="font-size:17px">1. 전체 화면에서 이 위치</b><b style="font-size:17px">2. 그 칸을 크게 보면</b>
<div style="position:relative;overflow:hidden;border-radius:14px;height:{min(H*k, max(900, (r['y']+r['height'])*k+140))}px;background:#fff"><img src="{u(full)}" style="width:250px;display:block"><div style="position:absolute;left:{r['x']*k-4}px;top:{r['y']*k-4}px;width:{r['width']*k+2}px;height:{r['height']*k+2}px;border:4px solid #D9480F;border-radius:10px;box-shadow:0 0 0 9999px rgba(20,30,24,.45);box-sizing:content-box"></div><span style="position:absolute;left:50%;transform:translateX(-50%);top:{max(4, r['y']*k-44)}px;background:#D9480F;color:#fff;font:800 18px/34px sans-serif;padding:0 16px;border-radius:17px;white-space:nowrap">여기</span></div>
<img src="{u(zoomed)}" style="width:100%;border:4px solid #D9480F;border-radius:14px;box-sizing:border-box"></body>""")
        q.wait_for_timeout(200); q.screenshot(path=f"{OUT}/{name}.png", full_page=True); q.close()
    def mark(name, *ms, focus=None):
        els = [[g.locator(s).first.element_handle(), t, "#D9480F" if t.isdigit() else "#218549"] for s, t in ms]
        g.evaluate("e=>scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-150))", (focus and g.locator(focus).first.element_handle()) or els[0][0])
        g.wait_for_timeout(200); g.evaluate(MARK, els); g.screenshot(path=f"{OUT}/{name}.png")
    g.route("**/cdn1.domeggook.com/**", lambda r: r.fulfill(path="public/img/bag.webp", content_type="image/webp"))
    r = c.request.get(U + "/api/auth/kakao?next=/find", max_redirects=0); st = re.search(r"state=([^&]+)", r.headers["location"]).group(1)
    g.goto(f"{U}/api/auth/kakao/callback?code=guide&state={st}")
    g.goto(U + "/find?q=시험"); g.click('[aria-label^="시험 상품 9 담기"]'); g.wait_for_url("**/goods/d100009**"); g.goto(U + "/goods/d100009")
    area("테스트1_위치_인증_칸", "#cert", "테스트 1. 환경표지 인증 칸 찾기", ("#cert summary", "1"))
    g.click("text=인증서 보고 직접 적기"); g.fill("#cert [name=no]", "12345"); g.fill("#cert [name=name]", "천연 수세미"); g.fill("#cert [name=end]", "2027-01-31"); g.evaluate("document.activeElement.blur()")
    area("테스트1_인증_직접_적기", "#cert details", "테스트 1. 인증 직접 적기", ("#cert [name=no]", "2"), ("#cert [name=name]", "3"), ("#cert [name=end]", "4"), ("text=인증 저장", "5"))
    g.click("text=인증 저장"); g.wait_for_selector("text=요청 문구 복사")
    g.goto(U); area("테스트2_만료_알림", "section:has(> h2:text('확인할 인증'))", "테스트 2. 홈에서 만료 알림 찾기", ("section:has(> h2:text('확인할 인증')) .item", "1"))
    g.goto(U + "/goods/d100009"); area("테스트2_요청_문구", "#cert", "테스트 2. 요청 문구 복사", ("#cert .st", "결과"), ("text=요청 문구 복사", "2"))
    g.set_input_files("#cert [type=file]", sys.argv[2]); area("테스트3_인증서_올리기", "#cert > div.stack:last-child", "테스트 3. 인증서 올리기", ("#cert [type=file]", "1"), ("text=인증서 올리기", "2"))
    g.click("text=인증서 올리기"); g.wait_for_selector("text=인증서를 보관했어요"); area("테스트3_인증서_열기", "#cert > div.stack:last-child", "테스트 3. 인증서 열고 지우기", ("text=인증서를 보관했어요", "결과"), ("text=열어 보기", "3"), ("#cert >> text='지우기'", "4"))
    b.close()

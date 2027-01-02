def put(g,text):
    g.wait_for_selector('#claim .tiptap');g.evaluate("""t=>{const e=document.querySelector('#claim .tiptap');e.focus();getSelection().selectAllChildren(e)}""",text);g.wait_for_timeout(60);g.keyboard.press('Control+a');g.keyboard.press('Backspace')
    if text: g.evaluate("""t=>{const e=document.querySelector('#claim .tiptap'),d=new DataTransfer();d.setData('text/plain',t);e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}""",text)
    g.wait_for_timeout(60)
def got(g):
    g.wait_for_selector('#claim .tiptap');return g.evaluate("[...document.querySelectorAll('#claim .tiptap>*')].filter(e=>!e.matches('.react-renderer,.shot')).map(e=>e.innerText.trim()).filter(Boolean).join('\\n')")

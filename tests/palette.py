"""Chromium AA text and horizontal-overflow audit. Usage: python3 tests/palette.py [URL] [width ...]."""
import sys
from collections import Counter

from playwright.sync_api import sync_playwright
from ui import accept_guide


BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4397/"
WIDTHS = sorted(set(map(int, sys.argv[2:]))) or [320, 390, 1440]

# Compare text colors before font antialiasing. Composite foreground and background
# separately through each ancestor so group opacity also affects opaque descendants.
# Measures computed color layers, not image pixels or decorative SVGs.
AUDIT = r"""() => {
  const modal = [...document.querySelectorAll('dialog[open]')].at(-1)
  const root = modal || document.body
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', {willReadFrequently:true})
  const colors = new Map(), styles = new Map()
  function rgba(css) {
    if (!colors.has(css)) {
      ctx.clearRect(0,0,1,1)
      ctx.fillStyle = css
      ctx.fillRect(0,0,1,1)
      const [r,g,b,a] = ctx.getImageData(0,0,1,1).data
      colors.set(css,[r,g,b,a/255])
    }
    return colors.get(css)
  }
  function over(front,back) {
    const a = front[3], b = back[3]*(1-a), sum = a+b
    if (!sum) return [0,0,0,0]
    return [0,1,2].map(i=>(front[i]*a + back[i]*b)/sum).concat(sum)
  }
  function layer(pixel,style) {
    const c = over(pixel,rgba(style.backgroundColor))
    c[3] *= Number(style.opacity)
    const bright = /brightness\(([\d.]+)\)/.exec(style.filter)
    if (bright) for (let i=0;i<3;i++) c[i]=Math.min(255,c[i]*Number(bright[1]))
    return c
  }
  function luminance(rgb) {
    const [r,g,b] = rgb.map(n=>n/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4)
    return 0.2126*r + 0.7152*g + 0.0722*b
  }
  function hex(rgb) {
    return '#' + rgb.slice(0,3).map(c=>Math.round(c).toString(16).padStart(2,'0')).join('')
  }
  function name(el) {
    if (el.id) return '#'+el.id
    const here = el.localName + [...el.classList].map(c=>'.'+c).join('')
    const parent = el.parentElement
    return parent ? (parent.id?'#'+parent.id:parent.localName+[...parent.classList].map(c=>'.'+c).join(''))+' > '+here : here
  }
  function style(el) {
    if (!styles.has(el)) styles.set(el,getComputedStyle(el))
    return styles.get(el)
  }
  const failures = [], overflow = []
  let count = 0, minimum = Infinity
  // The translucent header is a full-size pseudo-element behind the text.
  const header = document.querySelector('#top')
  const glass = header && getComputedStyle(header,'::before')
  const tint = glass && glass.content !== 'none' ? rgba(glass.backgroundColor).slice() : null
  if (tint) tint[3] *= Number(glass.opacity)
  for (const el of [document.documentElement, root, ...root.querySelectorAll('.in-body,main,section,form')]) {
    if (el.clientWidth && el.scrollWidth>el.clientWidth+1)
      overflow.push(name(el)+' '+el.scrollWidth+'px > '+el.clientWidth+'px')
  }
  // A horizontal scene list has more items than fit on one screen. Bring
  // each tile into view and verify that it fits the list and the viewport.
  const tracks = new Map()
  for (const el of root.querySelectorAll('*')) {
    if (el.matches('.c-shelf-track > .c-scene-tile')) {
      const track = el.parentElement
      if (!tracks.has(track)) tracks.set(track, track.scrollLeft)
      const box = track.getBoundingClientRect()
      track.scrollBy({left:el.getBoundingClientRect().left-box.left,behavior:'instant'})
      const tile = el.getBoundingClientRect()
      if (tile.left<box.left-1 || tile.right>box.right+1)
        overflow.push(name(el)+' outside scroll area')
    }
    if (el.closest('script,style,svg,option,template,[hidden],[inert],[aria-hidden="true"],:disabled,[aria-disabled="true"]')
        || el.closest('label')?.control?.disabled) continue
    let sample = '', placeholder = false
    if (el.matches('input,textarea')) {
      if (el.matches('[type=checkbox],[type=radio],[type=file],[type=hidden],[type=range]')) continue
      placeholder = el.matches(':placeholder-shown') && !!el.placeholder
      sample = placeholder ? el.placeholder : (el.value || (el.type==='date'?'date':''))
      if (el.type==='password' && !placeholder && sample) sample='password'
    } else if (el.matches('select')) {
      sample = el.selectedOptions[0]?.textContent || ''
    } else {
      sample = [...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.nodeValue).join(' ')
    }
    sample = sample.trim().replace(/\s+/g,' ')
    if (!/[\p{L}\p{N}]/u.test(sample) || !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue
    const rect = el.getBoundingClientRect()
    if (rect.width<=0 || rect.height<=0) continue
    if (rect.left < -1 || rect.right > innerWidth+1) overflow.push(name(el)+' x='+Math.floor(rect.left)+'…'+Math.ceil(rect.right))
    const ink = placeholder ? getComputedStyle(el,'::placeholder') : style(el)
    let fg = rgba(ink.color).slice(), bg = [0,0,0,0]
    if (placeholder) fg[3] *= Number(ink.opacity)
    for (let node=el;node;node=node.parentElement) {
      const s=style(node)
      if (node===header && tint) {
        fg=over(fg,tint)
        bg=over(bg,tint)
      }
      fg=layer(fg,s)
      bg=layer(bg,s)
    }
    fg=over(fg,[255,255,255,1])
    bg=over(bg,[255,255,255,1])
    const f=luminance(fg), b=luminance(bg)
    const ratio=(Math.max(f,b)+0.05)/(Math.min(f,b)+0.05)
    minimum = Math.min(minimum, ratio)
    count++
    if (ratio<4.5) failures.push({
      selector:name(el)+(placeholder?'::placeholder':''), sample:sample.slice(0,42),
      ratio:ratio.toFixed(3), fg:hex(fg), bg:hex(bg)
    })
  }
  for (const [track, left] of tracks) track.scrollTo({left,behavior:'instant'})
  return {count, minimum, failures, overflow:[...new Set(overflow)]}
}"""


def visit(browser, theme, issues):
    page = browser.new_page(viewport={"width": max(WIDTHS), "height": 900},
                            reduced_motion="reduce", service_workers="block")
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: issues.setdefault(f"{theme} JS {e}", ""))
    page.goto(BASE, wait_until="domcontentloaded")
    page.locator(".c-hero").wait_for()

    def click(action, key="do"):
        page.locator(f'[data-{key}="{action}"]:visible').first.click()

    if theme == "dark":
        click("theme")
    assert page.locator("html").get_attribute("data-theme") == theme, (theme, issues)
    checked = Counter()
    minimum = 21.0

    def inspect(view, hover=None):
        nonlocal minimum
        page.mouse.move(1, 1)
        for width in WIDTHS:
            page.set_viewport_size({"width": width, "height": 900 if width >= 600 else 700})
            if hover:
                page.locator(hover).first.hover()
            report = page.evaluate(AUDIT)
            minimum = min(minimum, report["minimum"])
            assert report["count"], f"{theme} {view}: no rendered text"
            checked[width] += report["count"]
            for row in report["failures"]:
                key = f"{theme} {row['ratio']}:1 {row['fg']} on {row['bg']} {row['selector']}"
                issues.setdefault(key, f"{view} {width}px {row['sample']!r}")
            for info in report["overflow"]:
                issues.setdefault(f"{theme} overflow {view} {width}px {info}", "")

    def popup(action):
        click(action)
        page.locator("dialog[open]").wait_for()
        inspect(action)
        page.keyboard.press("Escape")
        page.locator("dialog[open]").wait_for(state="hidden")

    inspect("home")
    inspect("start-hover", '.c-cta-row [data-do=start]')
    for action in ("plan", "goal", "weekly", "api"):
        popup(action)
    for action in ("profile", "map", "classic", "library"):
        click(action)
        inspect(action)
    popup("format")
    page.fill("#searchWord", "sustain")
    inspect("lookup")
    click("home")
    click("short")
    inspect("first-use")
    accept_guide(page)
    inspect("study")
    click("flip")
    inspect("definition")
    for grade in (1, 2, 3):
        inspect(f"grade-{grade}-hover", f'[data-do="rate:{grade}"]')
    popup("synonym:0")
    click("rate:3")
    page.locator(".grade").first.wait_for(state="detached")
    click("home")
    inspect("resume")
    click("errors")
    inspect("errors")
    click("daily-errors")
    inspect("mistakes")
    page.locator('[data-practice="spell"]').click()
    inspect("spelling")
    page.fill("#spelling input", "wrong")
    page.locator("#spelling button").click()
    page.locator("#result .oops").wait_for()
    inspect("incorrect")
    click("next")
    inspect("finish")
    click("home")
    click("errors")
    click("repeated")
    page.locator("dialog[open] summary").first.click()
    inspect("repeated")
    page.keyboard.press("Escape")
    popup("weekly")
    click("home")
    for action in ("play:pair", "games", "speaking"):
        click(action)
        inspect(action)
    click("p2", "ac")
    page.fill("#coach textarea", "I enjoy hiking because the air is clean.")
    click("review", "ac")
    page.locator(".ac-pill").first.wait_for()
    inspect("speaking-review")
    click("writing")
    inspect("writing")
    click("example", "ac")
    click("submit", "ac")
    page.locator(".ac-results").wait_for()
    inspect("feedback")
    click("generate")
    inspect("generate")
    click("make", "ac")
    page.locator(".ac-passage summary").first.click()
    inspect("practice")
    print(theme, "rendered text checks", dict(checked), f"minimum {minimum:.3f}:1", flush=True)
    page.close()


if __name__ == "__main__":
    issues = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        for theme in ("light", "dark"):
            visit(browser, theme, issues)
        browser.close()
    for issue, example in sorted(issues.items()):
        print(issue, example)
    if issues:
        raise SystemExit(f"FAIL {len(issues)} distinct issues (first example per style)")
    print("PASS contrast >= 4.5:1 and no horizontal overflow")

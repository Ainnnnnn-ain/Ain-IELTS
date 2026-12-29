"""Shared Playwright interactions for the current app."""
from playwright.sync_api import expect


def accept_guide(page, *, touch=False):
    """Read the three ratings and dismiss the real study guide."""
    popup = page.locator('#popup[open]')
    guide = popup.locator('.srs-guide')
    expect(guide).to_be_visible()
    expect(guide.locator('.srs-guide-row b')).to_have_text(['认识', '模糊', '不认识'])
    expect(guide).to_contain_text('1 → 2 → 4 → 7 → 15 → 30 天')
    close = popup.locator('.btn[data-do=close]')
    if touch:
        close.tap()
    else:
        close.click()
    expect(popup).to_be_hidden()
    page.wait_for_function("!document.activeElement.closest('#popup')")

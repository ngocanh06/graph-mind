import time
from playwright.sync_api import sync_playwright

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.goto("http://localhost:5173", wait_until="domcontentloaded")
        time.sleep(2)

        # Login if needed
        pw = page.locator("input[type='password']").first
        if pw.is_visible():
            print("Logging in...")
            page.locator("input[type='text']").first.fill("exec")
            pw.fill("123456")
            page.locator("button[type='submit']").first.click()
            time.sleep(3)

        print("Navigating to Copilot...")
        page.locator("a[href*='#copilot'], button:has-text('AI Copilot')").first.click()
        time.sleep(2)

        # Check for textarea
        ta = page.locator("textarea").first
        print("Textarea visible:", ta.is_visible())
        ta.fill("Khách hàng nào có doanh thu cao nhất?")
        time.sleep(1)

        send_btn = page.locator("button[type='submit']").first
        print("Send button visible:", send_btn.is_visible(), "disabled:", send_btn.is_disabled())
        send_btn.click()
        print("Clicked send! Waiting for AI response...")

        # Poll for response
        for i in range(25):
            time.sleep(2)
            # check if AI message rendered
            ai_cards = page.locator("div:has-text('Roger Harui'), div:has-text('VIP Hạng 1'), div:has-text('Doanh số tích lũy'), div:has-text('Trích dẫn nguồn')")
            if ai_cards.count() > 0:
                print(f"Success! AI response card appeared after { (i+1)*2 } seconds!")
                break
            print(f"  ...waiting ({ (i+1)*2 }s)")

        page.screenshot(path="docs/ui_screenshots/copilot_live_check.png")
        print("Saved screenshot to docs/ui_screenshots/copilot_live_check.png")

        # Check if ErrorBoundary happened
        err = page.locator("text='Đã xảy ra lỗi khi hiển thị giao diện'")
        if err.is_visible():
            print("ERROR: ErrorBoundary is VISIBLE!")
        else:
            print("SUCCESS: No ErrorBoundary! View is clean and interactive.")

        browser.close()

if __name__ == "__main__":
    main()

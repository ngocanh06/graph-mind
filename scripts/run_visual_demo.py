import time
from playwright.sync_api import sync_playwright

def main():
    print("==========================================================")
    print("  GRAPHMIND - VISUAL DEMO TRÌNH DIỄN GIAO DIỆN TRỰC TIẾP")
    print("  Trình duyệt Chromium sẽ tự động bật lên trên màn hình!")
    print("==========================================================")

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=False,
            slow_mo=600,
            args=["--start-maximized"]
        )
        context = browser.new_context(no_viewport=True)
        page = context.new_page()

        # 1. Truy cập hệ thống
        print("\n[*] Bước 1: Mở ứng dụng tại http://localhost:5173...")
        page.goto("http://localhost:5173", wait_until="domcontentloaded")
        time.sleep(2)

        # 2. Kiểm tra Đăng nhập
        pw = page.locator("input[type='password']").first
        if pw.is_visible():
            print("[*] Bước 2: Nhập thông tin đăng nhập Executive (exec / 123456)...")
            id_input = page.locator("input[name='identifier'], input[placeholder*='Email'], input[placeholder*='Username'], input[type='text']").first
            id_input.fill("exec")
            time.sleep(0.5)
            pw.fill("123456")
            time.sleep(0.5)
            login_btn = page.locator("button[type='submit'], button:has-text('Đăng nhập'), button:has-text('Login')").first
            login_btn.click()
            time.sleep(3)
        else:
            print("[*] Bước 2: Đã có phiên đăng nhập sẵn.")

        # 3. Trình diễn Trang chủ / Dashboard
        print("\n[*] Bước 3: Trình diễn Dashboard (Chỉ số KPI, Doanh thu, Cảnh báo)...")
        page.evaluate("window.scrollTo({ top: 350, behavior: 'smooth' })")
        time.sleep(2)
        page.evaluate("window.scrollTo({ top: 700, behavior: 'smooth' })")
        time.sleep(2)
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
        time.sleep(1.5)

        # 4. Trình diễn Trợ lý AI Copilot
        print("\n[*] Bước 4: Chuyển sang màn hình Trợ lý AI Copilot (#copilot)...")
        copilot_btn = page.locator("a[href*='#copilot'], button:has-text('AI Copilot'), span:has-text('AI Copilot')").first
        if copilot_btn.is_visible():
            copilot_btn.click()
            time.sleep(2)

        print("[*] Bước 5: Tự động nhập câu hỏi vào ô chat AI...")
        chat_input = page.locator("form textarea, textarea[placeholder*='Đặt câu hỏi'], textarea").first
        if chat_input.is_visible():
            chat_input.click()
            time.sleep(0.5)
            question = "Khách hàng nào có doanh thu cao nhất trong hệ thống?"
            chat_input.fill(question)
            time.sleep(1)

            print("[*] Bước 6: Bấm nút Gửi tin nhắn...")
            send_btn = page.locator("button[type='submit']:has-text('Gửi'), button:has-text('Gửi'), button[type='submit']").first
            if send_btn.is_visible():
                send_btn.click()
            else:
                chat_input.press("Enter")

            print("[*] Bước 7: Đang đợi AI Copilot phản hồi (suy luận kết hợp Neo4j + Qdrant)...")
            for _ in range(25):
                time.sleep(2)
                ai_cards = page.locator("div:has-text('Roger Harui'), div:has-text('VIP Hạng 1'), div:has-text('Doanh số tích lũy'), div:has-text('Trích dẫn nguồn')")
                if ai_cards.count() > 0:
                    print("    => [OK] AI đã trả lời thành công kèm thẻ trực quan và trích dẫn!")
                    break

            time.sleep(2)
            page.evaluate("window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })")
            time.sleep(2)

        # 5. Trình diễn chuyển đổi các module khác
        menu_items = [
            ("Kho hợp đồng & File", ["a[href*='#connectors']", "span:has-text('Kho hợp đồng')"]),
            ("Đồ thị tri thức Graph", ["a[href*='#graph']", "span:has-text('Đồ thị Tri thức')"]),
            ("Quy trình SOP", ["a[href*='#sop']", "span:has-text('Quy trình SOP')"]),
            ("Cảnh báo rủi ro", ["a[href*='#risks']", "span:has-text('Cảnh báo rủi ro')"]),
        ]

        print("\n[*] Bước 8: Tự động bấm xem các màn hình chức năng...")
        for name, selectors in menu_items:
            print(f"    - Xem module: {name}...")
            for sel in selectors:
                loc = page.locator(sel).first
                if loc.is_visible():
                    loc.click()
                    time.sleep(2.5)
                    break

        # 6. Trình diễn nút chuyển Dark / Light mode và Ngôn ngữ
        print("\n[*] Bước 9: Trình diễn nút đổi giao diện Sáng / Tối và Ngôn ngữ...")
        theme_btn = page.locator("button:has-text('Dark'), button:has-text('Light'), button[title*='Chế độ']").first
        if theme_btn.is_visible():
            theme_btn.click()
            time.sleep(1.5)
            theme_btn.click()
            time.sleep(1)

        lang_btn = page.locator("button:has-text('VI'), button:has-text('EN')").first
        if lang_btn.is_visible():
            lang_btn.click()
            time.sleep(1.5)
            lang_btn.click()
            time.sleep(1)

        # 7. Quay lại màn hình Copilot để người dùng theo dõi
        print("\n[*] Bước 10: Quay lại màn hình AI Copilot...")
        if copilot_btn.is_visible():
            copilot_btn.click()
            time.sleep(2)

        print("\n==========================================================")
        print("  HOÀN THÀNH QUÁ TRÌNH TRÌNH DIỄN TỰ ĐỘNG!")
        print("  Trình duyệt sẽ giữ mở trong 60 giây để bạn theo dõi & sử dụng.")
        print("==========================================================")
        time.sleep(60)

        browser.close()

if __name__ == "__main__":
    main()

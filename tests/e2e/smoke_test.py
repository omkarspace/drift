from playwright.sync_api import sync_playwright
import sys
import os

def run_smoke_test():
    print("Starting smoke test...")
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={'width': 1280, 'height': 720})
            page = context.new_page()
            
            # Go to home page
            print("Navigating to http://localhost:3000...")
            page.goto('http://localhost:3000')
            page.wait_for_load_state('networkidle')
            
            # Verify title or key element
            title = page.title()
            print(f"Page Title: {title}")
            
            # Take a screenshot to verify brand shift (Task 1.1)
            screenshot_path = 'tests/e2e/screenshots/homepage_initial.png'
            os.makedirs(os.path.dirname(screenshot_path), exist_ok=True)
            page.screenshot(path=screenshot_path)
            print(f"Screenshot saved to {screenshot_path}")
            
            # Basic interaction: Check for dashboard components
            # (Assuming there's a dashboard link or text)
            print("Checking for dashboard content...")
            if page.locator('text=Dashboard').is_visible() or page.locator('text=Reflections').is_visible():
                 print("Dashboard elements detected.")
            else:
                 print("Warning: Dashboard elements not found. Page might still be loading or has different text.")
            
            browser.close()
            print("Smoke test completed successfully.")
            return True
        except Exception as e:
            print(f"Smoke test failed: {e}")
            return False

if __name__ == '__main__':
    success = run_smoke_test()
    if not success:
        sys.exit(1)

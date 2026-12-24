"""Exercise the built explorer at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build import build


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.set_default_timeout(5000)
                base = f"http://127.0.0.1:{server.server_port}/example-tool/"
                for width in (1280,390,320,768,900):
                    page.set_viewport_size({"width":width, "height":950})
                    page.goto(base+"#year=2025&core=3.5&security=1.5&base=3.5")
                    page.reload()
                    page.wait_for_selector("#tool")
                    assert page.locator("#amount").inner_text()=="$162.36B"
                    assert page.locator("#difference").inner_text()=="+$48.71B"
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
                    if width in (390,1280):
                        page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=str(screenshots/f"width{width}.png"))
                    page.get_by_text("Core only", exact=True).click()
                    assert page.locator("#b").inner_text()=="$0"
                    page.locator("#core").press("Home")
                    assert page.locator("#amount").inner_text()=="$0"
                    assert page.locator("#difference").inner_text().startswith("−")
                    page.locator("#plot button").first.click()
                    assert page.locator("#year").input_value()=="1981"
                    page.select_option("#year","2025")
                    page.get_by_text("One more point", exact=True).click()
                    with page.expect_download() as info:
                        page.click("#download")
                    assert "32472080000" in info.value.path().read_text()
                assert not errors,errors
                browser.close()
            print("Browser checks passed")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()

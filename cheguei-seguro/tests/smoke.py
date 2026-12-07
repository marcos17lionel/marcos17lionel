from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os

ROOT = Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=ROOT)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    with sync_playwright() as p:
        binary = os.getenv("CHROMIUM_EXECUTABLE")
        browser = p.chromium.launch(**({"executable_path": binary} if binary else {}))
        page = browser.new_page(
            viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
            geolocation={"latitude": 0, "longitude": 0, "accuracy": 20},
            permissions=["geolocation"],
        )
        external = []
        page.on("request", lambda request: external.append(request.url) if not request.url.startswith(origin + "/") else None)
        page.goto(origin)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert page.evaluate("classify(100,20,120)") == "inside"
        assert page.evaluate("classify(140,20,120)") == "unknown"
        assert page.evaluate("classify(NaN,20,120)") == "unknown"
        for button, status in [("Chegada", "Dentro da zona"), ("Sinal impreciso", "Inconclusivo"), ("Fora da zona", "Fora da zona")]:
            page.get_by_role("button", name=button, exact=True).click()
            expect(page.locator("#demo-state")).to_contain_text(status)
        page.get_by_role("button", name="Testar minha localização").click()
        expect(page.locator("#live-state")).to_have_text("Leitura local concluída")
        expect(page.locator("#live-detail")).to_contain_text("±20 m")
        page.get_by_role("button", name="Limpar tela").click()
        expect(page.locator("#live-state")).to_have_text("Nenhuma leitura feita")
        assert page.evaluate("localStorage.length === 0 && sessionStorage.length === 0")
        page.add_init_script("""
            navigator.geolocation.getCurrentPosition = (success, fail) =>
                setTimeout(() => fail({code: 1}), 120);
        """)
        page.reload()
        page.get_by_role("button", name="Testar minha localização").click()
        expect(page.locator("#live-detail")).to_contain_text("permissão de localização")
        page.evaluate("navigator.geolocation.getCurrentPosition = success => setTimeout(() => success({timestamp: Date.now(), coords:{accuracy:20}}), 150)")
        page.get_by_role("button", name="Testar minha localização").click()
        page.get_by_role("button", name="Limpar tela").click()
        page.evaluate("new Promise(resolve => setTimeout(resolve, 200))")
        expect(page.locator("#live-state")).to_have_text("Nenhuma leitura feita")
        assert not external, external
        browser.close()
    server.shutdown()
print("OK: simulação, leitura local, recusa, limpeza, mobile e nenhuma requisição externa.")


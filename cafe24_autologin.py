"""카페24 관리자 자동 로그인 — 로그인 화면이 뜨면 '로그인' 버튼만 눌러 준다 (12/17).

왜 두는가: 카페24 관리자는 한동안 안 쓰면 세션이 끊겨 로그인 화면(eclogin.cafe24.com)으로 간다.
적재용 크롬에는 아이디·비밀번호가 저장돼 있어 칸은 크롬이 채워 두므로, 버튼만 누르면 다시 들어간다.

비밀번호는 여기서 읽지도 넣지도 않는다 — 크롬이 채워 둔 그대로 버튼만 누른다.
누르는 것은 크롬 디버깅 프로토콜의 진짜 마우스 입력(Input.dispatchMouseEvent)이다.
자바스크립트 click() 으로는 안 된다: 크롬은 사람이 화면을 만지기 전까지 자동 채운 비밀번호를
페이지에 넘겨주지 않으므로, 빈 칸으로 제출돼 '비밀번호를 입력해 주세요'가 뜬다.

    press_login(cdp)     cdp(method, params) -> result 를 받는다.
                         셀레니움이면 driver.execute_cdp_cmd, 아니면 tab_cdp(웹소켓 주소) 로 만든다.
"""

from __future__ import annotations

import json
import time

# 로그인 화면이면 비밀번호 칸과 로그인 버튼의 가운데 좌표를 돌려준다. 아니면 null.
FIND = r"""
(() => {
  const pw = document.querySelector('#userpasswd') || document.querySelector('input[type=password]');
  if (!pw || !pw.offsetParent) return null;
  const btn = [...document.querySelectorAll('button, input[type=submit], a')].find(b =>
      /form_check/.test(b.getAttribute('onclick') || '') ||
      ((b.textContent || b.value || '').replace(/\s/g, '') === '로그인'));
  if (!btn) return {found: false};
  btn.scrollIntoView({block: 'center'});
  const r = btn.getBoundingClientRect();
  return {found: true, x: r.left + r.width / 2, y: r.top + r.height / 2};
})()
"""

# 버튼을 누른 뒤 화면에 뜬 안내 글(틀린 비밀번호 등)을 짧게 읽는다.
NOTICE = r"""
(() => {
  const bits = [...document.querySelectorAll('.mError, .txtWarn, .errorMsg, [class*=error], [class*=Error]')]
      .filter(e => e.offsetParent && e.textContent.trim()).map(e => e.textContent.trim());
  return bits.join(' / ').slice(0, 120);
})()
"""


def is_login_url(url: str) -> bool:
    url = url or ""
    return "eclogin.cafe24.com" in url or "/admin/php/shop1" in url or "/comLogin" in url


def evaluate(cdp, expression: str):
    result = cdp("Runtime.evaluate", {"expression": expression, "returnByValue": True})
    return ((result or {}).get("result") or {}).get("value")


def mouse_click(cdp, x: float, y: float) -> None:
    for kind in ("mouseMoved", "mousePressed", "mouseReleased"):
        params = {"type": kind, "x": x, "y": y}
        if kind != "mouseMoved":
            params.update(button="left", clickCount=1)
        cdp("Input.dispatchMouseEvent", params)
        time.sleep(0.05)


def press_login(cdp) -> str:
    """로그인 화면이면 버튼을 한 번 누른다.

    돌려주는 값: 'clicked'(눌렀음) · 'nologin'(로그인 화면이 아님) · 'nobutton'(버튼을 못 찾음)
    """
    spot = evaluate(cdp, FIND)
    if not spot:
        return "nologin"
    if not spot.get("found"):
        return "nobutton"
    try:
        cdp("Page.bringToFront", {})
    except Exception:
        pass
    # 먼저 빈 곳을 한 번 눌러 '사람이 만졌다'를 알린다 — 그래야 크롬이 채운 비밀번호를 페이지에 넘긴다
    mouse_click(cdp, 5, 5)
    time.sleep(0.4)
    spot = evaluate(cdp, FIND) or spot
    mouse_click(cdp, spot["x"], spot["y"])
    return "clicked"


def login_notice(cdp) -> str:
    try:
        return evaluate(cdp, NOTICE) or ""
    except Exception:
        return ""


def tab_cdp(ws_url: str):
    """탭 하나의 웹소켓에 붙어 cdp(method, params) 함수를 만든다. 다 쓰면 cdp.close()."""
    import websocket                                   # websocket-client — 셀레니움을 깔면 같이 깔린다

    sock = websocket.create_connection(ws_url, timeout=15, suppress_origin=True)
    counter = [0]

    def cdp(method: str, params: dict | None = None):
        counter[0] += 1
        ident = counter[0]
        sock.send(json.dumps({"id": ident, "method": method, "params": params or {}}))
        while True:
            message = json.loads(sock.recv())
            if message.get("id") == ident:
                if "error" in message:
                    raise RuntimeError(f"{method}: {message['error'].get('message')}")
                return message.get("result") or {}

    cdp.close = sock.close
    return cdp

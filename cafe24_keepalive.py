"""카페24 관리자 로그인 유지 — 적재용 크롬(포트 9222)에 카페24 관리자 화면을 잠깐 열었다 닫는다.

왜 두는가 (12/16): 카페24 UTM 30일 적재는 하루 세 번(08:30 · 13:30 · 18:30)만 돈다.
적재가 끝나면 카페24 탭을 닫으므로, 그 사이 5시간 동안 아무도 관리자를 안 쓴다.
카페24 관리자는 한동안 안 쓰면 로그아웃되므로 다음 회차가 로그인 화면에서 멈춰 실패했다
('카페24 관리자 로그인이 만료됐습니다'). 그래서 20분마다 관리자 화면을 한 번 열어 세션을 살려 둔다.

셀레니움을 쓰지 않는다 — 크롬 디버깅 포트의 HTTP 창구(/json/new · /json/list · /json/close)만 쓴다.
그래서 적재 스크립트가 붙어 있는 중이어도 부딪히지 않고, 크롬 창을 닫지도 않는다.
자기가 연 탭 하나만 닫는다.

    pyw cafe24_keepalive.py           (작업 스케줄러가 20분마다 부른다 · 창이 뜨지 않는다)
    py  cafe24_keepalive.py           (손으로 확인할 때 — 결과를 화면에 찍는다)

로그인 화면으로 튕겼으면 크롬이 채워 둔 아이디·비밀번호로 **로그인 버튼만 눌러** 다시 들어간다 (12/17,
cafe24_autologin.py). 눌렀는데도 못 들어가면(비밀번호가 바뀌었다든가) 다음부터는 누르지 않는다 —
틀린 비밀번호로 20분마다 누르면 계정이 잠긴다. 사람이 한 번 로그인해 살아나면 다시 누른다.

결과는 cafe24-keepalive.log 에 남긴다. 매번 적으면 하루 72줄이라 **상태가 바뀔 때만** 적는다
(살아 있음 → 풀림, 풀림 → 살아 있음, 크롬 없음).
"""

from __future__ import annotations

import json
import sys
import time
import urllib.request
from pathlib import Path

PORT = 9222
MALL = "minixstore"
ADMIN_PAGE = f"https://{MALL}.cafe24.com/disp/admin/shop1/menu/cafe24analytics?type=channel-analysis-utm"
WAIT = 50            # 관리자 화면이 뜨기를 기다리는 시간(초) — 자동 로그인까지 넣어 넉넉히

HERE = Path(__file__).resolve().parent
LOG = HERE / "cafe24-keepalive.log"
STATE = HERE / "cafe24-keepalive.state"


def say(text: str) -> None:
    try:
        if sys.stdout:
            print(text)
    except Exception:
        pass                                         # pyw 로 돌면 출력할 곳이 없다


def record(state: str, text: str) -> None:
    """상태가 바뀌었을 때만 로그에 한 줄 남긴다."""
    say(text)
    before = STATE.read_text(encoding="utf-8").strip() if STATE.exists() else ""
    if before == state:
        return
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    try:
        with open(LOG, "a", encoding="utf-8") as file:
            file.write(f"{stamp} · {text}\n")
        STATE.write_text(state, encoding="utf-8")
    except OSError:
        pass


def call(path: str, method: str = "GET"):
    request = urllib.request.Request(f"http://127.0.0.1:{PORT}/json{path}", method=method)
    with urllib.request.urlopen(request, timeout=10) as response:
        body = response.read()
    try:
        return json.loads(body or b"null")
    except ValueError:
        return None


def tab_info(tab_id: str) -> dict:
    for tab in call("/list") or []:
        if tab.get("id") == tab_id:
            return tab
    return {}


def tab_url(tab_id: str) -> str:
    return tab_info(tab_id).get("url") or ""


def main() -> int:
    try:
        call("/version")
    except Exception:
        record("nochrome", "적재용 크롬(포트 9222)이 꺼져 있습니다 — 카페24적재.bat 을 눌러 다시 띄워 주세요")
        return 1

    # 빈 탭을 먼저 열고, 알림창(alert)을 끈 뒤 관리자 화면으로 간다.
    # 세션이 끊기면 'Session이 종료되었거나…' 알림이 뜨는데, 그게 떠 있으면 탭이 멈춰 버튼을 누를 수 없다 (12/17)
    tab = call("/new?about:blank", method="PUT") or {}
    tab_id = tab.get("id") or ""
    if not tab_id:
        record("error", "카페24 관리자 탭을 열지 못했습니다")
        return 1

    from cafe24_autologin import is_login_url, press_login, tab_cdp
    before = STATE.read_text(encoding="utf-8").strip() if STATE.exists() else ""
    may_click = before != "loginfail"                # 눌러도 안 됐던 뒤로는 사람이 살릴 때까지 안 누른다
    alive = False
    clicked = False
    url = ""
    cdp = None
    try:
        cdp = tab_cdp(tab.get("webSocketDebuggerUrl") or "")
        cdp("Page.enable", {})
        cdp("Page.addScriptToEvaluateOnNewDocument", {"source": "window.alert = () => {};"})
        cdp("Page.navigate", {"url": ADMIN_PAGE})
        deadline = time.time() + WAIT
        while time.time() < deadline:
            time.sleep(3)
            url = tab_url(tab_id)
            if "cafe24analytics" in url:
                time.sleep(3)                        # 끊긴 세션이면 곧 로그인 화면으로 넘어간다
                url = tab_url(tab_id)
                if "cafe24analytics" not in url:
                    continue
                alive = True
                time.sleep(5)                        # 화면 안의 요청까지 다 나가도록 잠깐 더 둔다
                break
            if clicked and "/disp/admin" in url:     # 로그인 뒤 대시보드로 갔으면 애널리틱스로 다시
                cdp("Page.navigate", {"url": ADMIN_PAGE})
                continue
            if is_login_url(url) and may_click and not clicked:
                time.sleep(2)                        # 크롬이 칸을 채울 틈
                try:
                    clicked = press_login(cdp) == "clicked"
                except Exception as error:
                    say(f"로그인 버튼 누르기 실패: {error}")
                    may_click = False
    except Exception as error:
        say(f"탭 다루기 실패: {error}")
    finally:
        if cdp:
            try:
                cdp.close()
            except Exception:
                pass
        try:
            # 자기가 연 탭만 닫는다. 그게 마지막 탭이면 크롬이 통째로 꺼지고 로그인도 사라지므로
            # 빈 탭을 먼저 하나 연다 (REQUESTS 36-68a — 적어 놓고 빠져 있던 것, 12/16 채움)
            others = [t for t in (call("/list") or [])
                      if t.get("type") == "page" and t.get("id") != tab_id]
            if not others:
                call("/new?about:blank", method="PUT")
            call(f"/close/{tab_id}")
        except Exception:
            pass

    if alive:
        if clicked:
            record("relogin", "카페24 관리자 로그인이 풀려 있어 로그인 버튼을 눌러 다시 들어갔습니다")
        record("alive", "카페24 관리자 로그인 살아 있음 (유지 중)")
        return 0
    if clicked:
        record("loginfail", "카페24 로그인 버튼을 눌렀는데도 못 들어갔습니다 — 비밀번호가 바뀌었을 수 있으니 "
                            "카페24적재.bat 을 눌러 손으로 로그인해 주세요 (그때까지 자동으로 누르지 않음)"
                            + (f" (열린 주소: {url[:80]})" if url else ""))
        return 1
    if before == "loginfail":
        say("카페24 로그인이 아직 풀려 있습니다 — 손으로 로그인해 주세요")
        return 1
    record("expired", "카페24 관리자 로그인이 풀렸습니다 — 카페24적재.bat 을 눌러 로그인해 주세요"
                      + (f" (열린 주소: {url[:80]})" if url else ""))
    return 1


if __name__ == "__main__":
    raise SystemExit(main())

"""카페24 애널리틱스 UTM 숫자(기여기간 30일) 가져오기.

카페24 API(/sales/orderdetails)는 같은 방문 안에서 산 주문만 광고에 붙인다. 그래서 애널리틱스
화면에서 '기여기간 30일' 로 뽑은 구매건수와 안 맞는다. 30일 숫자는 공개 API 에 없으므로
GFA 처럼 **애널리틱스 화면이 부르는 내부 API 를 로그인된 크롬 안에서 그대로 부른다.**
주소는 cafe24_probe.py 와 화면을 뒤져 알아냈다.

    GET https://ca-internal.cafe24data.com/ca2/adsources/customdetails
        start_date · end_date · format_type=day · conversion_timeframe=30d · limit · offset …
        광고 유입 상세 분석 → 표시 기준 '일 단위'. 엑셀 다운로드와 같은 칸이 온다.

인증은 쿠키가 아니라 Bearer 토큰(caToken)이다. 카페24 관리자 → 애널리틱스 메뉴를 열면
화면 안의 ca-web 이 토큰을 받아 localStorage 에 둔다(2시간짜리). 그래서 매번 관리자 메뉴를
한 번 열어 새 토큰을 받는다. 관리자 로그인이 풀렸으면 창이 로그인 화면에 멈춘다 —
사람이 한 번 로그인하면 이어서 돈다.

    py get_cafe24_utm.py                 최근 30일 (30일 기여라 지난 날짜 숫자도 바뀐다)
                                         시트가 그보다 오래 비어 있으면 빈 날부터 (최대 120일)
    py get_cafe24_utm.py --push          + 시트 '카페24UTM30일' 탭에 적재 (그 날짜는 지우고 새로 쓴다)
    py get_cafe24_utm.py --since 2026-09-01 --until 2026-09-30 --push

크롬은 gfa_login.bat 으로 띄워 둔 것(포트 9222)에 붙는다. GFA 와 같은 프로필이다.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlencode

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(errors="replace", line_buffering=True)

from get_gfa_report import (SHEET_ENDPOINT, attach_driver, day_list, default_profile,
                            launch_driver, note, push_key)

MALL = "minixstore"
ADMIN_PAGE = f"https://{MALL}.cafe24.com/disp/admin/shop1/menu/cafe24analytics?type=channel-analysis-utm"
API = "https://ca-internal.cafe24data.com/ca2/adsources/customdetails"

# 한 번에 받아 올 줄 수. 화면은 20 으로 부르지만 1000 도 받는다. 하루치가 800줄쯤이다.
PAGE_SIZE = 1000
MAX_PAGES = 200

# 한 번에 시트로 보낼 줄 수. 날짜를 통째로 묶어 보낸다(그 날짜들을 지우고 새로 쓰므로).
# 하루치씩 30번 보내면 보낼 때마다 시트 전체(5만 줄)를 다시 훑어 오래 걸렸다 — 대여섯 날씩 묶는다.
PUSH_CHUNK = 5000
PUSH_TRIES = 3

FETCH_SCRIPT = """
const done = arguments[arguments.length - 1];
let token = '';
try { token = JSON.parse(localStorage.getItem('auth')).state.caToken || ''; } catch (e) {}
if (!token) { done({ status: -1, body: 'no token' }); return; }
fetch(arguments[0], { headers: { Authorization: 'Bearer ' + token, accept: 'application/json' } })
  .then(r => r.text().then(t => done({ status: r.status, body: t })))
  .catch(e => done({ status: 0, body: String(e) }));
"""


# 시트에 마지막으로 들어간 날짜를 읽는 주소 (링크 공유된 시트라 열쇠 없이 읽힌다).
SHEET_ID = "1-IrBGbuQmcQ9Za1LCZKfV6XUaGIV5gtut5npHw0Gu_E"
CA_SHEET = "카페24UTM30일"


def last_loaded_day() -> str:
    """'카페24UTM30일' 탭의 가장 늦은 날짜. 못 읽으면 빈 글자."""
    import urllib.request
    from urllib.parse import quote

    url = (f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv"
           f"&sheet={quote(CA_SHEET)}&tq={quote('select max(A)')}")
    try:
        with urllib.request.urlopen(url, timeout=60) as response:
            lines = response.read().decode("utf-8", "replace").strip().splitlines()
        return lines[-1].strip('"')[:10] if len(lines) > 1 else ""
    except Exception:
        return ""


def default_since(today: date) -> str:
    """보통은 최근 30일. PC 가 꺼져 있었거나 로그인이 풀려 그보다 오래 비었으면
    시트의 마지막 날짜 다음 날부터 — 빠진 날이 저절로 메워진다 (최대 120일)."""
    since = today - timedelta(days=30)
    last = last_loaded_day()
    try:
        gap = date.fromisoformat(last) + timedelta(days=1)
    except ValueError:
        return str(since)
    return str(max(min(gap, since), today - timedelta(days=120)))


def parse_args() -> argparse.Namespace:
    today = date.today()
    parser = argparse.ArgumentParser(description="카페24 애널리틱스 UTM(30일 기여) 숫자를 가져옵니다.")
    parser.add_argument("--since", default="", help="시작일 (YYYY-MM-DD). 없으면 최근 30일 · 빈 날이 있으면 그날부터")
    parser.add_argument("--until", default=str(today - timedelta(days=1)), help="종료일 (YYYY-MM-DD, 기본 어제)")
    parser.add_argument("--timeframe", default="30d", choices=("30d", "2h"), help="기여기간 (기본 30d)")
    parser.add_argument("--profile", default=default_profile(), help="로그인이 남아 있는 크롬 프로필")
    parser.add_argument("--out", default="cafe24-utm.json", help="결과 JSON 파일")
    parser.add_argument("--login-wait", type=int, default=180,
                        help="관리자 로그인이 풀렸을 때 사람이 로그인할 때까지 기다리는 시간(초)")
    parser.add_argument("--push", action="store_true", help="구글시트(카페24UTM30일 탭)에 적재한다")
    parser.add_argument("--endpoint", default=SHEET_ENDPOINT, help="Apps Script 웹앱 주소")
    parser.add_argument("--log", default="", help="한 줄 결과를 덧붙일 파일")
    parser.add_argument("--full", action="store_true",
                        help="지난번과 같은 날도 전부 다시 쓴다 (보통은 바뀐 날만)")
    parser.add_argument("--attach", type=int, default=9222,
                        help="띄워 둔 크롬(gfa_login.bat)에 붙을 포트. 0 이면 새로 띄운다")
    args = parser.parse_args()
    if not args.since:
        args.since = default_since(today)
    return args


def close_alert(driver) -> str:
    """관리자 세션이 끊기면 'Session이 종료되었거나…' 알림창이 뜬다. 떠 있으면 닫고 글을 돌려준다.
    알림이 떠 있는 동안은 주소조차 못 읽어 스크립트가 죽으므로, 매번 먼저 치운다."""
    try:
        alert = driver.switch_to.alert
        text = alert.text
        alert.accept()
        return text or "알림"
    except Exception:
        return ""


def current_url(driver) -> str:
    for _ in range(3):
        try:
            return driver.current_url
        except Exception:
            if not close_alert(driver):
                raise
    return driver.current_url


def open_token(driver, login_wait: int):
    """관리자 애널리틱스 메뉴를 새 탭에 열고, 그 안의 ca-web 화면으로 들어가 토큰을 받는다."""
    from selenium.webdriver.common.by import By

    # 붙은 탭이 그새 닫혔으면 새 탭을 못 연다 ('no such window', 12/16) — 살아 있는 탭으로 먼저 옮긴다
    try:
        driver.switch_to.window(driver.window_handles[-1])
    except Exception:
        pass
    driver.switch_to.new_window("tab")
    try:
        driver.get(ADMIN_PAGE)
    except Exception:
        close_alert(driver)
    from cafe24_autologin import is_login_url, login_notice, press_login

    deadline = time.time() + login_wait
    told = False
    clicked = False
    cdp = lambda method, params: driver.execute_cdp_cmd(method, params)
    while time.time() < deadline:
        time.sleep(2)
        if close_alert(driver):
            if not told:
                print("카페24 관리자 세션이 끊겼습니다 — 로그인 화면이 뜨면 로그인 버튼을 눌러 봅니다.")
                told = True
            continue
        url = current_url(driver)
        if "cafe24analytics" not in url:
            if not told:
                print("카페24 관리자 로그인이 필요합니다 — 로그인 화면이 뜨면 로그인 버튼을 눌러 봅니다.")
                told = True
            if "/disp/admin" in url:                     # 로그인 끝나고 대시보드로 갔으면 다시 메뉴로
                driver.get(ADMIN_PAGE)
            elif is_login_url(url) and not clicked:
                # 크롬이 아이디·비밀번호를 채워 두었으니 버튼만 누른다 (12/17). 한 번만 — 틀리면 계정이 잠긴다
                time.sleep(2)
                try:
                    clicked = press_login(cdp) == "clicked"
                except Exception as error:
                    print(f"로그인 버튼을 못 눌렀습니다: {error}")
                    clicked = True
                if clicked:
                    print("로그인 버튼을 눌렀습니다.")
            elif clicked and is_login_url(url):
                notice = login_notice(cdp)
                if notice:
                    print(f"로그인 화면 안내: {notice}")
            continue
        frames = [f for f in driver.find_elements(By.TAG_NAME, "iframe")
                  if "cafe24data" in (f.get_attribute("src") or "")]
        if not frames:
            continue
        driver.switch_to.frame(frames[0])
        for _ in range(15):
            ok = driver.execute_script(
                "try { return !!JSON.parse(localStorage.getItem('auth')).state.caToken } catch (e) { return false }")
            if ok:
                return
            time.sleep(1)
        driver.switch_to.default_content()
    raise RuntimeError("카페24 관리자 로그인이 만료됐습니다 — 적재용 크롬 창에서 카페24 관리자에 로그인해 주세요")


def api(driver, params: dict) -> dict:
    url = API + "?" + urlencode(params)
    for turn in range(3):
        got = driver.execute_async_script(FETCH_SCRIPT, url)
        status = got.get("status")
        if status == 200:
            return json.loads(got.get("body") or "{}")
        if status in (401, -1):
            raise RuntimeError(f"인증 실패 ({status}) — 토큰이 만료됐을 수 있습니다")
        time.sleep(2 * (turn + 1))
    raise RuntimeError(f"애널리틱스 응답 오류 {status}: {str(got.get('body'))[:200]}")


FETCH_MANY_SCRIPT = """
const urls = arguments[0];
const done = arguments[arguments.length - 1];
let token = '';
try { token = JSON.parse(localStorage.getItem('auth')).state.caToken || ''; } catch (e) {}
if (!token) { done(urls.map(() => ({ status: -1, body: 'no token' }))); return; }
Promise.all(urls.map(u => fetch(u, { headers: { Authorization: 'Bearer ' + token, accept: 'application/json' } })
  .then(r => r.text().then(t => ({ status: r.status, body: t })))
  .catch(e => ({ status: 0, body: String(e) }))))
  .then(done);
"""


def api_many(driver, many: list) -> list:
    """여러 쪽을 한꺼번에. 실패한 쪽만 api() 로 하나씩 다시 받는다."""
    urls = [API + "?" + urlencode(one) for one in many]
    got = driver.execute_async_script(FETCH_MANY_SCRIPT, urls)
    out = []
    for one, answer in zip(many, got):
        if answer.get("status") == 200:
            out.append(json.loads(answer.get("body") or "{}"))
        else:
            out.append(api(driver, one))
    return out


FETCH_PAGES_AT_ONCE = 5   # 첫 쪽으로 전체 줄 수를 안 뒤, 나머지 쪽은 이만큼씩 한꺼번에 받는다 (12/16)


def to_row(one: dict) -> dict:
    return {
        "date": str(one.get("date") or "")[:10],
        "channel": one.get("channel") or "",
        "channelName": one.get("channel_name") or "",
        "medium": one.get("medium") or "",
        "campaign": one.get("campaign") or "",
        "content": one.get("content") or "",
        "term": one.get("term") or "",
        "amount": float(one.get("order_amount") or 0),
        "deliveryFee": float(one.get("order_delivery_fee") or 0),
        "orders": int(one.get("order_count") or 0),
        "inflow": int(one.get("inflow_count") or 0),
        "purchaseRate": float(one.get("purchase_rate") or 0),
    }


def fetch_rows(driver, since: str, until: str, timeframe: str) -> list:
    """쪽마다 차례로 물으면 40쪽 넘게 줄을 서서 오래 걸렸다. 첫 쪽만 먼저 받아 전체 줄 수를 알고,
    나머지 쪽은 브라우저 안에서 FETCH_PAGES_AT_ONCE 개씩 동시에 받는다. 받은 줄 수가 전체와
    안 맞으면 예전처럼 한 쪽씩 다시 받는다."""
    started = time.time()

    def params(page: int) -> dict:
        return {
            "start_date": since, "end_date": until, "limit": PAGE_SIZE, "offset": page * PAGE_SIZE,
            "device_type": "total", "sort": "order_amount", "order": "desc",
            "conversion_timeframe": timeframe, "format_type": "day", "include_referer": "F",
            "tier": "premium", "is_internal": "true",
        }

    first = api(driver, params(0))
    rows = [to_row(one) for one in (first.get("customdetails") or [])]
    total = first.get("total")
    if isinstance(total, int) and len(rows) >= PAGE_SIZE and total > len(rows):
        pages = list(range(1, min(-(-total // PAGE_SIZE), MAX_PAGES)))
        for at in range(0, len(pages), FETCH_PAGES_AT_ONCE):
            group = pages[at:at + FETCH_PAGES_AT_ONCE]
            for body in api_many(driver, [params(page) for page in group]):
                rows.extend(to_row(one) for one in (body.get("customdetails") or []))
            print(f"  {since} ~ {until} · {len(rows)}/{total} 줄 · {time.time() - started:.0f}초")
        if len(rows) != total:
            print(f"  {since} ~ {until} · 한꺼번에 받은 줄 수가 안 맞아 ({len(rows)}/{total}) 한 쪽씩 다시 받습니다")
            rows = []
            for page in range(MAX_PAGES):
                chunk = api(driver, params(page)).get("customdetails") or []
                rows.extend(to_row(one) for one in chunk)
                if len(chunk) < PAGE_SIZE:
                    break
    print(f"  {since} ~ {until} · 받음 {len(rows)}/{total} 줄 · {time.time() - started:.0f}초")
    return rows


def push_once(endpoint: str, chunk: list, clear: list) -> dict:
    import urllib.request

    body = json.dumps({"action": "cafe24CaAppend", "rows": chunk, "clear": clear, "key": push_key()},
                      ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(endpoint, data=body,
                                     headers={"Content-Type": "text/plain;charset=utf-8"})
    with urllib.request.urlopen(request, timeout=300) as response:
        text = response.read().decode("utf-8", "replace")
    try:
        answer = json.loads(text or "{}")
    except ValueError:
        raise RuntimeError("구글이 응답을 흘렸습니다 (JSON 이 아닌 답)")
    if answer.get("message") == "minix filename endpoint":
        raise RuntimeError("구글이 응답을 흘렸습니다 (doGet 이 답했습니다)")
    return answer


def push_rows(endpoint: str, rows: list, days: list) -> None:
    """날짜 여럿을 PUSH_CHUNK 줄 안쪽으로 묶어, 그 날짜들의 옛 줄을 지우고 새로 쓴다.
    하루치가 PUSH_CHUNK 를 넘으면 그날만 따로 여러 조각으로 (첫 조각에만 clear).
    중간에 끊겨도 다시 돌리면 같은 날짜를 또 지우고 쓰므로 겹치지 않는다."""
    if not push_key():
        print("  적재 열쇠가 없습니다 — 환경변수 MINIX_PUSH_KEY 나 minix_push_key.txt 를 두세요")
    by_day: dict = {day: [] for day in days}
    for row in rows:
        by_day.setdefault(row["date"], []).append(row)

    batches: list = []                          # (지울 날짜들, 보낼 줄, 보여 줄 이름)
    group_days: list = []
    group_rows: list = []

    def close_group():
        nonlocal group_days, group_rows
        if group_days:
            batches.append((group_days, group_rows, f"{group_days[0]}~{group_days[-1]}"))
        group_days, group_rows = [], []

    for day in sorted(by_day):
        lines = by_day[day]
        if len(lines) > PUSH_CHUNK:             # 하루치가 너무 크면 그날만 따로
            close_group()
            for at in range(0, len(lines), PUSH_CHUNK):
                batches.append(([day] if at == 0 else [], lines[at:at + PUSH_CHUNK], day))
            continue
        if group_days and len(group_rows) + len(lines) > PUSH_CHUNK:
            close_group()
        group_days.append(day)
        group_rows.extend(lines)
    close_group()

    sent = 0
    for clear, chunk, name in batches:
        started = time.time()
        trouble = None
        answer = None
        for turn in range(PUSH_TRIES):
            try:
                answer = push_once(endpoint, chunk, clear)
                if answer.get("ok"):
                    break
                raise RuntimeError(f"적재 실패: {answer}")
            except RuntimeError as error:
                if "적재 실패" in str(error):
                    raise
                trouble = error
            except Exception as error:
                trouble = error
            answer = None
            if turn + 1 < PUSH_TRIES:
                print(f"    다시 보냅니다 ({turn + 2}/{PUSH_TRIES}) · {trouble}")
                time.sleep(3 * (turn + 1))
        if not answer or not answer.get("ok"):
            raise RuntimeError(f"적재 실패: {trouble}")
        sent += len(chunk)
        print(f"  적재 {name} · {len(chunk)}줄 · {time.time() - started:.0f}초 (누적 {sent}/{len(rows)})")


# 지난번에 시트로 **다 보낸** 날짜별 지문. 바뀐 날만 다시 보낸다 (12/16 — 4만 줄을 매번 통째로
# 쓰느라 시트 쪽이 3분 반 걸렸다). 적재가 끝까지 성공했을 때만 새로 적으므로, 중간에 끊기면
# 다음 회차가 바뀐 날을 다시 보낸다.
SENT_FILE = "cafe24-utm-sent.json"


def day_prints(rows: list, days: list) -> dict:
    import hashlib

    by_day: dict = {day: [] for day in days}
    for row in rows:
        by_day.setdefault(row["date"], []).append(json.dumps(row, sort_keys=True, ensure_ascii=False))
    return {day: hashlib.sha1("\n".join(sorted(lines)).encode("utf-8")).hexdigest()
            for day, lines in by_day.items()}


def read_sent(path: Path) -> dict:
    try:
        sent = json.loads(path.read_text(encoding="utf-8"))
        return sent if isinstance(sent, dict) else {}
    except Exception:
        return {}


def release_attached(driver, port: int) -> None:
    """붙은 크롬을 닫지 않고 chromedriver 만 끊은 뒤, 크롬이 살아 있는지 로그에 남긴다."""
    import urllib.request

    service = getattr(driver, "service", None)
    try:
        if service and service.process:
            service.process.kill()
            service.process.wait(timeout=5)
    except Exception:
        pass
    try:
        service.stop = lambda: None               # 끝날 때 다시 '끝내라' 를 보내지 않게
    except Exception:
        pass
    time.sleep(2)
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=5) as response:
            pages = [t for t in json.loads(response.read() or b"[]") if t.get("type") == "page"]
        cafe = sum("cafe24" in (t.get("url") or "") for t in pages)
        print(f"크롬 그대로 둠 · 탭 {len(pages)}개 (카페24 {cafe}개)")
    except Exception:
        print("크롬이 꺼져 있습니다 — 적재가 끝난 뒤 꺼졌습니다 (이 줄이 보이면 알려 주세요)")
        return
    watch_chrome(port)


# 적재가 끝난 뒤 크롬이 **언제** 꺼지는지 남기는 감시 (12/16). 이 PC 에서는 적재 뒤에도 크롬이
# 살아 있었는데 적재 노트북에서는 꺼진다 — 파이썬이 끝난 뒤 · 검은 창이 닫힐 때 · 다른 무엇.
# 적재와 따로 떨어진 프로세스가 3분 동안 1초마다 9222 를 묻고, 꺼지면 그 시각을 로그에 적는다.
WATCH_SCRIPT = r"""
import sys, time, urllib.request, datetime
port, log = sys.argv[1], sys.argv[2]
def stamp(): return datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
end = time.time() + 180
while time.time() < end:
    try:
        urllib.request.urlopen(f'http://127.0.0.1:{port}/json/version', timeout=3).read()
    except Exception:
        open(log, 'a', encoding='utf-8').write(f'[{stamp()}] 감시: 크롬(9222)이 꺼졌습니다 (적재가 끝난 뒤)\n')
        sys.exit()
    time.sleep(1)
open(log, 'a', encoding='utf-8').write(f'[{stamp()}] 감시: 적재 뒤 3분 동안 크롬(9222) 살아 있음\n')
"""


def watch_chrome(port: int) -> None:
    import subprocess

    log = str(Path("cafe24-utm-load-detail.log").resolve())
    exe = Path(sys.executable)
    quiet = exe.with_name("pythonw.exe")
    flags = 0x00000008 | 0x00000200                # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    for extra in (0x01000000, 0):                  # CREATE_BREAKAWAY_FROM_JOB — 창이 닫혀도 같이 안 죽게
        try:
            subprocess.Popen([str(quiet if quiet.exists() else exe), "-c", WATCH_SCRIPT, str(port), log],
                             creationflags=flags | extra, close_fds=True)
            print("크롬 감시 시작 (3분)")
            return
        except Exception:
            continue


def ensure_tab(port: int) -> None:
    """셀레니움이 띄워 둔 크롬에 붙다가 끝없이 멈추는 두 경우를 미리 치운다.
      · 카페24 관리자 탭에 'Session이 종료되었거나…' 알림이 떠 있을 때 — 알림이 탭을 붙잡아
        붙기 자체가 안 끝난다. 그래서 붙기 전에 카페24 탭은 닫는다 (로그인 쿠키는 남는다).
      · 열린 탭이 하나도 없을 때 — 빈 탭을 하나 연다."""
    import urllib.request

    base = f"http://127.0.0.1:{port}/json"
    try:
        with urllib.request.urlopen(base + "/list", timeout=5) as response:
            tabs = json.loads(response.read() or b"[]")
        pages = [tab for tab in tabs if tab.get("type") == "page"]
        # 빈 탭을 **먼저** 연다 (12/15). 예전에는 카페24 탭을 먼저 닫았는데, 그게 하나뿐인 탭이면
        # 크롬이 통째로 꺼지고 로그인(세션 쿠키)까지 사라졌다 — 로그인하자마자 창이 다 사라지던 까닭.
        if all("cafe24" in (tab.get("url") or "") for tab in pages):
            urllib.request.urlopen(urllib.request.Request(base + "/new?about:blank", method="PUT"), timeout=5)
            time.sleep(1)
        for tab in pages:
            if "cafe24" in (tab.get("url") or ""):
                urllib.request.urlopen(f"{base}/close/{tab.get('id')}", timeout=5)
    except Exception:
        pass                                         # 크롬이 없으면 attach_driver 가 알아서 새로 띄운다


def main() -> int:
    args = parse_args()
    days = day_list(args.since, args.until)

    if args.attach:
        ensure_tab(args.attach)
    driver = attach_driver(args.attach) if args.attach else None
    attached = driver is not None
    if not driver:
        print("띄워 둔 크롬이 없어 새로 띄웁니다 (로그인이 필요할 수 있습니다).")
        driver = launch_driver(Path(args.profile))

    tab = None
    try:
        open_token(driver, args.login_wait)
        tab = driver.current_window_handle
        print(f"애널리틱스 토큰 받음 · {args.since} ~ {args.until} · 기여기간 {args.timeframe}")

        # 7일씩 끊어 받는다 (한 번에 30일을 물으면 응답이 느리다)
        rows: list = []
        for at in range(0, len(days), 7):
            part = days[at:at + 7]
            rows.extend(fetch_rows(driver, part[0], part[-1], args.timeframe))

        Path(args.out).write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
        orders = sum(row["orders"] for row in rows)
        print(f"받음 {len(rows)}줄 · 구매건수 합 {orders} → {args.out}")

        if args.push:
            sent_path = Path(args.out).with_name(SENT_FILE)
            prints = day_prints(rows, days)
            before = {} if args.full else read_sent(sent_path)
            changed = [day for day in days if before.get(day) != prints[day]]
            print(f"바뀐 날 {len(changed)}/{len(days)}일 — 그 날만 다시 씀"
                  + (" (--full: 전부)" if args.full else ""))
            if changed:
                keep = set(changed)
                push_rows(args.endpoint, [row for row in rows if row["date"] in keep], changed)
            before.update(prints)
            cutoff = str(date.today() - timedelta(days=130))
            sent_path.write_text(json.dumps({d: h for d, h in before.items() if d >= cutoff}, indent=0),
                                 encoding="utf-8")
            print("시트 적재 끝")
        note(args.log, f"카페24 UTM 30일 {args.since}~{args.until} · {len(rows)}줄 · 구매 {orders}"
                       + (" · 적재" if args.push else ""))
        return 0
    except Exception as error:
        print(f"실패: {error}")
        note(args.log, f"카페24 UTM 30일 실패 · {error}")
        return 1
    finally:
        try:
            # 붙은 크롬이면 연 카페24 탭을 **닫지 않고** 남긴다 (12/16 "적재는 됐는데 카페24 창 꺼짐").
            # 닫으면 사람 눈엔 창이 꺼진 것으로 보이고, 그게 마지막 탭이면 크롬이 통째로 꺼진다.
            # 다음 회차 시작 때 ensure_tab 이 카페24 탭을 정리하므로 쌓이지 않는다.
            if tab and attached:
                driver.switch_to.default_content()
            if attached:
                # 붙은 크롬은 손대지 않고 놓는다 (12/16 "적재 마치면 크롬이 같이 꺼짐").
                # 파이썬이 끝날 때 셀레니움이 chromedriver 에 '끝내라' 를 보내는데, 그게 붙은 크롬까지
                # 닫는 경우를 막으려고 chromedriver 를 그냥 끊는다 (크롬과는 별개 프로세스).
                release_attached(driver, args.attach)
            if not attached:
                driver.quit()
        except Exception:
            pass


if __name__ == "__main__":
    raise SystemExit(main())

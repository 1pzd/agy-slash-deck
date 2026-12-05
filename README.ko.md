<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="880" />

# SlashDeck (`agy-slash-deck`)

**Google Antigravity용 원클릭 테두리 단축 버튼 & 5개국어 슬래시 명령어 팔레트**

<p>
  <a href="https://github.com/1pzd/agy-slash-deck/stargazers"><img src="https://img.shields.io/github/stars/1pzd/agy-slash-deck?style=flat-square&color=d97757" alt="GitHub Stars" /></a>
  <a href="https://github.com/1pzd/agy-slash-deck/releases"><img src="https://img.shields.io/github/v/release/1pzd/agy-slash-deck?style=flat-square&color=3b82f6" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-2f855a?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-18181b?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/i18n-5%20Languages-d97757?style=flat-square" alt="5 Languages" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-18181b?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <b>한국어</b>
</p>

</div>

---

## 주요 기능

- **테두리 버튼 + `Alt + /` 단축키**: `자동` / `상단바` / `오른쪽 끝` 도킹 모드를 지원하며 호스트 라이트·다크 테마 및 `Claude Studio` 팔레트에 자동 적응합니다.
- **실시간 전체 명령어 스캔**: 기본 내장 명령어, 내장 스킬, 설치된 플러그인 스킬, 워크스페이스 `.agents/`, `agy` CLI 명령어를 한곳에 모아줍니다.
- **5개국어 실시간 전환**: `한국어`, `English`, `简体中文`, `繁體中文`, `日本語` 지원.
- **즐겨찾기 & 최근 기록**: `★` 버튼으로 자주 쓰는 명령어를 상단에 고정하고 `PLUGIN_DATA/prefs.json`에 안전하게 저장합니다.
- **원클릭 입력 / 바로 실행**: Lexical 입력창에 `/command`를 입력해 기본 슬래시 칩을 자동 선택하거나 즉시 전송합니다.
- **외부 의존성 없음**: 순수 Node.js ESM(`>= 20`) 및 내장 RFC6455 WebSocket으로 동작하며 호스트 설치 파일을 수정하지 않습니다.

## 빠른 설치

### 방법 1: Antigravity 채팅으로 바로 설치

> **이 Antigravity 플러그인을 설치해 주세요: `https://github.com/1pzd/agy-slash-deck`**

### 방법 2: 원라인 터미널 설치

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.ps1 | iex
```

### 방법 3: Release ZIP 패키지 다운로드

[**GitHub Releases**](https://github.com/1pzd/agy-slash-deck/releases/latest)에서 **`agy-slash-deck-plugin.zip`**을 내려받아 `~/.gemini/config/plugins/agy-slash-deck/` 경로에 압축 해제한 뒤 **Customizations → Plugins**에서 활성화하세요.

## 단축키

| 단축키 | 동작 |
| :--- | :--- |
| `Alt + /` | SlashDeck 오버레이 열기 / 닫기 |
| `↑` / `↓` | 검색된 명령어 위/아래 이동 |
| `Enter` | 선택한 명령어 입력 또는 즉시 실행 |
| `Esc` | 오버레이 닫기 |

## 라이선스

[Apache-2.0](LICENSE) 라이선스로 배포됩니다.

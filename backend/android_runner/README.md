# 실제 Android 클로킹 검사 실행기

## 범위와 현재 상태

이 기능은 서버 측 전용 에뮬레이터 1개를 사용한다. 이용자의 휴대전화는 검사 장치가 아니다.
이용자용 `app/`은 클로킹 검사 등록·상태 조회·요약 결과 표시를 수행하고, 실제 방문은 이 전용 실행기가 담당한다.
검증 인터페이스는 HTTP API다. 별도 `cloakingProbe/`는 검사 환경 B를 위한 최소 Android 앱이다.

현재 저장소에는 전용 AVD 실행기, Android Celery 워커, Probe 앱, 통제 fixture와 재현 테스트가 포함된다.
각 팀원은 아래 절차로 자신의 전용 AVD에서 preflight와 통합 테스트를 수행해야 하며, 로컬 실측 결과는 GitHub에
커밋하지 않는다. 단위 테스트나 APK 빌드만으로 실제 Android 전체 경로가 검증됐다고 해석하지 않는다.
`isolation.verified`는 항상 `false`이며 이 구현은 운영 격리 인증을 제공하지 않는다.

## 구성과 통신 경계

```text
API 호출자 → Flask :5000 → Redis/Celery android 큐
                             ↓ worker-android (Python, concurrency=1)
                         인증된 고정 관리 HTTP(S) API
                             ↓ Android runner (Node.js)
                         serial별 잠금 + 방문별 child process
                             ↓ 로컬 ADB :5037
                         전용 Android 에뮬레이터 1개
                         A Chrome / B Probe WebView / C Chrome+bot UA
                             ↓ 작은 JSON + 인증된 PNG 증거 조회
                         Python Pillow/ImageHash → Redis 메타데이터
API 호출자 ← GET /api/scan/<scan_id>
```

| 위치 | 역할 |
| --- | --- |
| `backend/server/app.py` | 기존 URL 형식·공인 주소 검사, X-API-Key 인증, 비동기 등록/조회 재사용 |
| `backend/common/celery_app.py` | `android.*` 전용 큐 라우팅, 기존 browser/sandbox 유지 |
| `backend/worker_android/` | 실행기 클라이언트, 결과 검증, 이미지 해시, 반복 비교 |
| `backend/android_runner/src/` | 인증 HTTP 서버, 작업 기록, 장치 잠금/복구, 실제 Android 수집 |
| `backend/android_runner/test/` | 장치 없는 Node 테스트와 별도 실제 Android API 통합 스크립트 |
| `cloakingProbe/` | 실제 Android WebView를 가진 별도 debug 앱 |
| `backend/tests/test_cloaking.py`, `test_android_worker.py` | 비교·API·이미지·워커 회귀 테스트 |

HTTP 작업 등록/조회 방식을 선택한 이유는 기존 Python/Celery를 유지하면서 ADB와 Android API를 Docker 밖
전용 실행기에 한정하기 위해서다. Python에 ADB 명령이나 Playwright 원격 임의 실행 권한을 노출하지 않는다.
실행기 주소는 운영자가 고정한 `ANDROID_RUNNER_URL`이고 사용자 URL로 구성하지 않는다.
관리 통신은 페이지 접속 정책과 별개다. 관리 URL을 `common/netguard.py`의 허용 목록에 넣지 않는다.

실행기 API는 32자 이상의 별도 Bearer 토큰, UUID 검사, 정확히 `scan_id`/`url` 두 필드만 허용하는 등록,
본문 4 KiB·헤더 8 KiB·결과 1 MiB·PNG 2 MiB 상한을 사용한다. HTTP 리다이렉트를 따라 관리 토큰을 전달하지 않는다.
사용자는 패키지, ADB 주소, serial, 셸 명령, 앱 실행 인수, 파일 경로를 지정할 수 없다.
Node는 저장소의 자동화 코드만 실행한다. 사이트의 JS를 내려받아 `eval`, `vm`, `require`, Node subprocess로 실행하지 않는다.
사이트 JS는 Android Chrome/WebView 렌더러 안에서 실행된다.

## 기존 프로젝트와 충돌 및 해결

| 현재 구조 및 파일 | 충돌하거나 부족한 부분 | 해결 | 기존 기능 영향 |
| --- | --- | --- | --- |
| Python Playwright 1.48, `worker_browser/` | Android 조작은 Node Android API가 필요 | Node 1.65.0 실행기 + 작은 Python Android 워커 추가 | 기존 의존성·수집기 유지 |
| `docker-compose.yml` public/internal | 호스트 에뮬레이터에 Docker 차단이 전파되지 않음 | 별도 관리 연결, 개발 fixture 제한, 운영 외부 egress 필수 | sandbox internal 유지 |
| `common/netguard.py` | 관리 주소는 사설망일 수 있지만 사이트는 금지해야 함 | 고정 관리 주소와 사이트 검증 분리 | 사이트 SSRF 정책 완화 없음 |
| browser concurrency=2 | 에뮬레이터 하나를 공유하면 순서 혼합 | android 큐 concurrency=1 + 실행기 serial별 독점 잠금 | 기존 browser 큐 처리량 유지 |
| deep soft/hard 150/180초, 큐 만료 30초 | 초기화와 6회 방문에는 부족 | Android 전용 예산·큐 만료·보관값 사용 | 기존 값 그대로 유지 |
| Android `BackendApi.kt` | 1차 HTTP 읽기 120초, 추가 모델 조회는 실제로 45초 | 이번 작업에서 수정/연결하지 않음. 별도 후속 작업 때 Android 검사 예산을 고려해야 함 | 이용자 앱 동작 유지 |
| `collect.py` / `deep_scan` | 기존 수집과 6회 검사의 중복 위험 | 새 독립 endpoint, deep의 `cloaking=None` 유지 | deep에서 새 검사를 호출하지 않음 |
| JS 정적 분석·sandbox | Node에서 수집 JS 실행 금지 | Node는 신뢰한 자동화만 실행 | 기존 JS 수집·정적 분석·sandbox 그대로 |
| 루트 Gradle·`app/` | 별도 WebView 검사 앱이 없음 | `cloakingProbe` Java Android 모듈 추가 | 기존 사용자 앱 의존성·manifest 유지 |
| persistent Android Chrome | `new_context()` 격리를 가정할 수 없음 | 방문마다 고정 패키지 force-stop + pm clear | 전용 AVD에서만 초기화 |
| Chrome 비루팅 명령줄 허용 설정 | pm clear가 설정도 지울 수 있음 | A/C는 root adbd의 폐기 가능한 AVD를 요구, 아니면 unavailable | 비루팅 우회나 데스크톱 대체 없음 |
| Android 실험 API | viewport·CDP·캡처·UA 지원을 가정할 수 없음 | 실제 헤더 검증, 기능 실패 명시, 지원 기기에서 통합 테스트 필수 | 실패를 성공이나 무차이로 취급하지 않음 |

추후 deep과 통합한다면 상위 orchestration에서 Android 작업 ID를 별도로 등록하고 결과를 합쳐야 한다.
`deep_scan` 내부에서 동기 대기하거나 기존 collect 방문마다 A/B/C를 다시 실행하지 않는다.

## A/B/C와 수집 조건

방문 순서는 고정된 교차 순서 `A1 → B1 → C1 → B2 → C2 → A2`다. 각 방문은 별도 수집기 프로세스이며
앞 방문의 페이지·앱 프로세스를 종료하고 해당 패키지 데이터를 지운 다음 실행한다.

| 환경 | 실제 실행 대상 | UA |
| --- | --- | --- |
| A | 지정된 에뮬레이터의 `com.android.chrome` | Chrome 기본 UA; override 없음 |
| B | `com.nemonemo.cloakingprobe`의 실제 Android WebView | WebView 제공자의 기본 UA; override 없음 |
| C | A와 같은 에뮬레이터·Chrome 패키지 | `config.mjs`의 고정 Googlebot Smartphone 형태 UA |

C는 Googlebot IP, 소유권 검증, 인증, 실제 크롤링 인프라를 재현하지 않는다. UA의 Chrome 버전은 고정된
테스트 문자열이며 실제 Googlebot의 현재 버전이라는 보장이 없다. `navigator.userAgentData` 및
`sec-ch-ua*` 헤더는 별도로 기록한다. UA와 다른 Client Hints를 Googlebot처럼 위조하지 않는다.
매 방문 통제된 `/__probe?nonce=...`의 서버가 돌려준 요청 User-Agent와 페이지의 `navigator.userAgent`를
대조한다. C는 지정 문자열과도 일치해야 한다. nonce나 UA 검증 실패는 unavailable이다.
검증용 페이지는 상태를 쓰지 않으며, 검증 뒤 about:blank 이동·쿠키/캐시 제거 후 대상 탐색 추적을 시작한다.

B는 JavaScript·DOM storage·first-party cookies를 사용한다. third-party cookies, 파일/콘텐츠 접근,
파일 선택, 다운로드, 지리정보·미디어 권한, native JS bridge, 외부 앱 실행, 팝업을 차단한다.
HTTP(S) 이외 top-level 이동은 거부한다. SSL·HTTP 인증·클라이언트 인증서 요청을 임의 승인하지 않는다.
mixed content는 금지하고 Safe Browsing을 켠다. 서비스 워커의 네트워크도 금지한다.
각 설정은 결과의 `configuration.webview`에 기록한다. 이 설정은 모든 서비스 앱의 WebView를 대표하지 않는다.
release 앱은 디버깅을 끄고 Activity를 종료한다. 개인 계정은 사용하지 않는다.

## 설치 버전과 전용 에뮬레이터 준비

| 도구 | 기준/확인 내용 |
| --- | --- |
| Node.js | 22 이상; 개발 PC에서 24.19.0 확인 |
| Playwright | `package-lock.json`에 1.65.0 고정, 설치 확인 |
| Android Chrome | 공식 API 요구 최소 105; 실제 배포 버전을 방문 결과에 기록하고 통합 테스트 필요 |
| WebView | Android 설정에서 활성 제공자를 확인; 실제 버전을 방문 결과에 기록 |
| Android | 앱 minSdk 28, targetSdk 35, compileSdk 37; 전용 root 가능 Google APIs AVD 권장 |
| Gradle/AGP | 프로젝트 기존 Gradle 9.6.0 / AGP 9.4.1 그대로 사용; debug APK 빌드 확인 |
| Python | 컨테이너 3.11; 로컬 검증 3.13.7. Pillow 11.3.0 / ImageHash 4.3.2 |
| Redis/Celery | 기존 Redis 7 / Celery 5.4.0 재사용 |

공식 자료: [Android API](https://playwright.dev/docs/api/class-android),
[AndroidDevice](https://playwright.dev/docs/api/class-androiddevice),
[AndroidWebView](https://playwright.dev/docs/api/class-androidwebview),
[Playwright 1.65.0](https://github.com/microsoft/playwright/releases/tag/v1.65.0),
[Android WebSettings](https://developer.android.com/reference/android/webkit/WebSettings).
Android 지원은 실험적이다. ADB 인증·깨어 있는 장치가 필요하고 모든 API가 장치에서 검증된 것은 아니다.

### 준비 완료 기준

AVD 생성은 단순히 에뮬레이터가 부팅되는 것으로 끝나지 않는다. 담당자는 다음 조건을 모두 확인한 뒤에만
`runner.env`의 `ANDROID_RESET_ACK`를 설정한다.

- 검사 전용으로 새로 만든 폐기 가능한 AVD이며 개인 Google 계정, PIN, 인증서, 개인 파일, 개발용 앱이 없다.
- 설정한 serial로 조회한 AVD 이름이 정확히 일치하고 `ro.kernel.qemu=1`, `sys.boot_completed=1`이다.
- `adb root` 후 `id -u`가 `0`이다. A/C 방문은 매번 Chrome 데이터를 지우므로 root 없는 이미지를 지원하지 않는다.
- `com.android.chrome`, 활성 WebView 제공자, debug `com.nemonemo.cloakingprobe`가 모두 존재한다.
- `npm.cmd run preflight` 결과의 `rooted_adbd`, `chrome_present`, `webview_present`, `probe_present`가 모두 `true`다.
- 개발 fixture를 이용한 `npm.cmd run integration -- --smoke`가 A/B/C 각 2회, 총 6회 방문을 통과한다.

`preflight`는 패키지 존재와 장치 신원만 확인한다. 실제 Chrome/WebView 연결, UA, 요청 차단, 캡처와 방문별
초기화는 smoke 통합 테스트까지 통과해야 확인된 것이다.

### 1. 전용 장치 원칙과 식별값 결정

실기기, 개인 AVD, 다른 프로젝트의 AVD를 재사용하지 않는다. 실행기는 방문마다 `com.android.chrome` 또는
`com.nemonemo.cloakingprobe`에 `pm clear`를 실행한다. AVD에 계정이나 업무 데이터를 넣지 않으며, 검사 중인
AVD를 Android Studio의 수동 테스트 장치로 함께 사용하지 않는다.

아래 값은 팀의 기본 예시다. 각자 다른 PC에서는 같은 값을 사용해도 되지만, 같은 PC에서 이미 사용 중인
AVD 이름이나 포트와 겹치면 **AVD 이름과 사용하지 않는 짝수 포트를 함께 변경**한다. 포트가 `5580`이면
ADB serial은 `emulator-5580`이다. 같은 PC에서 여러 Runner를 병렬 운영하려면 AVD 이름·emulator port뿐 아니라
`RUNNER_PORT`와 `RUNNER_STATE_DIR`도 분리해야 하므로, 별도 검토 없이 병렬 운영하지 않는다.

```powershell
# 저장소 루트에서 실행한다.
$repoRoot = (Resolve-Path '.').Path
$avdName = 'nemonemo_cloaking_test'
$emulatorPort = 5580
$serial = "emulator-$emulatorPort"
$systemImage = 'system-images;android-35;google_apis;x86_64'

# SDK가 다른 위치라면 이 값을 그 절대 경로로 바꾼다(예: D:\Android\Sdk).
$sdkRoot = $env:ANDROID_SDK_ROOT
if (-not $sdkRoot) { $sdkRoot = $env:ANDROID_HOME }
if (-not $sdkRoot) { $sdkRoot = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }

$adb = Join-Path $sdkRoot 'platform-tools\adb.exe'
$emulator = Join-Path $sdkRoot 'emulator\emulator.exe'
$sdkManager = Join-Path $sdkRoot 'cmdline-tools\latest\bin\sdkmanager.bat'
$avdManager = Join-Path $sdkRoot 'cmdline-tools\latest\bin\avdmanager.bat'

foreach ($tool in @($adb, $emulator, $sdkManager, $avdManager)) {
    if (-not (Test-Path -LiteralPath $tool)) {
        throw "Android SDK 도구를 찾을 수 없습니다: $tool"
    }
}

# 기존 장치와 이름/포트가 겹치지 않는지 먼저 사람이 확인한다.
& $emulator -list-avds
& $adb devices -l
$occupiedPorts = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in @($emulatorPort, $emulatorPort + 1) }
if ($occupiedPorts) {
    throw "선택한 emulator port 쌍이 이미 사용 중입니다: $emulatorPort/$($emulatorPort + 1)"
}
```

`--force`로 같은 이름을 덮어쓰거나, 대상 확인 없이 `-wipe-data`를 실행하거나, 다른 serial을 대신 선택하지 않는다.
이름이 이미 있으면 그 AVD가 전용 장치인지 먼저 확인하고, 불확실하면 새로운 이름을 정한다.

### 2. SDK 패키지 설치

Android Studio의 **Tools → SDK Manager**에서 다음 항목을 설치하는 방법을 권장한다.

- SDK Platforms: Android 15 / API 35의 **Google APIs x86_64 System Image**
- SDK Platforms: Android API 37 플랫폼(`cloakingProbe`의 compileSdk 빌드용)
- SDK Tools: Android SDK Platform-Tools, Android Emulator, Android SDK Command-line Tools (latest)

시스템 이미지는 `google_apis`를 선택하고 `google_apis_playstore`/Google Play 이미지는 선택하지 않는다.
현재 실제 검증 기준은 Windows x86_64 + API 35다. 다른 API·ABI를 조용히 대체하지 말고 별도 통합 검증 결과를
남긴다. CLI로 설치할 때는 다음과 같다.

```powershell
& $sdkManager --licenses
if ($LASTEXITCODE -ne 0) { throw 'Android SDK 라이선스 확인에 실패했습니다.' }

& $sdkManager `
    'platform-tools' `
    'emulator' `
    'cmdline-tools;latest' `
    'platforms;android-37' `
    $systemImage
if ($LASTEXITCODE -ne 0) { throw 'Android SDK 패키지 설치에 실패했습니다.' }
```

회사 프록시나 SDK 설치 권한 때문에 실패하면 임의 사이트에서 system image/APK를 내려받지 않는다. Android Studio의
공식 SDK Manager 또는 팀이 승인한 내부 미러를 사용한다.

### 3. AVD 생성

#### Android Studio Device Manager 사용

1. **Tools → Device Manager → Add a new device → Create Virtual Device**를 연다.
2. Phone 카테고리에서 **Pixel 5**를 선택한다. 다른 프로필도 가능하지만 현재 검증 기준과 차이가 생기므로 기록한다.
3. 시스템 이미지에서 **Android 15 / API 35 / Google APIs / x86_64**를 선택한다. Play Store 표시가 있는 이미지는 제외한다.
4. AVD 이름을 위에서 정한 `$avdName`과 정확히 같게 입력한다.
5. Advanced Settings에서 아래 권장값을 확인하고 생성한다. 이 값은 parser의 강제 조건은 아니지만 실제 검증 기준이다.

| 항목 | 권장값 | 이유 |
| --- | --- | --- |
| CPU cores | 4 | 6회 Chrome/WebView 방문 시간 안정성 |
| RAM | 2048 MB 이상 | Chrome, WebView, CDP 동시 사용 |
| VM heap | 256 MB | 검증 AVD 기준 |
| Internal storage/data partition | 10 GB | 시스템·Chrome·WebView와 임시 캡처 여유 |
| Graphics | Automatic/호스트에서 안정적인 모드 | 환경별 가속 차이는 smoke로 검증 |
| Device frame/camera | 검사에 필요 없음 | 웹 콘텐츠 clip만 캡처 |
| Boot | 이후 실행 명령에서 snapshot 사용 안 함 | 이전 방문 상태 복원을 피함 |

화면 픽셀 크기는 판정 기준이 아니다. 수집기가 같은 CDP 세션에서 360×480 CSS viewport와 세로 방향을 별도로
설정하고 결과에서 실제 크기를 검증한다.

#### CLI 사용

GUI 대신 CLI를 사용할 때는 기존 이름을 덮어쓰지 않도록 먼저 확인한다.

```powershell
$existingAvds = @(& $emulator -list-avds)
if ($existingAvds -contains $avdName) {
    throw "같은 AVD 이름이 이미 존재합니다. 덮어쓰지 않습니다: $avdName"
}

'no' | & $avdManager create avd `
    --name $avdName `
    --package $systemImage `
    --device 'pixel_5'
if ($LASTEXITCODE -ne 0) { throw 'AVD 생성에 실패했습니다.' }
```

### 4. 최초 부팅과 고정 serial 검증

최초 한 번은 창을 표시해 setup 화면을 확인한다. Google 계정 로그인, 화면 잠금/PIN, 개인 인증서, 공유 폴더를
설정하지 않는다. 안내 화면이 있으면 계정 없이 건너뛴다. 이후 자동 검사에서는 같은 이름과 포트로 headless 실행한다.

```powershell
# 최초 확인용 부팅: -no-window를 사용하지 않는다.
$emulatorProcess = Start-Process -FilePath $emulator -PassThru -ArgumentList @(
    '-avd', $avdName,
    '-port', "$emulatorPort",
    '-no-snapshot',
    '-no-boot-anim'
)

& $adb -s $serial wait-for-device
$bootDeadline = (Get-Date).AddMinutes(5)
do {
    $bootCompleted = (& $adb -s $serial shell getprop sys.boot_completed).Trim()
    if ($bootCompleted -eq '1') { break }
    if ((Get-Date) -ge $bootDeadline) { throw 'AVD 부팅 제한 시간 5분을 초과했습니다.' }
    Start-Sleep -Seconds 2
} while ($true)

# 출력은 첫 유효 줄이 AVD 이름, 마지막 줄이 OK여야 한다.
& $adb -s $serial emu avd name
& $adb -s $serial shell getprop ro.kernel.qemu
& $adb -s $serial shell getprop sys.boot_completed

# A/C 방문은 Chrome 데이터 초기화 뒤 자동화를 다시 허용해야 하므로 root adbd가 필수다.
& $adb -s $serial root
& $adb -s $serial wait-for-device
$uid = (& $adb -s $serial shell id -u).Trim()
if ($uid -ne '0') { throw "root adbd가 아닌 이미지입니다. id -u=$uid" }
```

정상 기대값은 AVD 이름 `$avdName`, `OK`, qemu `1`, boot `1`, uid `0`이다. Google Play/user 이미지가
`adbd cannot run as root in production builds`로 거부하면 이미지를 패치하거나 우회하지 말고, 새 Google APIs
전용 AVD로 다시 만든다. root 성공만으로 자동화 성공이 보장되지는 않으므로 smoke 테스트가 최종 기준이다.

최초 확인이 끝난 뒤에는 다음 명령으로 정확한 전용 AVD만 종료하고, 이후 같은 고정 포트로 headless 실행한다.

```powershell
& $adb -s $serial emu kill

Start-Process -FilePath $emulator -WindowStyle Hidden -ArgumentList @(
    '-avd', $avdName,
    '-port', "$emulatorPort",
    '-no-window',
    '-no-audio',
    '-no-snapshot',
    '-no-boot-anim'
)
& $adb -s $serial wait-for-device
& $adb -s $serial root
& $adb -s $serial wait-for-device
```

에뮬레이터를 재시작할 때마다 이름/qemu/boot/root를 다시 확인한다. `adb kill-server`는 연결된 모든 Android
장치에 영향을 주므로 다른 장치가 있는 개발 PC에서 일반적인 복구 명령으로 사용하지 않는다.

### 5. Chrome, WebView와 Probe 앱 준비

Google APIs 이미지에 시스템 Chrome과 활성 WebView 제공자가 있는지 확인한다. `pm path`가 비어 있거나
`Current WebView package`가 없으면 이 상태에서 Runner를 시작하지 않는다.

```powershell
$chromePath = (& $adb -s $serial shell pm path com.android.chrome).Trim()
if (-not $chromePath.StartsWith('package:')) {
    throw 'com.android.chrome이 없습니다.'
}

& $adb -s $serial shell dumpsys package com.android.chrome |
    Select-String 'versionName='
& $adb -s $serial shell dumpsys webviewupdate |
    Select-String 'Current WebView package|Valid package'
```

Chrome은 Playwright Android API 요구 최소 버전 105 이상이어야 한다. 출처 불명의 APK, 임의 Chromium,
개인 계정으로 로그인한 Play Store를 사용하지 않는다. 이미지에 시스템 Chrome이 없다면 팀이 승인한 공식 서명
배포물과 호환 WebView 제공자를 준비한 뒤 전체 통합 테스트를 다시 수행한다. 특히 `external-test`는 Probe 외
서드파티 패키지가 하나라도 있으면 거부하므로, 사용자 앱으로 설치된 Chrome을 임시 대체품으로 사용할 수 없다.

Probe는 저장소 소스에서 debug APK를 빌드한다. debug 빌드만 WebView 디버깅을 활성화하며 release 빌드는
즉시 Activity를 종료한다.

```powershell
Set-Location $repoRoot
.\gradlew.bat :cloakingProbe:assembleDebug
if ($LASTEXITCODE -ne 0) { throw 'cloakingProbe 빌드에 실패했습니다.' }

$probeApk = Join-Path $repoRoot 'cloakingProbe\build\outputs\apk\debug\cloakingProbe-debug.apk'
& $adb -s $serial install -r $probeApk
if ($LASTEXITCODE -ne 0) { throw 'cloakingProbe 설치에 실패했습니다.' }

$probePath = (& $adb -s $serial shell pm path com.nemonemo.cloakingprobe).Trim()
if (-not $probePath.StartsWith('package:')) {
    throw 'cloakingProbe 패키지를 찾지 못했습니다.'
}
```

### 6. `runner.env`에 장치 신원 고정

다음 **설정과 실행 순서**에서 `runner.env.example`을 복사한 뒤 아래 값을 실제 AVD와 똑같이 기록한다.
환경 파일 안에서는 PowerShell 변수명이 확장되지 않으므로 리터럴 값을 쓴다.

```dotenv
ANDROID_SERIAL=emulator-5580
ANDROID_AVD_NAME=nemonemo_cloaking_test
ANDROID_RESET_ACK=nemonemo_cloaking_test:emulator-5580
ADB_PATH=adb
```

`ADB_PATH=adb`는 Runner 서비스 계정의 PATH가 위에서 검증한 `platform-tools`를 가리킬 때만 사용한다.
그렇지 않으면 해당 PC의 `adb.exe` 절대 경로를 기록한다. `ANDROID_RESET_ACK`는 임의의 비밀값이 아니라
“이 정확한 AVD/serial의 Chrome과 Probe 데이터가 방문마다 삭제되어도 된다”는 운영자 확인이다. 이름이나 포트가
바뀌면 세 값을 모두 수정하고 다시 preflight를 실행한다. Runner는 값이 불일치하면 자동으로 다른 장치를 고르지 않는다.

Node는 고정 로컬 ADB `127.0.0.1:5037`만 사용한다. ADB를 외부 인터페이스나 인터넷에 공개하지 않는다.
`android.devices({omitDriverInstall:true})` 결과에서 정확한 serial만 선택하며 다른 기기를 대체 선택하지 않는다.
이 수집기는 네이티브 UI 드라이버의 tap/fill을 사용하지 않아 다른 기기에 Playwright 드라이버를 자동 설치하지 않는다.

### 7. `external-test`로 사용할 AVD의 추가 위생 조건

로컬 fixture만 사용하는 `development` 준비와 외부 HTTPS origin을 제한적으로 검사하는 `external-test` 준비를
혼동하지 않는다. `external-test`에서는 매 부팅 뒤 root 상태에서 IPv6를 비활성화하고, 계정·서드파티 앱·공유
저장소·호스트 공유 마운트가 없는지 확인한다. 아래 명령에서 IPv6 disable 값은 `1`, IPv6 route 출력은 비어 있어야 한다.

```powershell
& $adb -s $serial root
& $adb -s $serial wait-for-device
& $adb -s $serial shell sysctl -w net.ipv6.conf.all.disable_ipv6=1
& $adb -s $serial shell cat /proc/sys/net/ipv6/conf/all/disable_ipv6
& $adb -s $serial shell ip -6 route show table all

& $adb -s $serial shell dumpsys account
& $adb -s $serial shell pm list packages -3
& $adb -s $serial shell find /sdcard -type f -print -quit
& $adb -s $serial shell cat /proc/mounts
```

서드파티 패키지 목록은 정확히 `package:com.nemonemo.cloakingprobe` 하나여야 한다. 계정 수는 0이고,
`/sdcard` 파일 검색 결과가 없으며, mount 목록에 `9p`나 `virtiofs`가 없어야 한다. 실패한 장치에서 파일·계정·앱을
광범위하게 삭제하는 명령을 실행하지 말고, 정확한 전용 AVD인지 확인한 뒤 깨끗한 이미지로 재생성한다. 자세한 네트워크
정책과 모드 설정은 아래 **내부 프로젝트용 `external-test` 모드**를 따른다.

### 8. AVD 사전 점검과 인수 테스트

다음 **설정과 실행 순서**에 따라 Node 의존성, `runner.env`, 32자 이상 토큰을 준비한 뒤 실행한다.

```powershell
Set-Location (Join-Path $repoRoot 'backend\android_runner')
npm.cmd run preflight
```

정상 예시는 다음 네 값이 모두 `true`다. preflight의 `android_visits_verified: false`는 아직 실제 6회 방문을
실행하지 않았다는 뜻이므로 이 단계에서는 정상이다.

```json
{
  "checks": {
    "rooted_adbd": true,
    "chrome_present": true,
    "webview_present": true,
    "probe_present": true
  },
  "android_visits_verified": false
}
```

이후 fixture와 Runner를 각각 실행한 상태에서 smoke → stability → 전체 통합 테스트 순서로 진행한다.

```powershell
npm.cmd run integration -- --smoke
npm.cmd run integration -- --stability
npm.cmd run integration
```

Chrome, WebView, system image, Emulator, Probe 또는 수집기 코드를 업데이트하면 기존 통과 결과를 재사용하지 않는다.
preflight와 세 통합 테스트를 다시 수행하고 결과의 Android/Chrome/WebView/Playwright 버전을 검증 기록에 남긴다.

### AVD 준비 문제 해결

| 증상/오류 | 확인 및 조치 |
| --- | --- |
| `explicit_emulator_required` | `ANDROID_SERIAL`이 `emulator-<4~5자리>` 형식인지, `ANDROID_AVD_NAME`이 비어 있지 않은지 확인 |
| `dedicated_avd_reset_ack_required` | `ANDROID_RESET_ACK`가 정확히 `<AVD 이름>:<serial>`인지 확인; 임의로 검사 우회 금지 |
| `device_unavailable` / offline | 고정 포트로 해당 AVD가 실행 중인지 `adb devices -l` 확인; 다른 serial로 대체하지 않음 |
| `avd_identity_mismatch` | `adb -s <serial> emu avd name`의 이름과 env가 다름; 대상 AVD/포트를 바로잡음 |
| `physical_device_refused` | 실기기 serial을 지정했음; 새 전용 AVD만 사용 |
| `device_not_booted` | `sys.boot_completed=1`까지 기다린 뒤 재실행; 무한 대기하지 않음 |
| `rooted_adbd=false` / `chrome_reset_requires_rooted_disposable_avd` | Google Play/user 이미지일 가능성; 변조하지 말고 root 가능한 Google APIs 전용 AVD로 재생성 |
| `chrome_present=false` | `com.android.chrome` 시스템 패키지와 승인된 버전을 확인; 임의 Chromium 대체 금지 |
| `webview_present=false` | `dumpsys webviewupdate`에서 활성·유효 제공자를 확인하고 system image를 복구 |
| `probe_present=false` | `:cloakingProbe:assembleDebug` 빌드 후 정확한 serial에 debug APK 재설치 |
| `external_test_ipv6_not_disabled` / `external_test_ipv6_route_present` | 재부팅 후 IPv6 비활성화 명령을 다시 실행하고 모든 테이블의 route가 비었는지 확인 |
| `external_test_device_not_pristine` | 계정, Probe 외 서드파티 앱, `/sdcard` 파일, 9p/virtiofs 공유 여부 확인; 전용 AVD를 깨끗하게 재생성 |

Runner가 작업 중이거나 잠금/quarantine 상태일 때 AVD를 삭제·재생성하지 않는다. 먼저 아래 복구 절차에 따라
작업과 child 종료를 확인한다. 정상 종료는 정확한 serial에 `adb -s <serial> emu kill`을 사용하며, 장치 전체를
초기화하거나 다른 AVD에 영향을 주는 광범위한 명령은 사용하지 않는다.

## 설정과 실행 순서

1. 위 전용 AVD 준비와 Chrome/WebView 제공자 확인을 마친다.
2. Node 의존성과 검사 앱을 설치한다.
3. 실행기·워커 토큰을 동일하게 설정하고 전용 AVD 초기화 허용값을 명시한다.
4. 통제된 fixture → 실행기 → Android API 통합 테스트 순으로 실행한다.
5. 공인 주소의 통제된 fixture를 준비한 뒤 Docker Flask/Celery 경로를 검증한다.

```powershell
Set-Location backend/android_runner
npm.cmd ci --ignore-scripts --no-audit --no-fund
Copy-Item runner.env.example runner.env
Copy-Item ../android-worker.env.example ../android-worker.env
```

`runner.env`에 `ANDROID_SERIAL=emulator-5580`, `ANDROID_AVD_NAME=nemonemo_cloaking_test`,
`ANDROID_RESET_ACK=nemonemo_cloaking_test:emulator-5580`을 명시한다. 이 값은 해당 전용 AVD의 Chrome과
검사 앱 데이터가 매 방문 삭제된다는 운영자 확인이다. 이용자 요청으로 전달받지 않는다.

토큰은 외부 API 키/Redis 비밀번호와 다르게 생성한다. 기존 환경 파일의 비밀값을 복사하지 않는다.
아래는 비밀을 화면에 출력하지 않고 **새 예시 파일을 복사한 직후의 빈 토큰 필드만** 채우는 예다.

```powershell
$randomBytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($randomBytes)
$runnerToken = [Convert]::ToBase64String($randomBytes)
$rng.Dispose()
foreach ($file in @('runner.env', '../android-worker.env')) {
    $content = [System.IO.File]::ReadAllText((Resolve-Path $file))
    $content = $content.Replace('ANDROID_RUNNER_TOKEN=', "ANDROID_RUNNER_TOKEN=$runnerToken")
    [System.IO.File]::WriteAllText((Resolve-Path $file), $content)
}
Remove-Variable runnerToken,randomBytes
```

예시 파일은 비밀값이 비어 있다. 실제 `runner.env`, `android-worker.env`, state, node_modules는 gitignore 대상이며
Docker build context에서도 제외한다. Windows에서는 POSIX 파일 mode만으로 ACL을 제한할 수 없으므로
실행기 계정만 state·환경 파일·잠금 디렉터리를 읽고 쓸 수 있도록 NTFS ACL을 별도로 설정한다.
운영에서는 비밀 관리 시스템과 서비스 계정을 사용한다. 토큰/환경파일/페이지 응답 원문을 로그에 출력하지 않는다.

```powershell
# 터미널 1: 통제된 로컬 페이지 서버 (127.0.0.1:8877)
npm.cmd run fixture
# 터미널 2: 읽기 전용 장치 준비 확인 후 관리 API 실행
npm.cmd run preflight
npm.cmd start
# 터미널 3: 실제 장치 통합 테스트. 성공을 가정하지 않고 각 assert를 검사한다.
npm.cmd run integration -- --smoke  # 먼저 /state 6회: A/B/C 연결·UA·캡처·초기화
npm.cmd run integration -- --stability  # history, 요청 취소, 차단, 검사 취소 후 장치 재사용
npm.cmd run integration
```

개발 모드는 `FIXTURE_ORIGIN` 하나만 허용한다. 기본 `http://10.0.2.2:8877` 예외는 실행기 fixture에만 적용되며
다른 포트·호스트나 Flask의 SSRF 검사를 풀지 않는다. 모든 서브리소스도 이 origin 범위로 제한한다.

Docker Desktop Windows에서 `ANDROID_RUNNER_URL=http://host.docker.internal:8765`로 실행기까지 통신 가능한지
확인한다. 호스트 loopback 연결이 지원되지 않는 구성에서는 관리 전용 어댑터/터널과 방화벽 허용 규칙을 구성한다.
페이지 egress에 호스트 대역 전체를 허용하는 방법으로 해결하지 않는다. 전용 VM 운영에서는 인증된 TLS reverse proxy
또는 사설 관리 터널을 사용하고 `ANDROID_RUNNER_URL=https://...`로 설정한다. 내장 HTTP 서버 자체는 TLS를 종료하지 않는다.

```powershell
Set-Location ..  # backend
# 기존 .env/server.env 준비를 유지한다. Android 워커에는 server.env를 전달하지 않는다.
docker compose --profile android up -d --build
docker compose --profile android ps
```

Flask의 등록 경로는 공인 URL만 허용하므로 로컬 fixture URL의 Flask 등록은 400이 정상이다.
전체 경로를 테스트하려면 이 fixture 서버를 운영자가 소유한 공인 HTTPS origin에 배치하고
`FIXTURE_ORIGIN`을 그 origin으로 변경한다. 로컬 API만을 위해 `netguard`를 우회하지 않는다.
실제 피싱 사이트는 개발 모드 테스트에 사용하지 않는다.

## PowerShell API 예제

이용자 앱을 연결하지 않고 실행한다. API 키는 사용자가 이미 안전하게 설정한 환경변수를 참조한다.

```powershell
$headers = @{}
if ($env:API_KEY) { $headers['X-API-Key'] = $env:API_KEY }
$fixtureUrl = 'https://YOUR-CONTROLLED-FIXTURE/state' # 소유한 공인 fixture 주소로 변경
$job = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:5000/api/scan/cloaking' -Headers $headers -ContentType 'application/json' -Body (@{url=$fixtureUrl} | ConvertTo-Json)
$deadline = (Get-Date).AddSeconds(2760) # 큐 1800 + hard 900 + 여유 60
do {
    Start-Sleep -Seconds 2
    $result = Invoke-RestMethod -Uri "http://127.0.0.1:5000/api/scan/$($job.scan_id)" -Headers $headers -TimeoutSec 15
} while ($result.status -notin @('done','failed') -and (Get-Date) -lt $deadline)
$result | ConvertTo-Json -Depth 30
# HTTP 500은 등록/실행/만료 실패 응답일 수 있으므로 호출 측에서 예외 본문의 status/message도 처리한다.
```

로컬 fixture는 인증된 **실행기 API**로 직접 검증한다. 토큰을 명령행 리터럴로 넣지 않는다.

```powershell
# 이 PowerShell 세션의 ANDROID_RUNNER_TOKEN은 비밀 관리 도구 등으로 미리 설정한다.
$runnerHeaders = @{Authorization="Bearer $env:ANDROID_RUNNER_TOKEN"}
$scanId = [guid]::NewGuid().ToString()
$body = @{scan_id=$scanId;url='http://10.0.2.2:8877/state'} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:8765/v1/jobs' -Headers $runnerHeaders -ContentType 'application/json' -Body $body
# 실행 중에는 lease(기본 30초)보다 자주 GET을 호출한다. integration 스크립트는 1초 간격이다.
Invoke-RestMethod -Uri "http://127.0.0.1:8765/v1/jobs/$scanId" -Headers $runnerHeaders
# 취소도 인증된 관리 API. 상태가 terminal/device_recovered가 될 때까지 새 작업 수락을 기다린다.
Invoke-RestMethod -Method Delete -Uri "http://127.0.0.1:8765/v1/jobs/$scanId" -Headers $runnerHeaders
```

## 시간 예산·큐·보관 설정

| 변수 | 기본값 | 범위/의미 |
| --- | --- | --- |
| `ANDROID_CONNECT_SECONDS` | 5초 | Python→관리 API 연결 |
| `ANDROID_READ_SECONDS` | 10초 | 관리 API 응답 읽기 |
| `ANDROID_PREPARE_MS` | 40,000 | 장치 확인/초기화·Chrome 연결 준비 작업 상한; 실제 초기 실행의 20초 초과를 반영 |
| `ANDROID_NAV_MS` | 20,000 | UA 확인 및 최초 대상 탐색 각각 |
| `ANDROID_OBSERVE_MS` | 5,000 | load 후 지연 JS 관찰; network-idle 무한 대기 없음 |
| `ANDROID_CAPTURE_MS` | 5,000 | 캡처/측정 호출 상한, 탐색 중 캡처는 최대 2회 |
| `ANDROID_VISIT_MS` | 90,000 | 방문 child 전체 hard watchdog |
| `ANDROID_RECOVERY_MS` | 20,000 | force-stop 및 종료 검증 |
| `ANDROID_SCAN_MS` | 700,000 | 실행기 전체 검사; monotonic clock |
| `RUNNER_LEASE_MS` | 30,000 | 워커의 GET/중복 POST 갱신이 끊기면 취소 |
| `ANDROID_WORKER_SECONDS` | 780초 | 실행기 busy 대기·관찰·증거 수신을 포함한 Python 전체 예산 |
| `ANDROID_CELERY_SOFT_SECONDS` / `HARD_SECONDS` | 840 / 900초 | 취소·결과 처리 여유를 둔 전용 task 제한 |
| `ANDROID_QUEUE_EXPIRES_SECONDS` | 1800초 | Flask가 등록하는 Android 작업 대기 만료; `.env`에 설정 |
| `ANDROID_RESULT_EXPIRES_SECONDS` | 86400초 | Android Celery 결과 TTL; `.env`에서 Compose/Flask에 전달 |
| `RUNNER_KEEP_MS` | 86400000 | 실행기 증거·상세 결과 보관 |
| `RUNNER_MAX_DISK_BYTES` | 512 MiB | 증거 저장 총 상한; 작업 입장 시 최대 6 PNG+JSON 공간 예약 계산 |
| `RUNNER_MAX_JOBS` | 10000 | 중복 방지 tombstone 포함 작업 수 상한 |

Android 앱 초기화·시작, UA 확인, 탐색·관찰·두 번 캡처·종료 여유로 방문당 90초를 둔다.
준비 기본값은 실측 후 20초에서 40초로 늘렸다. 기존 `runner.env`에 `ANDROID_PREPARE_MS=20000`이
명시되어 있으면 기본값보다 우선하므로, 해당 전용 실행기의 설정도 `40000`으로 바꾸고 재시작한다.
전체 방문·검사·회수 시간과 판정 임계값은 이 수정으로 늘리거나 완화하지 않았다.
6×90초와 최대 7×20초의 장치 회수를 전체 700초에 담는다. 매 API 호출의 작은 제한과 전체 watchdog을
동시에 적용하므로 하위 제한을 반복해서 전체 예산을 늘리지 않는다. Python은 monotonic, Node는 performance.now를 사용한다.
큐가 길거나 외부 실행기가 busy면 워커 예산 내에서만 기다린다. 기본 큐 만료 1800초 이후 미실행 메시지는 실패 처리 대상이다.
기존 browser 큐의 30초 만료·150/180초 deep 제한·기본 결과 1시간은 변경하지 않는다.

## 독점 사용·초기화·복구

실행기는 같은 서비스 계정의 OS 임시 디렉터리 `nemonemo-android-locks/<serial>.lock`을 원자적으로 생성한다.
다른 state 디렉터리를 지정해도 같은 serial 잠금을 공유한다. 한 에뮬레이터에는 서비스 계정 하나와 관리 ADB 하나만
사용하고, 다른 계정/프로세스의 직접 ADB 접근은 운영체제·VM 경계에서 차단한다. 협조하지 않는 ADB 클라이언트까지
파일 잠금이 차단하는 것은 아니다.

소유 PID·child PID·scan_id·AVD·state 경로·heartbeat·lease 만료 시각을 기록한다. **시간 만료만으로 잠금을 지우지 않는다.**
동시 다른 작업은 409 busy, 같은 ID와 URL은 기존 작업/결과, 같은 ID와 다른 URL은 409 conflict다.
완료된 작업의 중복 전달은 재실행하지 않는다. 상세 결과가 만료돼도 작은 tombstone을 유지하여 410을 반환한다.
상한에 도달하면 신규 작업을 거부한다. tombstone을 임의 자동 삭제하여 재실행을 허용하지 않는다.

각 방문 전에 AVD 이름·serial·qemu·boot를 확인하고 Chrome/Probe를 force-stop한다.
AVD console의 CRCRLF/CRLF/LF를 정규화하되 이름과 OK 응답을 엄격히 확인한다.
force-stop 후 두 패키지의 PID가 모두 없는 상태를 100ms 간격으로 두 번 확인한다.
잔류 프로세스는 전체 recovery 예산 내에서 기다리고, 필요하면 고정 패키지만 최대 두 번 더 정지한다.
예산 초과·ADB 오류·장치 불일치는 계속 quarantine을 유발하며, 작업에 정해진 오류 코드만 기록한다.
고정된 두 패키지 외 데이터를 지우지 않는다. Chrome A/C는 root 상태도 확인한다.
해당 방문 패키지의 `pm clear` 성공을 확인하고 세로 방향·화면 켜짐·잠금 해제 상태를 설정한다.
프로세스 종료, 패키지 전체 데이터 초기화로 cookies/localStorage/sessionStorage/페이지 상태 격리를 의도하며
실제 검증은 `/state` 6회 테스트의 CLEAN 결과가 필요하다.

취소/lease 만료/방문 시간 초과 시 child를 종료하고 **child close 확인 후** 장치 앱을 force-stop·pidof 확인한다.
child 종료나 ADB 회수가 불확실하면 실행기는 quarantine되어 새 작업을 받지 않는다.
전체 실패가 발생해도 수집된 방문은 저장하고 나머지는 unavailable로 채운다.
Python soft timeout/연결 오류에서는 마지막으로 받은 부분 관찰을 보존하고 DELETE 취소를 시도한다.
네트워크가 완전히 끊겨 수신하지 못한 관찰은 실행기 디스크에만 남을 수 있다.
Celery hard kill로 Python 결과 자체를 저장하지 못하면 기존 API는 failed가 되며, 실행기는 lease로 별도 회수한다.

비정상 종료 후 잠금은 남는다. 먼저 동일 서비스 계정에서 기록된 parent/child가 종료됐는지 확인하고,
**같은** 전용 AVD와 같은 state 경로로 다시 연결한 후 실행한다.

```powershell
Set-Location backend/android_runner
npm.cmd run recover
npm.cmd start
```

recover는 소유 PID/child PID가 살아 있거나 접근 권한 때문에 생존을 확인할 수 없으면 거부한다.
정확한 AVD 앱 종료를 검증한 뒤 중단 작업을 failed로 기록하고 잠금을 해제한다.
PID 재사용 가능성이 있으므로 무관한 프로세스를 자동 종료하지 않는다. 잠금 디렉터리를 수동 삭제해 우회하지 않는다.
에뮬레이터가 꺼졌다면 동일 전용 AVD/port를 먼저 복구한다. 다른 장치를 자동 선택하지 않는다.

## 결과 계약과 비교

Flask 등록은 기존 형식 `202 {scan_id,status:"queued",url}`다. 조회는 `pending/started/retry`,
`done`과 `result`, 또는 HTTP 500 `failed`를 사용한다. known Android 등록 만료도 failed로 처리한다.
Celery 결과 `done`은 작업 함수가 결과를 반환했다는 뜻이며 6회 관찰의 성공을 보장하지 않는다.

```json
{
  "scan_id": "UUID",
  "status": "done",
  "result": {
    "kind": "android_cloaking",
    "completion": "partial",
    "visits": [],
    "comparison": {
      "verdict": "difference",
      "completion": "partial",
      "calibrated": false,
      "rule_version": "android-cloaking-v1-uncalibrated",
      "is_phishing_verdict": false,
      "pairs": {"A-B": {}, "A-C": {}}
    }
  }
}
```

위 visits는 형식 설명용으로 생략했다. 실제 워커는 6개 visit_id를 반환하고 미실행 방문을 unavailable로 채운다.
성공 방문은 버전, 실제 UA/Client Hints, 설정, 순서·시각, final_url, document_url,
document_response_url, document_status, HTTP chains/count, client/same-document 이동, capture,
capture_consistent, phash, artifact_sha256, 오류·불완전 사유를 포함한다. 실패 단계 이후 값은 없거나 null이다.

`interception`은 가로챈 요청 수, 정책 차단 수, `retired_requests`, 정해진 `error_codes`를 포함한다.
Fetch 응답의 `Invalid InterceptionId`/`Invalid RequestId`는 해당 Network requestId의
`loadingFailed` 또는 `loadingFinished`가 확인된 경우에만 종료된 요청으로 센다.
늦게 도착하는 종료 이벤트는 최대 50ms만 기다린다. 재사용된 requestId의 이전 종료 근거는 제거한다.
근거 없는 ID 오류, DNS/정책 예외, CDP 연결 오류, 시간 초과는 `network_guard_error`로 남고 비교에서 제외된다.
정책 오류 시 요청을 허용하지 않으며, 페이지 정리 중 새 요청도 중단한다. 오류 원문·환경값은 반환하지 않는다.
이 처리는 정상 취소와 수집기 고장을 구분하며, `complete_isolation=false`라는 네트워크 격리 한계는 유지한다.

`document_url`은 현재 문서의 URL, `document_response_url`은 현재 loader에 대응하는 응답 문서 URL이다.
pushState/replaceState/hash 변경은 기존 HTTP 상태를 유지하고 새 상태를 만들지 않는다.
Network의 top-frame Document만 기록하고 frame+loader+request의 연결로 현재 표시 문서의 응답을 찾는다.
iframe·fetch·이미지·미완료 탐색의 마지막 응답을 대신 쓰지 않는다. 불명확한 연결은 null/unknown이다.
HTTP 403/404/500은 실제 상태로 유지한다. HTTP redirect는 CDP requestId/redirectResponse 연결로
여러 chain을 보존하고 redirect_to hop을 한 번씩 센다. 네트워크 에러는 별도 기록한다.
문서 교체 원인을 증명할 수 없으면 `client_or_unknown`, History API 이동은 `history_api`로 기록하며
pushState와 replaceState의 세부 종류는 이 구현에서 구분하지 않는다. hash는 `hash`로 구분한다.

화면은 Android 전체 screenshot이 아니라 **웹 콘텐츠 clip**이다.
기본 360×480 CSS pixel, 모바일 viewport override와 native DPR를 사용하고 CSS scale PNG로 저장한다.
viewport를 설정한 동일 CDP 세션의 `Page.captureScreenshot`으로 캡처한다.
Android Chromium 124에서 다른 세션을 사용하는 `page.screenshot()`이 viewport override를
원래 크기로 복원하는 현상을 실측했다. 동일 세션 캡처로 이 복원을 방지하며 캡처 전후 조건도 검증한다.
PNG 크기는 요청한 CSS clip과 정확히 일치해야 하며, visual viewport 크기도 확인한다.
Chrome 툴바·앱 바·시스템 바를 포함하지 않는다. 실제 viewport, DPR, visual viewport, scroll, scale,
픽셀 크기와 clip을 결과에 기록한다. 이미지의 가로세로 비율을 늘여 맞추지 않는다.
비교하는 4장의 capture 메타데이터가 모두 같아야 시각 비교한다. 호환되지 않는 CDP/viewport,
scale≠1, 작은 viewport, 캡처 중 문서/URL 변경은 오류 또는 불안정으로 처리한다.
viewport meta가 없거나 초기 모바일 축소가 남는 페이지는 이 조건 때문에 비교 불가할 수 있다.

Python `ImageHash.phash(...,hash_size=8)`로 64비트 해시를 계산해 16자리 문자열로 보관한다.
PNG 바이트나 base64는 Redis 결과에 넣지 않는다. Python은 이미지를 메모리에서 제한 크기로 받아
SHA-256·PNG·픽셀 수·기록된 크기를 확인하고 pHash만 결과에 넣는다.

X/Y 각 2회에 대해 `N=max(d(X1,X2),d(Y1,Y2))`,
`E=min(d(X1,Y1),d(X1,Y2),d(X2,Y1),d(X2,Y2))`, `margin=E-N`이다.
`CLOAKING_WITHIN_MAX=6`, `CLOAKING_BETWEEN_MIN=18`, `CLOAKING_MARGIN_MIN=10`은 개발 시작값이다.
N≤6, E≥18, margin≥10일 때 안정적인 시각 차이로 처리한다. Android Chrome/WebView 렌더링 차이에
대한 보정이 필요하여 calibrated=false와 규칙 버전을 반환한다. 누락/잘못된 해시는 거리 0이 아니다.

전체 URL·hostname·문서 상태·HTTP 경유 URL/hostname 순서·횟수·client/same-document 이동 순서도
환경 내부 두 방문이 정확히 같은지 먼저 확인한다. 쿼리/경로를 삭제하지 않으며 hostname은 등록 도메인이 아니다.

| 값 | 의미 |
| --- | --- |
| `no_signal` | A-B와 A-C에서 필요한 비교가 모두 가능하고 안정적인 차이가 기준을 넘지 않음 |
| `difference` | 유효한 비교에서 반복되는 시각/탐색 차이가 있음; 피싱 확정 아님 |
| `inconclusive` | 자료 부족·불안정·실패·capture 불일치 등으로 무차이를 주장할 수 없음 |
| `completion=complete` | 6회 유효 관찰·일관 캡처·해시를 확보 |
| `completion=partial` | 일부 관찰 보존, 나머지 실패 또는 불완전 |
| `completion=failed` | 유효 수집 방문 없음 |

한 쌍의 유효 difference가 있으면 다른 쌍 실패와 함께 보존하되 completion은 partial이다.
장치 회수 실패나 실행기 오류가 있으면 6개 캡처가 있더라도 complete로 표시하지 않고,
기존 difference는 보존하되 no_signal을 inconclusive로 낮춘다. `runner_state`도 별도로 반환한다.
정상적인 WebView 차이·봇 차단·CAPTCHA·로그인 유도를 피싱으로 단정하지 않는다.
관찰 시간 밖에서 발생하는 이동이나 상호작용 뒤 변화는 이번 자동 검사의 범위 밖이다.

## 증거 보관과 접근 제어

`state/jobs/<UUID>/<SHA256>.png`와 제한된 `job.json`에 저장한다. 임의 경로/파일명을 받지 않는다.
PNG는 인증된 `/v1/jobs/<UUID>/artifacts/<SHA256>`에서 해당 작업에 속하는 것만 반환한다.
정적 파일 서버나 공개 증거 URL은 제공하지 않는다. 심볼릭 링크 파일과 크기 초과 파일은 거부한다.
이미지 2 MiB/장, 방문 결과 1 MiB÷6, 검사 JSON 1 MiB, 디스크 512 MiB 상한이다.
다음 신규 작업 입장 시 만료 상세 결과/PNG를 청소한다. 실행기가 멈춰 있거나 새 작업이 없으면
실제 삭제가 지연되는 정책이므로 엄격한 삭제 SLA는 별도 스케줄러/디스크 정책으로 보완해야 한다.
작은 중복 방지 tombstone은 영구 보관하되 10,000개 상한에서 신규 작업을 거부한다.
운영자가 아카이브/정리 정책을 결정할 때도 과거 scan_id 재실행 방지 범위를 유지해야 한다.

## 개발 모드와 운영 격리

개발 PC의 Android Studio 에뮬레이터는 악성 사이트 분석을 위한 완성된 격리 장비가 아니다.
개발에서는 오직 소유한 fixture를 사용한다. 운영 전에는 전용 VM/전용 장비와 별도 관리망이 필요하다.
`RUNNER_MODE=production`은 `ANDROID_ISOLATION_ACK=dedicated-egress-verified`가 없으면 시작을 거부하지만,
이 문자열은 운영자의 확인값일 뿐 방화벽 검증을 자동으로 수행했다는 증거가 아니다.
운영 UA 검증용 `UA_PROBE_URL`도 운영자가 관리하는 공인 HTTP(S) endpoint여야 한다.

### 내부 프로젝트용 `external-test` 모드

`external-test`는 운영 격리를 갖추지 않은 내부 개발 환경에서 명시한 외부 HTTPS origin만 검사하는
제한 모드다. 운영 격리를 인증하지 않으며 결과의 `isolation.verified`는 계속 `false`다.
`ANDROID_ISOLATION_ACK`를 설정하면 시작을 거부한다.

```dotenv
RUNNER_MODE=external-test
FIXTURE_ORIGIN=http://10.0.2.2:8877
EXTERNAL_TEST_ORIGINS=https://approved-fixture.example
```

- `EXTERNAL_TEST_ORIGINS`는 쉼표로 구분한 최대 20개의 정확한 HTTPS origin이다. 경로, HTTP,
  사용자 정보, 다른 포트·scheme·subdomain은 자동 허용하지 않는다.
- `http*`, `*`, `https://*.example.com` 같은 전역/hostname 와일드카드는 지원하지 않으며 설정 오류로
  시작을 거부한다. `https://www.example.com` 하나를 등록하면 그 origin의 모든 URL 경로는 허용된다.
  다른 origin으로 이동하는 redirect나 CDN은 검토한 정확한 origin을 쉼표로 추가한다.
- 로컬 `FIXTURE_ORIGIN/__probe`만 UA 검증 예외로 허용한다. 같은 fixture의 다른 경로도
  `external-test`에서는 차단하며, 운영용 공인 `UA_PROBE_URL`은 필요하지 않다.
- 허용 origin의 모든 탐색·redirect·iframe·서브리소스 요청은 동일 정책을 통과해야 한다.
  다른 CDN이나 로그인 origin은 별도로 명시하지 않으면 차단되고 결과에 `network_policy_blocked`가 남는다.
- 외부 hostname은 요청마다 IPv4 전용 DNS 조회를 다시 수행한다. 모든 A 레코드가 공인 IPv4여야 한다.
  사설·loopback·link-local·metadata·특수 대역 및 IPv6 literal은 거부한다.
- 전용 AVD의 커널 IPv6가 비활성화되어 있지 않거나 정책 라우팅 테이블 하나에라도 IPv6 경로가
  남아 있으면 사전 점검과 방문별 복구가 실패한다.
- Android 계정이 있거나, Probe 이외의 서드파티 앱·공유 저장소 파일·9p/virtiofs 호스트 공유
  마운트가 발견되어도 시작과 방문별 복구가 실패한다. 이 검사는 기본 위생 점검이며 이미지 전체에
  비밀정보가 없음을 증명하지는 않으므로 이 AVD를 개인 용도로 사용하지 않는다.
- 이 정책은 CDP 요청 차단이며 VM/방화벽 수준 격리가 아니다. 브라우저 취약점이나 CDP 밖 트래픽까지
  안전하다고 보장하지 않으므로 전용 AVD에 계정, 비밀정보, 공유 폴더를 두지 않는다.

재실행 순서(각 장기 실행 명령은 별도 PowerShell에서 유지):

```powershell
# 0. 저장소 루트와 위 AVD 준비 절차에서 검증한 SDK/식별값
$repoRoot = (Resolve-Path '.').Path
$sdkRoot = $env:ANDROID_SDK_ROOT
if (-not $sdkRoot) { $sdkRoot = $env:ANDROID_HOME }
if (-not $sdkRoot) { $sdkRoot = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$emulator = Join-Path $sdkRoot 'emulator\emulator.exe'
$adb = Join-Path $sdkRoot 'platform-tools\adb.exe'
$scanAvdName = 'nemonemo_cloaking_test'
$scanPort = 5580
$scanSerial = "emulator-$scanPort"

# 1. 앱 화면을 띄울 일반 AVD. -no-window를 넣지 않아야 화면이 보인다.
Start-Process -FilePath $emulator `
  -ArgumentList '-avd','nemonemo_phone','-port','5556','-no-snapshot'
& $adb -s emulator-5556 wait-for-device

# 2. 앱 기기와 별도로 전용 검사 AVD를 고정 포트·headless로 실행
Start-Process -FilePath $emulator `
  -WindowStyle Hidden `
  -ArgumentList '-avd',$scanAvdName,'-port',"$scanPort",'-no-window','-no-audio','-no-snapshot','-no-boot-anim'
& $adb -s $scanSerial wait-for-device
& $adb -s $scanSerial root
& $adb -s $scanSerial wait-for-device
# 재부팅할 때마다 전용 AVD의 IPv6를 다시 비활성화해야 한다.
& $adb -s $scanSerial shell sysctl -w net.ipv6.conf.all.disable_ipv6=1
& $adb -s $scanSerial shell cat /proc/sys/net/ipv6/conf/all/disable_ipv6
& $adb -s $scanSerial shell ip -6 route show table all

# 3. runner.env의 비밀값은 출력하지 말고 비밀 저장소와 일치 여부만 관리한다.
# ANDROID_SERIAL=emulator-5580
# ANDROID_AVD_NAME=nemonemo_cloaking_test
# ANDROID_RESET_ACK=nemonemo_cloaking_test:emulator-5580
# RUNNER_MODE=external-test
# FIXTURE_ORIGIN=http://10.0.2.2:8877
# EXTERNAL_TEST_ORIGINS=https://approved-fixture.example
# ANDROID_ISOLATION_ACK는 없어야 한다.
Set-Location (Join-Path $repoRoot 'backend\android_runner')
npm.cmd run preflight

# 4. 터미널 A: 로컬 UA 검증 fixture
npm.cmd run fixture

# 5. 터미널 B: 인증된 Runner
Set-Location (Join-Path $repoRoot 'backend\android_runner')
npm.cmd start

# 6. 터미널 C: backend와 Android worker
Set-Location (Join-Path $repoRoot 'backend')
docker compose --profile android up -d --build
docker compose --profile android ps

# 7. 앱을 다시 빌드했을 때만 앱 기기에 설치하고 실행
Set-Location $repoRoot
.\gradlew.bat :app:installDebug
& $adb -s emulator-5556 shell am start -n com.example.myapplication/.MainActivity
```

Runner health의 `mode`가 `external-test`, `state`가 `ready`인지 확인한 후 앱에서 검사를 시작한다.
앱 결과에는 `격리 미검증 개발용 검사`가 표시된다.
Runner를 정상 종료할 때는 Runner 터미널에서 `Ctrl+C`를 누르고 종료가 끝날 때까지 기다린다. 비정상 종료 후
`runner_locked_manual_recovery_required`가 발생하면 이전 Runner/수집기 PID가 살아 있지 않은지 확인한 다음
`npm.cmd run recover`를 실행하고 다시 시작한다. 잠금 디렉터리를 수동 삭제하면 안 된다.

운영 전에 실제 Android egress에서 다음을 검증해야 한다.

- guest→내부망/호스트/metadata 차단: RFC 사설망, loopback, link-local, IPv6 경로, `10.0.2.2`/`10.0.2.3` 등 emulator 우회 주소.
- 관리면 분리: ADB, runner API, Redis, Docker API 및 관리 포트에 페이지 프로세스가 연결할 수 없어야 한다.
- destination IP 기반 차단과 DNS 재바인딩 방어: 애플리케이션의 DNS 검사 시점과 실제 socket 연결 시점 사이를 방화벽/검증 프록시로 통제한다.
- HTTP redirect, JS 문서 이동, iframe·서브리소스, popup, WebSocket, Service Worker, QUIC/WebRTC 등 우회 경로.
- 다운로드·외부 앱·파일 접근, 개인 계정/비밀키/공유 폴더 없음, 전용 디스크/자격증명/업데이트/재생성 정책.
- 관리 TLS/인증, 접근 ACL, 운영 로그 민감정보 제거, 자원 제한·증거 보관·장치 quarantine 경보.

수집기는 CDP Fetch Request-stage에서 현재 페이지의 HTTP(S) 요청을 검사하고 external-test/production에서는
매번 DNS를 확인한다. IPv4 사설/특수 대역과 모든 IPv6를 보수적으로 거부한다.
WebSocket은 Playwright routeWebSocket으로 닫고, Chrome SW block/CDP bypass 및 B의 native SW network 금지를 사용한다.
**이들은 완전한 네트워크 경계가 아니다.** 브라우저 자체 트래픽·연결 전 popup·OOPIF/worker 대상·브라우저 취약점 등을
포괄적으로 차단한다고 주장하지 않는다. HTTP redirect는 Request-stage CDP로 관찰하지만 실제 제공자별 검증이 필요하다.
단순 Playwright route만으로 DNS 재바인딩/모든 하위 대상의 차단을 보장하지 않는다.
기존 `worker-sandbox`를 인터넷 가능하게 만들거나 Docker `internal`을 해제하지 않았다.

## 로컬 검증 산출물 관리

단위·통합 테스트 소스와 통제 fixture는 재현을 위해 공유하지만, 실행 결과는 저장소에 커밋하지 않는다.
실제 방문 URL, scan_id, 장치/호스트 경로, JSON 결과, PNG 캡처, 로그, PID, 환경 파일과 진단 복사본은
모두 `.gitignore`가 적용되는 `backend/test-output/` 또는 각 도구의 전용 ignored output 디렉터리에 저장한다.

공유 전에는 `git status --ignored`, `git check-ignore -v <경로>`와 비밀정보 검사를 실행한다.
재현 결과를 팀에 전달해야 하면 GitHub가 아닌 승인된 내부 증거 저장소를 사용하고 보관 기간과 접근 권한을 정한다.
README에는 실제 외부 검사 도메인·개인 경로·실측 scan_id를 기록하지 않고 예약 예시값만 사용한다.

소스 변경 후 최소 검증 순서는 다음과 같다.

```powershell
Set-Location backend/android_runner
npm.cmd test
npm.cmd run preflight
# fixture와 Runner를 별도 터미널에서 실행한 뒤
npm.cmd run integration -- --smoke
npm.cmd run integration -- --stability
npm.cmd run integration
```

실제 Android 결과 파일이 필요한 경우 `--output`은 반드시 `backend/test-output/` 아래로 지정한다.
테스트가 끝나면 Runner를 정상 종료하고, 필요할 때만 같은 전용 AVD와 설정으로 `npm.cmd run recover`를 실행한다.

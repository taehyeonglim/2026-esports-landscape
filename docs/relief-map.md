# 입체 지도

첫 화면의 입체 지형이 어떤 자료와 규칙으로 만들어지는지 적는다. 왜 이렇게 정했는지는 [ADR 0004](../adr/0004-relief-map.md)에 있다.

## 지형 자료

- 자료: NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. <https://doi.org/10.25921/fd45-gt74>. 2026-12-23에 받음.
- 이용 조건: [NOAA 메타데이터](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem:etopo_2022)는 전 세계에 CC0 1.0으로 공개한다고 밝히며 위 인용 표기를 권한다. 항해에는 쓸 수 없다. 지도 아래 안내에 출처를 표시한다.
- 원본 타일은 21MB라 저장소에 넣지 않는다. 생성 스크립트가 아래 체크섬과 다른 파일을 거부한다.

| 항목 | 값 |
| --- | --- |
| 주소 | `https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/15s/15s_surface_elev_gtif/ETOPO_2022_v1_15s_N45E120_surface.tif` |
| 크기 | 20,965,352 bytes |
| SHA-256 | `6468864758e6eab87a6d5349280d5eab1764a1e239d8e944159b6eeb2396bf9a` |

```bash
npm run relief:build -- 받은_타일의_경로.tif
```

이 명령은 지도와 같은 투영으로 고도를 읽어 두 그림을 만든다. 같은 입력에서는 항상 같은 파일이 나온다. `data/national-map.v1.json`의 도형이나 투영, `styles/tokens.css`의 `--map-*` 색을 바꾸면 다시 실행한다.

| 그림 | 크기 | 내용 |
| --- | --- | --- |
| [`national-relief-height.v1.png`](../assets/national-relief-height.v1.png) | 410×320 | 해발 0~1,950m의 제곱근. 산이 솟는 높이에 쓴다. |
| [`national-relief-shade.v1.png`](../assets/national-relief-shade.v1.png) | 1230×960 | 북서쪽에서 비친 빛의 음영. 128은 음영 없음이다. |

## 색 규칙

- 건수 색은 `--map-empty`와 `--map-1`~`--map-5` 그대로다. 필터가 바뀌면 지역 색을 다시 칠한다.
- 음영은 건수 색의 밝기만 바꾼다. 어떤 음영도 이웃 단계의 기준색에 닿지 않는다.
- 지역마다 평균 밝기를 평면 지도의 색과 맞춰, 산이 많은 지역이 더 어두워 보이지 않게 한다.
- 규칙은 [`src/relief.js`](../src/relief.js)의 `SHADE` 한 곳에 있고 셰이더와 시험이 함께 쓴다.

## 입체와 평면의 판정

위에서부터 먼저 맞는 조건을 따른다.

| 조건 | 지도 |
| --- | --- |
| WebGL2가 없거나, 자료나 그래픽에서 오류가 났거나, 고대비(forced colors) 모드다 | 평면 |
| 방문자가 버튼으로 골랐다 | 고른 지도 |
| 데이터 절약이나 높은 대비를 설정했다 | 평면 |
| 그래픽 가속이 없거나, 해상도를 낮춰도 한 프레임이 24ms를 넘는다 | 평면 |
| 그 밖의 경우 | 입체 |

- 선택은 `localStorage`의 `map-view`에 `relief` 또는 `flat`으로 남는다. 방문자가 고른 입체는 느리다는 이유로 끄지 않는다.
- 평면 지도가 먼저 뜬다. 지도가 화면에 보일 때만 지형 그림을 받고, 첫 프레임에 땅이 그려진 것을 확인하면 `.national-map-stage`에 `data-map-mode="relief"`를 표시한다. 시험과 배포 심사 캡처는 이 표시를 기다린다.
- 그림은 지역 선택, 필터, 마우스 위치, 화면 크기가 바뀔 때만 다시 그린다.

## 코드

| 파일 | 맡은 일 |
| --- | --- |
| [`src/relief.js`](../src/relief.js) | 좌표, 해안선, 바다 빛, 음영 규칙. 그리지 않는다. |
| [`src/relief-gl.js`](../src/relief-gl.js) | WebGL2 그리기 |
| [`src/map-view.js`](../src/map-view.js) | 판정, 전환 버튼, 크기 변경, 오류 복구 |
| [`scripts/build-national-relief.mjs`](../scripts/build-national-relief.mjs) | 지형 그림 생성 |

되돌리려면 `src/app.js`에서 `addRelief()` 호출을 지운다. 평면 지도는 그대로 동작한다.

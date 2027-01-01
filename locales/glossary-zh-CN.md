# Simplified Chinese glossary

For `zh-CN.json`. A native speaker reviewed these terms; the full
translation has not been reviewed yet. Please correct anything that sounds
wrong.

## Style

- "你" for the reader, or no pronoun at all where that reads better.
- Short and plain, like the English. Buttons are verbs (保存, 删除).
- Full-width punctuation (，。：？) in Chinese text, and “ ” for quotes.
- Half-width brackets around Latin text, full-width around Chinese: 下载 (TCP),
  半径（自动）.
- A space between Chinese and Latin letters or numbers: 使用 iperf3 测速.

## Terms

| English                 | Chinese             | Note                                         |
| ----------------------- | ------------------- | -------------------------------------------- |
| survey                  | 测量方案            | the points and settings for one plan         |
| floor plan              | 平面图              |                                              |
| heat map                | 热力图              |                                              |
| point / survey point    | 点 / 测量点         |                                              |
| spot                    | 位置                | where you stand                              |
| measurement / reading   | 测量 / 测量值       | the act / its result                         |
| access point            | 接入点              |                                              |
| marker                  | 标记                |                                              |
| signal strength         | 信号强度            |                                              |
| signal-to-noise ratio   | 信噪比              |                                              |
| download / upload speed | 下载速度 / 上传速度 |                                              |
| Download (button)       | 下载                | saves a file                                 |
| Upload your floor plan  | 添加平面图          | avoids confusion with 上传速度               |
| speed test              | 测速                |                                              |
| fixed rate (UDP)        | 固定速率 (UDP)      |                                              |
| jitter / lost packets   | 抖动 / 丢包         |                                              |
| band / channel          | 频段 / 信道         |                                              |
| weak / slow             | 弱 / 慢             |                                              |
| before and after        | 前后对比            |                                              |
| radius                  | 半径                |                                              |
| spot (on the map)       | 色块                | the coloured area; not 热点, a Wi-Fi hotspot |
| colour stop             | 色标                | one point of a colour gradient               |
| Settings                | 设置                | "系统设置" only for the macOS app            |
| Wi-Fi helper            | Wi-Fi 助手          | a small program that reads the Wi-Fi signal  |
| mock data               | 模拟数据            |                                              |
| usage counts            | 使用统计            | anonymous counts of installs and starts      |

## Not translated

WiFi Heatmapper, WiFi Heatmapper Helper, iperf3, sudo, GitHub, Docker,
commands, environment variables, and units (Mbps, dBm, GHz, MB).

## Decisions

From a native speaker's review of this list:

- **测量方案**, not 勘测, for a survey. 勘测 is correct among Wi-Fi engineers but
  too formal for measuring at home. 测量 alone would be confused with a single
  measurement, so the two always differ: 测量方案 (the whole set), 测量 / 测量值
  (one measurement, its result).
- **接入点** everywhere; explanations may add the abbreviation once: 接入点 (AP).
- **你**, and no pronoun where the sentence works without one: 平面图已保存.

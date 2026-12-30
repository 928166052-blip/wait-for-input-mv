# Release checks / 发行验收记录

This is the public source-only demo, not the private full-length media. Tests
were run in an isolated working copy on Windows with Node.js 26.15.1 / npm
11.21.3, the existing pinned Remotion/React installation, FFmpeg, and the OS
.NET Framework C# compiler. Test media and caches are not distributed.

| Check | Observed result |
|---|---|
| JavaScript syntax | All .cjs entry points passed node --check |
| Timeline | 192.200 s, 30 fps, 5766 contiguous frames, 10 chapters, 26 shots |
| Frame logic | All 5766 frame scenes validated; 373,132 finite drawing commands; boundary and sampled determinism checks passed |
| Range guard | Invalid ranges, invalid segment sizes and missing partial-output flags rejected |
| Neutral plate verification | Five PNGs match the included procedural generator byte-for-byte |
| Offline smoke | Frames 160–171 inclusive: 12 frames, 0.400 s, 1920×1080, H.264/AAC stereo, 145,276 bytes; full video/audio decode passed, two sides of scene cut inspected |
| Output guard | Existing sample refused without --force; explicit --force replacement passed in test folder |
| Cache recovery | Valid frame reused without touching its timestamp; deliberate test-only JPEG corruption regenerated; changed source produced distinct cache identity |
| Audio input | Invalid short silent MP3 rejected; 192.2 s test-only silent MP3 accepted; source and generated-copy SHA-256 matched; --silent removed only the generated copy |
| Remotion bundling | 4.0.551 source bundle passed twice (including final source); normal CLI package resolution confirmed |
| Dependency lock | Six direct packages pinned; all 287 dependency entries have HTTPS npm registry URLs and integrity data (288 entries with root) |
| npm ci --dry-run --offline --ignore-scripts | Passed; npm planned 238 applicable packages on Windows. No new standalone install or lifecycle scripts executed |
| npm audit --package-lock-only | **Blocked:** DNS ENOTFOUND registry.npmjs.org; no advisory result obtained |
| Full public demo rendering | Not performed; short offline smoke and complete timeline logic test only |
| Real Remotion browser export | Not tested successfully; historical full private production browser download blocked by ENOTFOUND remotion.media |

The source-level review checked fixed paths for local assets, no GitHub
login/upload commands or API calls in the project's own scripts, explicit
output overwrite protection, argument validation, child-process invocations
without shell command interpolation, isolated cache keys, and local file
allowlisting. The external npm advisory service was unreachable; package-lock
integrity values and a dry-run do **not** establish absence of vulnerabilities.
Re-run the real dependency audit and review any findings on a normal network
before publication. Do not publish the test working copy.

The earlier private full-length work was actually produced using **GDI+ and
FFmpeg**, not Remotion Chromium. The Remotion bundle succeeded but its
compatible browser could not be downloaded due to DNS. The texts are thematic
editorial motifs; actual sung-word timing was not verified. No claims of
word-level lyric alignment, true character animation, browser-rendered
completion, or music generation are made for this release.

## 中文验收摘要

- 语法检查和5766帧逻辑验证通过，十章26镜头连续、无空档或重叠。
  验证了373,132条有限数值绘图指令、确定性场景和错误参数拒绝。
- 五张中性占位图与本项目生成器逐字节一致。0.4秒静音样段实际离线
  编码/全解码通过，12帧1080p30 H.264/AAC，抽查首个切点两侧。
- 在独立测试副本中实测输出拒绝覆盖及明确强制覆盖、良好帧复用、
  损坏帧重绘、源码变化的新缓存隔离。192.2秒静音测试音轨被接受，
  短音轨被拒绝，测试原文件与复制音轨哈希一致；静音模式移除的仅是生成副本。
- Remotion 4.0.551 编译打包两次通过；未证明 Chromium 渲染成功。
  原私有全片实际由 GDI+/FFmpeg 导出，官方浏览器曾遇 DNS 下载错误。
- 六项直接依赖精确锁定；288项含根项目，离线 npm CI dry-run 成功，
  在当前 Windows 环境计划安装238项。未做完整独立安装或执行安装生命周期脚本。
- 在线 npm audit 被 registry.npmjs.org DNS 阻塞，**不能宣称零漏洞**。
  发布前应由独立审查方在正常网络再次审计。
- 公开版不含原歌曲、原角色美术、完整影片、实唱稿、原曲特征数据或
  任何私人素材；原实唱歌词未经核验。无登录、创建仓库或上传操作。

Clean-release verification: `node release-check.cjs` checks the exact source
allowlist, potential private path/credential patterns, generated geometric
asset identity, and every file SHA-256 against `SHA256SUMS.txt`. The checksum
list excludes itself.

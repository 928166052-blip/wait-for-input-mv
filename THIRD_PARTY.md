# Third-party notices / 第三方依赖说明

Only newly written project code is licensed under this repository's MIT
license. No third-party package, browser binary, runtime, encoder, or font is
bundled in the source archive. Dependency names, exact versions and integrity
hashes come from the pinned npm lockfile; each package retains its own license.

| Direct dependency | Pinned version | Installed package license metadata |
|---|---:|---|
| remotion | 4.0.551 | Remotion License (see package LICENSE.md) |
| @remotion/cli | 4.0.551 | Remotion License (see package LICENSE.md) |
| @remotion/bundler | 4.0.551 | Remotion License (see package LICENSE.md) |
| @remotion/renderer | 4.0.551 | Remotion License (see package LICENSE.md) |
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |

Remotion's installed LICENSE.md describes different terms depending on
eligibility and organization size. Do not assume its source-available
distribution is MIT or unrestricted; consult the actual license included
with your installed version and the official project for your use case.
React and React DOM are copyright their respective upstream contributors.

The lock records 287 dependency entries (plus the root), including transitive
dependencies with MIT, ISC, MPL-2.0, Apache-2.0, BSD-2-Clause, BSD-3-Clause,
Python-2.0, CC-BY-4.0, Unlicense, BlueOak-1.0.0, 0BSD, and package-specific
LICENSE.md metadata. This is an inventory from package metadata, not a legal
license-compatibility opinion or a promise of security. Review the package
licenses for any redistribution of installed dependencies; these dependencies
are not redistributed here.

External runtime tools (not shipped):

- Node.js/npm: install via normal official sources; their own notices apply.
- FFmpeg/FFprobe: external processes only; their licensing depends on the
  installed build and enabled codecs (including libx264, when used).
- Windows .NET Framework / System.Drawing and system fonts: supplied by the
  operating system or separately installed; do not redistribute with this
  project's MIT license.
- Chromium/Chrome Headless Shell: downloaded by the normal compatible
  Remotion browser workflow, not included in this release.

## 中文说明

本仓库的 MIT 授权只覆盖原创源码，第三方依赖不纳入此授权。
六项直接依赖均有明确的精确版本；npm 锁文件记录含根项目共288项，
并保留下载完整性信息。Remotion 4.0.551 的安装包许可证为其自身
Remotion License，并非 MIT；许可条件可能根据使用者与机构规模而不同，
请阅读其实际安装包内的 LICENSE.md。React 和 React DOM 为 MIT。
所有依赖、浏览器、FFmpeg、系统运行时及字体均不随公开包分发。

此文件只是版本及许可证元数据清单，而非法律意见或漏洞审查保证。
实际安全审查结果见 RELEASE_CHECKS.md。

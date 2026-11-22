# Third-party notices

Clawback Hour is licensed under the MIT licence (see the root `package.json`). This file lists the third-party software and data that the production build can include.

## How this list was made

- Source of versions and licences: the `license` field of each entry in `package-lock.json`. The extra checks in `docs/LICENCE_CHECKS.md` cover bundled data, not these packages.
- Scope: packages that `package-lock.json` does not mark as `dev`. The direct production dependencies are in the workspace `package.json` files: `@noble/hashes` (`packages/core`), and `firebase`, `react`, `react-dom` (`apps/web`). The other rows are their transitive dependencies.
- Left out: the five workspace packages of this repository (`@clawback/*`), every package the lock file marks as `dev`, and two packages the lock file marks as dev-optional (`@types/react` 19.3.0 and `csstype` 3.2.3, both MIT).
- Every listed package has a licence in the lock file. None needed "licence not checked".
- Nested copies are shown with their parent path. A "no" in the last column means the package sits at the top of `node_modules`.
- Status: not verified by an owner run. These rows were read from the lock file as it stands in the repository.

## Production dependencies

| Package | Version | Licence | Nested under |
| --- | --- | --- | --- |
| @firebase/ai | 3.1.0 | Apache-2.0 | no |
| @firebase/analytics | 0.10.26 | Apache-2.0 | no |
| @firebase/analytics-compat | 0.2.32 | Apache-2.0 | no |
| @firebase/analytics-types | 0.8.5 | Apache-2.0 | no |
| @firebase/app | 0.16.7 | Apache-2.0 | no |
| @firebase/app-check | 0.13.2 | Apache-2.0 | no |
| @firebase/app-check-compat | 0.4.8 | Apache-2.0 | no |
| @firebase/app-check-interop-types | 0.3.5 | Apache-2.0 | no |
| @firebase/app-check-types | 0.5.5 | Apache-2.0 | no |
| @firebase/app-compat | 0.5.23 | Apache-2.0 | no |
| @firebase/app-types | 0.9.6 | Apache-2.0 | no |
| @firebase/auth | 1.13.11 | Apache-2.0 | no |
| @firebase/auth-compat | 0.6.16 | Apache-2.0 | no |
| @firebase/auth-interop-types | 0.2.6 | Apache-2.0 | no |
| @firebase/auth-types | 0.13.2 | Apache-2.0 | no |
| @firebase/component | 0.7.5 | Apache-2.0 | no |
| @firebase/crashlytics | 0.2.0 | Apache-2.0 | no |
| @firebase/data-connect | 0.7.4 | Apache-2.0 | no |
| @firebase/database | 1.1.6 | Apache-2.0 | no |
| @firebase/database-compat | 2.1.8 | Apache-2.0 | no |
| @firebase/database-types | 1.0.22 | Apache-2.0 | no |
| @firebase/firestore | 4.20.0 | Apache-2.0 | no |
| @firebase/firestore-compat | 0.4.18 | Apache-2.0 | no |
| @firebase/firestore-types | 3.0.5 | Apache-2.0 | no |
| @firebase/functions | 0.14.0 | Apache-2.0 | no |
| @firebase/functions-compat | 0.5.0 | Apache-2.0 | no |
| @firebase/functions-types | 0.6.5 | Apache-2.0 | no |
| @firebase/installations | 0.6.24 | Apache-2.0 | no |
| @firebase/installations-compat | 0.2.24 | Apache-2.0 | no |
| @firebase/installations-types | 0.5.5 | Apache-2.0 | no |
| @firebase/logger | 0.5.2 | Apache-2.0 | no |
| @firebase/messaging | 0.13.3 | Apache-2.0 | no |
| @firebase/messaging-compat | 0.2.30 | Apache-2.0 | no |
| @firebase/messaging-interop-types | 0.2.6 | Apache-2.0 | no |
| @firebase/performance | 0.7.14 | Apache-2.0 | no |
| @firebase/performance-compat | 0.2.27 | Apache-2.0 | no |
| @firebase/performance-types | 0.2.5 | Apache-2.0 | no |
| @firebase/remote-config | 0.10.0 | Apache-2.0 | no |
| @firebase/remote-config-compat | 0.2.31 | Apache-2.0 | no |
| @firebase/remote-config-types | 0.5.2 | Apache-2.0 | no |
| @firebase/storage | 0.14.6 | Apache-2.0 | no |
| @firebase/storage-compat | 0.4.6 | Apache-2.0 | no |
| @firebase/storage-types | 0.8.5 | Apache-2.0 | no |
| @firebase/util | 1.15.3 | Apache-2.0 | no |
| @firebase/webchannel-wrapper | 1.0.7 | Apache-2.0 | no |
| @grpc/grpc-js | 1.9.16 | Apache-2.0 | no |
| @grpc/proto-loader | 0.7.15 | Apache-2.0 | no |
| cliui | 8.0.1 | ISC | @grpc/proto-loader |
| wrap-ansi | 7.0.0 | MIT | @grpc/proto-loader |
| y18n | 5.0.8 | ISC | @grpc/proto-loader |
| yargs | 17.7.3 | MIT | @grpc/proto-loader |
| yargs-parser | 21.1.1 | ISC | @grpc/proto-loader |
| @noble/hashes | 2.4.0 | MIT | no |
| @opentelemetry/api | 1.10.0 | Apache-2.0 | no |
| @opentelemetry/api-logs | 0.223.0 | Apache-2.0 | no |
| @opentelemetry/browser-api | 0.1.0 | Apache-2.0 | no |
| @opentelemetry/browser-instrumentation | 0.11.0 | Apache-2.0 | no |
| web-vitals | 6.2.3 | Apache-2.0 | @opentelemetry/browser-instrumentation |
| @opentelemetry/core | 3.1.1 | Apache-2.0 | no |
| @opentelemetry/exporter-logs-otlp-http | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/exporter-trace-otlp-proto | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/instrumentation | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/instrumentation-document-load | 0.70.1 | Apache-2.0 | no |
| @opentelemetry/instrumentation-fetch | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/instrumentation-xml-http-request | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/otlp-exporter-base | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/otlp-transformer | 0.301.2 | Apache-2.0 | no |
| @opentelemetry/resources | 3.1.1 | Apache-2.0 | no |
| @opentelemetry/sdk-logs | 3.1.1 | Apache-2.0 | no |
| @opentelemetry/sdk-metrics | 3.1.1 | Apache-2.0 | no |
| @opentelemetry/sdk-trace | 3.1.1 | Apache-2.0 | no |
| @opentelemetry/semantic-conventions | 1.45.0 | Apache-2.0 | no |
| @opentelemetry/web-common | 0.301.2 | Apache-2.0 | no |
| @protobufjs/aspromise | 1.1.2 | BSD-3-Clause | no |
| @protobufjs/base64 | 1.1.2 | BSD-3-Clause | no |
| @protobufjs/codegen | 2.0.5 | BSD-3-Clause | no |
| @protobufjs/eventemitter | 1.1.1 | BSD-3-Clause | no |
| @protobufjs/fetch | 1.1.1 | BSD-3-Clause | no |
| @protobufjs/float | 1.0.2 | BSD-3-Clause | no |
| @protobufjs/path | 1.1.2 | BSD-3-Clause | no |
| @protobufjs/pool | 1.1.0 | BSD-3-Clause | no |
| @protobufjs/utf8 | 1.1.2 | BSD-3-Clause | no |
| @types/node | 24.19.2 | MIT | no |
| ansi-regex | 5.0.1 | MIT | no |
| ansi-styles | 4.3.0 | MIT | no |
| cjs-module-lexer | 2.3.0 | MIT | no |
| color-convert | 2.0.1 | MIT | no |
| color-name | 1.1.4 | MIT | no |
| debug | 4.4.3 | MIT | no |
| emoji-regex | 8.0.0 | MIT | no |
| escalade | 3.2.0 | MIT | no |
| faye-websocket | 0.11.4 | Apache-2.0 | no |
| firebase | 13.4.0 | Apache-2.0 | no |
| get-caller-file | 2.0.5 | ISC | no |
| http-parser-js | 0.5.10 | MIT | no |
| idb | 7.1.1 | ISC | no |
| import-in-the-middle | 3.6.0 | Apache-2.0 | no |
| es-module-lexer | 3.0.5 | MIT | import-in-the-middle |
| is-fullwidth-code-point | 3.0.0 | MIT | no |
| lodash.camelcase | 4.3.0 | MIT | no |
| long | 5.3.2 | Apache-2.0 | no |
| module-details-from-path | 1.0.4 | MIT | no |
| ms | 2.1.3 | MIT | no |
| protobufjs | 7.6.6 | BSD-3-Clause | no |
| re2js | 2.10.0 | MIT | no |
| react | 19.3.1 | MIT | no |
| react-dom | 19.3.1 | MIT | no |
| require-directory | 2.1.1 | MIT | no |
| require-in-the-middle | 8.0.1 | MIT | no |
| safe-buffer | 5.2.1 | MIT | no |
| scheduler | 0.28.0 | MIT | no |
| string-width | 4.2.3 | MIT | no |
| strip-ansi | 6.0.1 | MIT | no |
| tslib | 2.9.1 | 0BSD | no |
| undici-types | 7.24.6 | MIT | no |
| web-vitals | 4.2.4 | Apache-2.0 | no |
| websocket-driver | 0.8.0 | Apache-2.0 | no |
| websocket-extensions | 0.2.0 | Apache-2.0 | no |

## Bundled data

| Data | Third-party? | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| Phishing link blocklist snapshot | Planned as third-party. Phishing.Database was chosen in `docs/LICENCE_CHECKS.md` (checked 2026-11-13). | https://github.com/Phishing-Database/Phishing.Database | MIT, as recorded in `docs/LICENCE_CHECKS.md` | Not verified. No snapshot file, no `NOTICE` file and no code that reads one was found in `apps`, `packages`, `scripts`, `netlify`, `mcp`, `demo` or `e2e`. Nothing from this source is bundled today. |

Two other feeds were reviewed and are not used: URLhaus (terms changed) and the OpenPhish community feed (no clear redistribution licence). See `docs/LICENCE_CHECKS.md`.

Country packs (`packages/packs`) and demo cases (`demo/cases`) were not reviewed for third-party content in this task. Their licence status is Not verified.

If a snapshot is added later, the MIT notice for it must be added here and in a root `NOTICE` file first.

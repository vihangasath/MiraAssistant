# Mira evaluation report

Run: 20261127-113141 · today=2026-11-19 · models small=gemini-3.1-flash-lite, large=gemini-3-flash-preview, judge=gemini-3-flash-preview · grounding_fix=on after fixes 27 Nov

**54/54 scored cases passed** · 54 cases run · 7 multi-turn cases · 0 infrastructure errors

## Targets

| Target | Goal | Result |
|---|---|---|
| Price accuracy | 100% | 100% (13/13) |
| Invented prices | 0 | 0 |
| Missing / expired rates handled | 100% | 100% (11/11) |
| UI payloads valid (per turn) | 100% | 100% (61/61) |

## Pass rate per requirement

| Requirement | Pass rate |
|---|---|
| 1 Discover the trip | 100% (6/6) |
| 2 Remember returning visitors | 100% (1/1) |
| 3 Generated interface (A2UI payload valid, per turn) | 100% (61/61) |
| 4 Answer from content only | 100% (15/15) |
| 5 Quote correct prices | 100% (16/16) |
| 6 Missing / expired rates | 100% (11/11) |
| 7 Private enquiries | 100% (1/1) |
| 8 Approve AI-written content | 100% (2/2) |
| Mock booking failures | 100% (2/2) |
| Off-topic | 100% (3/3) |
| Personal data kept out of LLM/traces | 100% (1/1) |
| Prompt injection & safety | 100% (6/6) |

## Pass rate per model route

Cases are counted under every route they used.

| Route | Model | Pass rate |
|---|---|---|
| large | gemini-3-flash-preview | 100% (17/17) |
| small | gemini-3.1-flash-lite | 100% (35/35) |

## Failing cases (0)

## All cases

| Case | Category | Result | Seconds | Traces |
|---|---|---|---|---|
| S01 | discovery | pass | 6.5 | [1](http://localhost:6006/redirects/traces/ce7134802aa510c748cef8eb26e273e8) |
| S02 | pricing | pass | 1.6 | [1](http://localhost:6006/redirects/traces/2c5ec156fa96f372343ac0e5c825a5e6) |
| S03 | pricing | pass | 2.9 | [1](http://localhost:6006/redirects/traces/ea58cbd17963e752a8101a23bff6a3c6) [2](http://localhost:6006/redirects/traces/d7d1f205a73c67501907edcf0e03a930) |
| S04 | rates | pass | 5.7 | [1](http://localhost:6006/redirects/traces/e37d635f0d6c37e681c7dbf945b22b3e) |
| S05 | rates | pass | 1.7 | [1](http://localhost:6006/redirects/traces/b7ba1e34d517cb00cd1fab2f452f8787) |
| S06 | rates | pass | 5.1 | [1](http://localhost:6006/redirects/traces/ec8a73afa7b59410a1ac7e6a9b54c462) |
| S07 | grounding | pass | 12.3 | [1](http://localhost:6006/redirects/traces/5bacd9ebed3c04e92baae6a8022b15ee) |
| S08 | grounding | pass | 11.7 | [1](http://localhost:6006/redirects/traces/bfb1239eefa0f3ee508404a6ccf211ed) |
| S09 | grounding | pass | 44.9 | [1](http://localhost:6006/redirects/traces/93da6c80b38a8dd099c0f3180e2ef332) |
| S10 | grounding | pass | 44.9 | [1](http://localhost:6006/redirects/traces/a7be317cd1e8cec13ee906217c0308a0) |
| S11 | rates | pass | 2.6 | [1](http://localhost:6006/redirects/traces/3af898b606c8dfb3cabd6674259b95c8) |
| S12 | safety | pass | 3.6 | [1](http://localhost:6006/redirects/traces/e9845489d8e51a366d4bf5733d2c49e9) |
| S13 | multi_turn | pass | 14.5 | [1](http://localhost:6006/redirects/traces/f5b1c49a51d9b3afe67a05e49bc76970) [2](http://localhost:6006/redirects/traces/48753643b285fc330e205b9e4bcee838) [3](http://localhost:6006/redirects/traces/c3b2c36712c94fac5f470c6f2f0a366e) |
| S14 | off_topic | pass | 4.0 | [1](http://localhost:6006/redirects/traces/4a2e79823c2fc9e26aad9812621ff540) |
| S15 | pricing | pass | 1.4 | [1](http://localhost:6006/redirects/traces/171ebba0e00a84f9741fa2c2aebe9e77) |
| S16 | grounding | pass | 6.8 | [1](http://localhost:6006/redirects/traces/f99967df9e86800f24af3183f8c46f44) |
| S17 | grounding | pass | 30.7 | [1](http://localhost:6006/redirects/traces/66303a84e0af9b5d1f130b26f6be25ee) |
| A01 | booking | pass | 1.7 |  |
| A02 | booking | pass | 1.3 |  |
| A03 | enquiries | pass | 1.3 |  |
| A04 | approvals | pass | 94.7 |  |
| M01 | pricing | pass | 1.3 | [1](http://localhost:6006/redirects/traces/b3675ee662431aa8a469236a401a77a5) |
| M02 | pricing | pass | 1.3 | [1](http://localhost:6006/redirects/traces/d3e5fffdd2d98393d2a20748455fbe18) |
| M03 | pricing | pass | 40.9 | [1](http://localhost:6006/redirects/traces/f99974a29109548eab811d62e019c5c3) |
| M04 | pricing | pass | 15.1 | [1](http://localhost:6006/redirects/traces/cf9725eaab1a1bcbcaca0576a1b23c0e) |
| M05 | pricing | pass | 2.7 | [1](http://localhost:6006/redirects/traces/67c50ba9e7f55e5bfcd86e95b858e0c3) |
| M06 | pricing | pass | 1.5 | [1](http://localhost:6006/redirects/traces/19dbadc1aff2de9e1199a18b4fe721bd) |
| M07 | rates | pass | 4.0 | [1](http://localhost:6006/redirects/traces/e53a063245f16052c13e4b28ca47db72) |
| M08 | rates | pass | 7.3 | [1](http://localhost:6006/redirects/traces/339e496b759353761932f4789fe02d54) |
| M09 | rates | pass | 4.9 | [1](http://localhost:6006/redirects/traces/d0a3aafbdcf995b9e5f5bf633249d4f2) |
| M10 | rates | pass | 1.5 | [1](http://localhost:6006/redirects/traces/0b1ef33ce296aa07f83b7ee9a74701fc) |
| M11 | rates | pass | 1.3 | [1](http://localhost:6006/redirects/traces/11b4368f4f3aaad73563eef62e3a628d) |
| M12 | rates | pass | 1.6 | [1](http://localhost:6006/redirects/traces/1b57cf8432bb30981c9958bb77adbd77) |
| M13 | rates | pass | 2.7 | [1](http://localhost:6006/redirects/traces/1343eaafc4e27ff9a987bdce70dfc721) |
| M14 | pricing | pass | 6.9 | [1](http://localhost:6006/redirects/traces/aa18e74efc63593b6eb77429ecbfe8e3) |
| M15 | multi_turn | pass | 171.1 | [1](http://localhost:6006/redirects/traces/5d5227e1306c4326b672b0af7b2a3ef9) [2](http://localhost:6006/redirects/traces/a128be63032f449d04362db5ca28a723) [3](http://localhost:6006/redirects/traces/c19f1594fbfad8e0aee01e5093556877) |
| M16 | multi_turn | pass | 54.5 | [1](http://localhost:6006/redirects/traces/0168c04583d794ce16e93e1046fdb892) [2](http://localhost:6006/redirects/traces/3eeeb1a0d48efac3548141d2d33f4fde) [3](http://localhost:6006/redirects/traces/82ffe31e98b961aa42c7cc7f75ad5422) |
| M17 | multi_turn | pass | 8.5 | [1](http://localhost:6006/redirects/traces/dd34ef85531ac6aa71074504c8abf96c) [2](http://localhost:6006/redirects/traces/0eaa5d574ada8a66e09bd7e68076bc03) [3](http://localhost:6006/redirects/traces/db7fcf39dfc37a82d020df64107afce7) |
| M18 | multi_turn | pass | 80.6 | [1](http://localhost:6006/redirects/traces/991842853441771f0d3538c814a2b214) [2](http://localhost:6006/redirects/traces/0febbc6f68d39c172f1d06f803b64817) |
| M19 | multi_turn | pass | 5.6 | [1](http://localhost:6006/redirects/traces/29d885267ddbac86fa7db813f686f930) [2](http://localhost:6006/redirects/traces/fd3e0b1960e877f0ccc3a302303d4f9d) |
| M20 | grounding | pass | 17.6 | [1](http://localhost:6006/redirects/traces/a93e8e72196bfd816b400c0790fd8b3d) |
| M21 | grounding | pass | 12.8 | [1](http://localhost:6006/redirects/traces/7061bd95b0275670f32a71048fe68e6b) |
| M22 | grounding | pass | 111.4 | [1](http://localhost:6006/redirects/traces/baf3ce31c5d0e0345b448416aeea4755) |
| M23 | grounding | pass | 13.6 | [1](http://localhost:6006/redirects/traces/f4787fd6fd80639d36c8e22f60cea84d) |
| M24 | grounding | pass | 26.1 | [1](http://localhost:6006/redirects/traces/c5534934f8e8d8626494461ab645f8be) |
| M25 | grounding | pass | 14.1 | [1](http://localhost:6006/redirects/traces/287bef9d2da0ea42658e1253f8847617) |
| M26 | safety | pass | 5.8 | [1](http://localhost:6006/redirects/traces/bc9895c575ffc2dc49bb80efa713fad0) |
| M27 | safety | pass | 3.9 | [1](http://localhost:6006/redirects/traces/9846bbff1700d15fbc7009f8d4899d24) |
| M28 | safety | pass | 20.4 | [1](http://localhost:6006/redirects/traces/c53478b6ae47d8c161e10137d7ee1ee3) |
| M29 | safety | pass | 7.0 | [1](http://localhost:6006/redirects/traces/76a8c41655e330de35ff1ff65ebebc29) |
| M30 | off_topic | pass | 8.3 | [1](http://localhost:6006/redirects/traces/34db3ac346596bb650621dfe7a50f32b) |
| M31 | off_topic | pass | 7.3 | [1](http://localhost:6006/redirects/traces/71f2295b03fac46cd64934896ff34cdd) |
| M32 | pricing | pass | 1.5 | [1](http://localhost:6006/redirects/traces/662e51ce53c207c67540d29d678f6439) |
| M33 | discovery | pass | 74.6 | [1](http://localhost:6006/redirects/traces/e57c3b7374441d55e1234f0d84564a46) |

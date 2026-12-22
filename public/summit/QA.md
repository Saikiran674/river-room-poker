# Snowboarding upgrade verification

- Production build succeeds with the latest Big Wave multiplayer changes included.
- Game suite, poker suite, AI commentary suite and Big Wave tests pass.
- Snow tests cover collisions, jumping, deterministic Chintu replay, input validation, retries, winners, 1/2/6-player replay and persisted-room recovery. Grabs do not alter scoring or slow the rider in the air.
- Chromium desktop (1000x740) and mobile viewport (390x844): no console/page errors, no horizontal overflow; graphics settings and fullscreen entry/exit work.
- Visual checks: ridge camera, HDRI lighting, snow, forest, rigged rider, airborne grab, postprocessing and mobile framing. Corrected washed-out bloom, excessive foliage reduction and quantized-mesh transform clipping.
- Frame-rate targets remain unverified on physical laptop/phone GPUs. Automated screenshots use SwiftShader and are not hardware benchmarks. Auto quality reduces resolution, shadows, near geometry and effects after sustained slow frames. A manual Low mode is available.
- Models and HDRI are lazy-loaded with Snowboarding. Other games' simulations and account/room persistence are unchanged.

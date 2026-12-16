# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this directory is

This is the `test/` folder of a ROS 2 `ament_python` package named `midterm`. The package root is the parent directory (`..`), which holds `package.xml`, `setup.py`, `setup.cfg`, `resource/midterm` and the node sources in `../midterm/`. The git repository is rooted at the package root (`..`), not at `test/`.

Three standalone web pages that are unrelated to ROS also live here:
- `ai-career-app/index.html`: a career-planning app.
- `scientific-calculator/index.html`: a scientific calculator.
- `study-log/index.html`: a study journal with a Pomodoro timer. It has its own `study-log/CLAUDE.md`.

## ROS 2 package (`midterm`)

The package depends on `rclpy`, `std_msgs`, `geometry_msgs` and `sensor_msgs`. The `__pycache__` files are cpython-310, which suggests ROS 2 Humble on Ubuntu 22.04. Run ROS commands there, not in the Windows shell.

Commands, run from the workspace root (the folder that contains this package under `src/`, or the package's parent):

```bash
colcon build --packages-select midterm
source install/setup.bash
ros2 run midterm <executable>            # executable names are listed below
colcon test --packages-select midterm && colcon test-result --verbose
```

The linter tests call `main(argv=['.', 'test'])` or `main_with_errors(argv=[])`, so they lint the current directory. Run them from the package root (`..`):

```bash
python3 -m pytest test/test_flake8.py      # one test
python3 -m pytest test -m linter           # all linters
```

`test_copyright.py` is skipped on purpose (`@pytest.mark.skip`). The source files have no copyright headers.

### Nodes and topics

The executables are wired in `../setup.py` `entry_points`. Adding a node means adding a `name = midterm.<module>:main` line there and rebuilding. Module file names are case-sensitive (`Midterm3_ttc`).

| Executable | Module | Topic flow |
|---|---|---|
| `float_publisher` / `float_subscriber` | `midterm1_pub` / `midterm1_sub` | `Float32` on `/float_count`. The publisher adds 0.1 every 0.5 s. |
| `obstacle_pub` / `obstacle_sub` | `obstacle_pub` / `obstacle_sub` | `Float32` distance on `/dist_monitor` at 20 Hz. The subscriber logs each value and a 10-sample average. |
| `ttc_calc` | `Midterm3_ttc` | Meant to subscribe to `/dist_monitor` and publish `/approach_speed`, `/ttc` (Float32) and `/aev_state` (String). It uses an EMA with `ALPHA = 0.3`. |
| `ttc_alert` | `Midterm3_alert` | The file is empty. |

Known state: `Midterm3_ttc.py` is unfinished and will crash.
- It calls methods that don't exist (`self.dist_sub`, `self.pub_speed`, `self.pub_ttc`, `self.pub_aeb_state`). These should be `create_subscription` and `create_publisher`.
- It uses an undefined `get_speed()`, `d` and `self.prev`.
- It overwrites `self.pub` three times.

`Midterm3_alert.py` has no `main`, so `ttc_alert` fails at startup.

All nodes follow the same template: a `Node` subclass, then `main()` with `rclpy.init`, `spin`, `destroy_node` and `shutdown`. Several classes are still named `CounterPub`/`CounterSub` after being copied. flake8 and pep257 run as tests, so keep code PEP 8 and docstring clean. Some current files have trailing whitespace on blank lines and are missing docstrings, which would fail the linters.

## Web pages

Each page is a single self-contained HTML file with inline CSS and JS, written in Korean, with no build step. Open it in a browser to run it. Each page is also published as a claude.ai artifact. Republish changes with the artifacts tools instead of a local server.

- `ai-career-app/index.html`: state is in `localStorage` under the key `aicareer`. When it runs inside claude.ai it uses `window.claude.use('sample' | 'db' | 'user')` for AI web search of job postings. It also syncs per-user state to the artifact database at `data/users/<id>/state`. Values from search and the database are escaped with `esc()` and URLs are filtered with `url()` before rendering. Keep doing that.
- `scientific-calculator/index.html` is published at https://claude.ai/artifact/VzpUqD1gUF45j22YHhB2s9.
  - **Input:** stored as an array of token ids (`'sin('`, `'sq'`, `'nCr'`, `'vA'` and so on). The `DISP` map turns them into display text. DEL removes a whole token.
  - **Parser:** `calc()` is a recursive-descent parser with the precedence add → mul (including implicit multiplication) → unary → nCr/nPr → postfix (`² ³ ⁻¹ !`, `^(`, `ˣ√(`) → primary. Unary minus binds looser than postfix, so `-2² = -4`. Closing parentheses at the end are optional.
  - **Keys:** defined as data in the `TOP` and `BOT` arrays. `c`, `cs` and `ca` are the normal, SHIFT and ALPHA actions. A leading `#` means a command handled in `cmd()`; anything else is a token inserted with `ins()`.
  - **Persistence:** the vars, Ans, mode and history are saved in `localStorage` under `nx91-calc`, plus a `claude.hot` snapshot.
  - **Branding:** the calculator is styled after a Casio fx model but uses the made-up brand "NX-91". Don't add real Casio names or logos.

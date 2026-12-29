#!/usr/bin/env python3
"""src/ と vendor/ を 1 つの index.html にまとめる。"""
import pathlib
r = pathlib.Path(__file__).parent; rd = lambda p: (r / p).read_text(encoding="utf-8")
css = "\n".join(rd(p) for p in ("vendor/kg1-tokens.css", "vendor/kg1-bundle.css", "src/style.css"))
js = "\n".join(rd(p) for p in ("vendor/kg1-bundle.js", "src/engine.js", "src/scene.js", "src/ui.js"))
out = rd("src/index.tpl.html").replace("/*__CSS__*/", css).replace("/*__JS__*/", js)
(r / "index.html").write_text(out, encoding="utf-8"); print(len(out.encode()) // 1024, "KB")

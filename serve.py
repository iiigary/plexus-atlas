"""本地预览服务器：和 python3 -m http.server 一样，但让浏览器每次都重新验证文件，改完刷新就能看到。
用法：python3 serve.py [端口，默认 8765]"""
import functools
import http.server
import sys
from pathlib import Path


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
handler = functools.partial(NoCacheHandler, directory=str(Path(__file__).resolve().parent))
print(f'康复解剖图谱：http://localhost:{port}/index.html （Ctrl+C 停止）')


class Server(http.server.ThreadingHTTPServer):
    # 页面一次并发请求三十多个 ES 模块；默认监听队列只有 5，排不下的连接会被重置，页面就缺模块
    request_queue_size = 128


Server(('127.0.0.1', port), handler).serve_forever()

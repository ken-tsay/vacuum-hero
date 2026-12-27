"""Packs the whole game into one file that is easy to share: python3 tools/build.py"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (root / 'style.css').read_text() + '</style>')
html = re.sub(r'<script src="(js/\w+\.js)"></script>', lambda m: '<script>\n' + (root / m[1]).read_text() + '</script>', html)
assert 'src="js/' not in html
(root / 'Vacuum Hero.html').write_text(html)
print('Wrote Vacuum Hero.html,', len(html) // 1024, 'KB')

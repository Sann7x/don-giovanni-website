"""Write the menu as a spreadsheet (xlsx + csv) for Google Sheets. Usage: python3 -I make_sheet.py <menu.json> <out dir>
menu.json comes from menu.js (MENU and TAG)."""
import csv, html, json, os, re, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
d = json.load(open(sys.argv[1], encoding='utf-8')); OUT = sys.argv[2]
HEAD = ['Kategorie', 'Untergruppe (DE)', 'Untergruppe (EN)', 'Gericht', 'Beschreibung (DE)', 'Beschreibung (EN)', 'Preis', 'Hinweis']
plain = lambda t: html.unescape(re.sub(r'<[^>]+>', '', t or ''))
rows = []
for c in d['MENU']:
    for g in c['groups']:
        h = g.get('h') or ['', '']
        for it in g['items']:
            n, de, en, p = it[:4]; t = it[4] if len(it) > 4 else ''
            rows.append([plain(c['name']), h[0], h[1], plain(n), de, en, p, d['TAG'][t][0] if t else ''])
    if c.get('extras'):
        rows.append([plain(c['name']), '', '', '', plain(c['extras'][0]), plain(c['extras'][1]), '', ''])
with open(os.path.join(OUT, 'speisekarte.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    csv.writer(f).writerows([HEAD] + rows)
wb = Workbook(); ws = wb.active; ws.title = 'Speisekarte'
ws.append(HEAD)
for r in rows: ws.append(r)
for cell in ws[1]: cell.font = Font(bold=True, color='FFFFFF'); cell.fill = PatternFill('solid', fgColor='6F1D22')
for col, w in zip('ABCDEFGH', (16, 22, 22, 30, 60, 60, 9, 20)): ws.column_dimensions[col].width = w
for row in ws.iter_rows(min_row=2):
    for cell in row: cell.alignment = Alignment(wrap_text=True, vertical='top')
    row[6].number_format = '@'
ws.freeze_panes = 'A2'
h = wb.create_sheet('So geht es')
for line in ['So pflegen Sie die Speisekarte',
             '',
             'Jede Zeile im Blatt "Speisekarte" ist ein Gericht. Die Website zeigt die Gerichte in genau dieser Reihenfolge.',
             'Preis ändern: Zahl in der Spalte "Preis" überschreiben, z. B. 13,90.',
             'Neues Gericht: Zeile an der richtigen Stelle einfügen und alle Spalten ausfüllen.',
             'Gericht streichen: die ganze Zeile löschen.',
             'Kategorie: genau wie bisher schreiben (Antipasti, Insalate, Pizza, Pasta, Carne & Pesce, Dolci).',
             'Untergruppe: optional, z. B. "Klassiker". Leer lassen, wenn es keine gibt.',
             'Hinweis: leer, vegetarisch, Haus, scharf oder Marilùs Empfehlung.',
             'Zeile ohne Gericht: wird als Extras-Hinweis unter der Kategorie gezeigt (z. B. Extras je 2 €).',
             'Nach dem Speichern dauert es bis zu 5 Minuten, bis die Website die Änderung zeigt.',
             'Bitte die erste Zeile (Spaltennamen) und den Blattnamen nicht ändern.']:
    h.append([line])
h['A1'].font = Font(bold=True, size=14); h.column_dimensions['A'].width = 110
wb.save(os.path.join(OUT, 'speisekarte.xlsx'))
print(len(rows), 'rows', sum(1 for r in rows if r[3]), 'dishes')

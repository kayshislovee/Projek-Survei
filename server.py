"""
server.py — Backend Flask untuk Survei SMK × Kuliah
Ambil data dari Google Spreadsheet (public) lalu sajikan sebagai JSON API.

CARA PAKAI:
1. pip install flask flask-cors requests
2. Ganti SPREADSHEET_ID di bawah dengan ID spreadsheet kamu
3. python server.py
4. Buka http://localhost:5000
"""

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import requests
import os
from datetime import datetime

app = Flask(__name__, static_folder=".")
CORS(app)

# ============================================================
# KONFIGURASI — GANTI BAGIAN INI
# ============================================================

# Ambil dari URL spreadsheet kamu:
# https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit
SPREADSHEET_ID = "16minRvdtx61-Xf5MTuAKZPjRYFEyEYZU-a5mjcyuMAA"

# Nama sheet (tab) di spreadsheet, default "Sheet1"
SHEET_NAME = "Sheet1"

# Kolom mana yang berisi jawaban sejalur/tidak?
# Misal kolom B = index 1 (0-based), kolom C = index 2, dst.
KOLOM_JAWABAN = 4  # ganti sesuai posisi kolom jawaban di spreadsheet

# Nilai yang dianggap "Sejalur" (case-insensitive, partial match)
KATA_SEJALUR = ["sejalur", "ya", "iya", "yes"]

# ============================================================


def get_sheet_data():
    """
    Ambil data dari Google Spreadsheet via CSV export (tanpa API key).
    Spreadsheet harus di-share sebagai 'Anyone with the link can view'.
    """
    url = (
        f"https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}"
        f"/gviz/tq?tqx=out:csv&sheet={SHEET_NAME}"
    )
    try:
        resp = requests.get(url, timeout=10)
        resp.raise_for_status()
        return resp.text
    except requests.RequestException as e:
        raise RuntimeError(f"Gagal ambil data dari Spreadsheet: {e}")


def parse_csv(csv_text):
    """Parse CSV sederhana tanpa library tambahan."""
    import csv
    import io
    reader = csv.reader(io.StringIO(csv_text))
    rows = list(reader)
    return rows


def hitung_statistik(rows):
    """Hitung jumlah sejalur vs tidak sejalur."""
    sejalur = 0
    tidak = 0

    # Skip baris header (baris pertama)
    data_rows = rows[1:] if rows else []

    for row in data_rows:
        if len(row) <= KOLOM_JAWABAN:
            continue
        jawaban = row[KOLOM_JAWABAN].strip().lower()
        if any(kata in jawaban for kata in KATA_SEJALUR):
            sejalur += 1
        else:
            tidak += 1

    total = sejalur + tidak
    pct_sejalur = round((sejalur / total * 100), 1) if total > 0 else 0
    pct_tidak   = round((tidak / total * 100), 1)   if total > 0 else 0

    return {
        "sejalur": sejalur,
        "tidak":   tidak,
        "total":   total,
        "pct_sejalur": pct_sejalur,
        "pct_tidak":   pct_tidak,
        "updated": datetime.now().strftime("%d %b %Y, %H:%M"),
    }


# ============================================================
# ROUTES
# ============================================================

@app.route("/api/data")
def api_data():
    """Endpoint utama: kembalikan statistik survei sebagai JSON."""
    try:
        csv_text = get_sheet_data()
        rows = parse_csv(csv_text)
        stats = hitung_statistik(rows)
        return jsonify({"status": "ok", "data": stats})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route("/")
def index():
    return send_from_directory(".", "index.html")


@app.route("/static/<path:filename>")
def static_files(filename):
    return send_from_directory("static", filename)


# ============================================================
# JALANKAN SERVER
# ============================================================

if __name__ == "__main__":
    print("=" * 50)
    print("🚀 Server Survei SMK × Kuliah berjalan!")
    print("   Buka: http://localhost:5000")
    print("   API:  http://localhost:5000/api/data")
    print("=" * 50)
    app.run(debug=True, port=5000)
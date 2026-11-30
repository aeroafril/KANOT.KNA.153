"use client";

import React, { useState, useMemo } from "react";

interface CollationEntry {
  id: string;
  date: string;
  attendees: string;
  deedNumber: string;
  deedDate: string;
  letterNumber: string;
  letterDate: string;
  summary: string;
  notes: string;
}

interface TableRowItem {
  isNihil: boolean;
  dateLabel?: string;
  serialNum?: number;
  entry?: CollationEntry;
}

const months = [
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const initialEntries: CollationEntry[] = [
  {
    id: "1",
    date: "2026-11-10",
    attendees: "Rina Wijaya",
    deedNumber: "12/2026",
    deedDate: "2026-11-09",
    letterNumber: "012/DIR-AD/XI/2026",
    letterDate: "2026-11-08",
    summary: "Pencocokan salinan anggaran dasar perusahaan",
    notes: "Sesuai dengan aslinya",
  },
  {
    id: "2",
    date: "2026-11-14",
    attendees: "Hendra Kusuma",
    deedNumber: "15/2026",
    deedDate: "2026-11-12",
    letterNumber: "045/NOT/XI/2026",
    letterDate: "2026-11-11",
    summary: "Pencocokan surat kuasa khusus",
    notes: "",
  },
];

function formatIndonesianDate(dateStr: string) {
  if (!dateStr) return "-";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  const monthObj = months.find((m) => m.value === month);
  return `${day} ${monthObj ? monthObj.label : month} ${year}`;
}

export default function BukuCopieCollationneePage() {
  const [entries, setEntries] = useState<CollationEntry[]>(initialEntries);
  const [nihilList, setNihilList] = useState<{ month: string; year: string }[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showNihilModal, setShowNihilModal] = useState(false);

  const [date, setDate] = useState("");
  const [attendees, setAttendees] = useState("");
  const [deedNumber, setDeedNumber] = useState("");
  const [deedDate, setDeedDate] = useState("");
  const [letterNumber, setLetterNumber] = useState("");
  const [letterDate, setLetterDate] = useState("");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");

  const [nihilMonth, setNihilMonth] = useState("11");
  const [nihilYear, setNihilYear] = useState("2026");

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  const resetForm = () => {
    setShowForm(false);
    setEditMode(false);
    setEditingId(null);
    setDate("");
    setAttendees("");
    setDeedNumber("");
    setDeedDate("");
    setLetterNumber("");
    setLetterDate("");
    setSummary("");
    setNotes("");
  };

  const handleOpenAddForm = () => {
    resetForm();
    setDate(new Date().toISOString().split("T")[0]);
    setShowForm(true);
  };

  const handleEdit = (entry: CollationEntry) => {
    setEditMode(true);
    setEditingId(entry.id);
    setDate(entry.date);
    setAttendees(entry.attendees);
    setDeedNumber(entry.deedNumber);
    setDeedDate(entry.deedDate);
    setLetterNumber(entry.letterNumber);
    setLetterDate(entry.letterDate);
    setSummary(entry.summary);
    setNotes(entry.notes);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !attendees || !summary) return;

    if (editMode && editingId) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                date,
                attendees,
                deedNumber,
                deedDate,
                letterNumber,
                letterDate,
                summary,
                notes,
              }
            : item
        )
      );
    } else {
      const newEntry: CollationEntry = {
        id: Date.now().toString(),
        date,
        attendees,
        deedNumber,
        deedDate,
        letterNumber,
        letterDate,
        summary,
        notes,
      };
      setEntries((prev) => [newEntry, ...prev]);
    }
    resetForm();
  };

  const handleSaveNihil = (e: React.FormEvent) => {
    e.preventDefault();
    const exists = nihilList.some(
      (n) => n.month === nihilMonth && n.year === nihilYear
    );
    if (!exists) {
      setNihilList((prev) => [...prev, { month: nihilMonth, year: nihilYear }]);
    }
    setShowNihilModal(false);
  };

  const handleDownloadPDF = () => {
    alert("Mengunduh Buku Copie Collationnee format PDF...");
  };

  const handleDownloadExcel = () => {
    alert("Mengunduh Buku Copie Collationnee format Excel...");
  };

  const rows: TableRowItem[] = useMemo(() => {
    const filteredEntries = entries.filter((item) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchAttendees = item.attendees.toLowerCase().includes(q);
        const matchSummary = item.summary.toLowerCase().includes(q);
        const matchDeed = item.deedNumber.toLowerCase().includes(q);
        const matchLetter = item.letterNumber.toLowerCase().includes(q);
        const matchNotes = item.notes.toLowerCase().includes(q);
        if (
          !matchAttendees &&
          !matchSummary &&
          !matchDeed &&
          !matchLetter &&
          !matchNotes
        ) {
          return false;
        }
      }
      if (item.date) {
        const [y, m] = item.date.split("-");
        if (filterMonth && m !== filterMonth) return false;
        if (filterYear && y !== filterYear) return false;
      }
      return true;
    });

    const combined: TableRowItem[] = [];
    let counter = 1;

    filteredEntries.forEach((entry) => {
      combined.push({
        isNihil: false,
        serialNum: counter++,
        entry,
      });
    });

    nihilList.forEach((n) => {
      if (filterMonth && n.month !== filterMonth) return;
      if (filterYear && n.year !== filterYear) return;
      const monthLabel = months.find((m) => m.value === n.month)?.label || n.month;
      combined.push({
        isNihil: true,
        dateLabel: `${monthLabel} ${n.year}`,
      });
    });

    return combined;
  }, [entries, nihilList, searchQuery, filterMonth, filterYear]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-blue-900">
              Buku Copie Collationnee
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Daftar pencocokan salinan dokumen dengan surat pengantar dan naskah akta dinas.
            </p>
          </div>
        </div>

        {showForm && (
          <div className="border border-slate-300 bg-slate-50 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-bold text-blue-900 mb-5">
              {editMode
                ? "Edit Data Copie Collationnee"
                : "Pencatatan Copie Collationnee Baru"}
            </h3>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tanggal Pencatatan / Collation
                </label>
                <input
                  type="date"
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Penghadap
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama penghadap..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                />
              </div>

              <div className="border border-slate-200 p-4 rounded-lg bg-white">
                <span className="text-sm font-bold text-blue-900 block mb-3">
                  Dokumen Akta
                </span>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nomor Akta
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: 12/2026"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      value={deedNumber}
                      onChange={(e) => setDeedNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Tanggal Akta
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      value={deedDate}
                      onChange={(e) => setDeedDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 p-4 rounded-lg bg-white">
                <span className="text-sm font-bold text-green-600 block mb-3">
                  Dokumen Surat
                </span>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nomor Surat
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: 012/DIR-AD/VII/2026"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      value={letterNumber}
                      onChange={(e) => setLetterNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Tanggal Surat
                    </label>
                    <input
                      type="date"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      value={letterDate}
                      onChange={(e) => setLetterDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Isi Ringkas
                </label>
                <input
                  type="text"
                  required
                  placeholder="Rangkuman isi dokumen..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Keterangan Tambahan
                </label>
                <input
                  type="text"
                  placeholder="Catatan kecil..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                >
                  {editMode ? "Simpan Perubahan" : "Simpan Copie Collationnee"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-slate-500 hover:bg-slate-600 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        {!showForm && (
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-5">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleOpenAddForm}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors shadow-xs cursor-pointer"
              >
                + Tambah Copie Collationnee
              </button>
              <button
                onClick={() => setShowNihilModal(true)}
                className="bg-yellow-500 hover:bg-yellow-600 text-white font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors shadow-xs cursor-pointer"
              >
                Nihil
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Cari collation..."
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 w-full sm:w-52 focus:outline-none focus:ring-2 focus:ring-blue-600"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <select
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
              >
                <option value="">Semua Bulan</option>
                {months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
              >
                <option value="">Semua Tahun</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>

              {(searchQuery || filterMonth || filterYear) && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setFilterMonth("");
                    setFilterYear("");
                  }}
                  className="bg-slate-500 hover:bg-slate-600 text-white font-semibold px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer"
                >
                  Reset
                </button>
              )}

              <div className="hidden sm:block w-px h-6 bg-slate-300 mx-1"></div>

              <button
                onClick={handleDownloadPDF}
                className="bg-red-500 hover:bg-red-600 text-white font-semibold px-3.5 py-2 rounded-lg text-sm transition-colors cursor-pointer"
                title="Unduh format PDF"
              >
                PDF
              </button>

              <button
                onClick={handleDownloadExcel}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold px-3.5 py-2 rounded-lg text-sm transition-colors cursor-pointer"
                title="Unduh format Excel"
              >
                Excel
              </button>
            </div>
          </div>
        )}

        {!showForm && (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse min-w-[1100px] text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
                  <th
                    rowSpan={2}
                    className="border border-slate-300 px-3 py-2.5 w-14 text-center"
                  >
                    No
                  </th>
                  <th
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2 text-center bg-blue-50/60 text-blue-900"
                  >
                    Akta
                  </th>
                  <th
                    colSpan={2}
                    className="border border-slate-300 px-3 py-2 text-center bg-green-50/60 text-green-800"
                  >
                    Surat
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-300 px-3 py-2.5 text-left"
                  >
                    Isi Ringkas
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-300 px-3 py-2.5 text-left"
                  >
                    Penghadap
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-300 px-3 py-2.5 text-left"
                  >
                    Keterangan
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-300 px-3 py-2.5 w-28 text-center"
                  >
                    Aksi
                  </th>
                </tr>
                <tr className="bg-slate-50 text-slate-700 text-xs font-bold">
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Nomor
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Tanggal
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Nomor
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Tanggal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((row, idx) => {
                  if (row.isNihil) {
                    return (
                      <tr
                        key={`nihil-${idx}`}
                        className="bg-neutral-50 hover:bg-neutral-100/70"
                      >
                        <td className="border border-slate-200 px-3 py-3 text-center text-slate-400">
                          ---
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-slate-400">
                          ---
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-red-500 font-bold whitespace-nowrap">
                          {row.dateLabel}
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-slate-400">
                          ---
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-slate-400">
                          ---
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-red-500 font-bold tracking-[0.2em] text-center">
                          N I H I L
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-slate-400 text-center">
                          ------------------------------------------------------
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-slate-400">
                          ---
                        </td>
                        <td className="border border-slate-200 px-3 py-3 text-slate-400 text-center">
                          -
                        </td>
                      </tr>
                    );
                  }

                  const e = row.entry!;
                  return (
                    <tr
                      key={e.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="border border-slate-200 px-3 py-3 font-bold text-slate-500 text-center">
                        {row.serialNum}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 font-semibold text-slate-700 whitespace-nowrap">
                        {e.deedNumber || "-"}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 text-slate-600 whitespace-nowrap">
                        {formatIndonesianDate(e.deedDate)}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 font-semibold text-slate-700 whitespace-nowrap">
                        {e.letterNumber || "-"}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 text-slate-600 whitespace-nowrap">
                        {formatIndonesianDate(e.letterDate)}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 text-slate-800">
                        {e.summary}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 font-semibold text-blue-900">
                        {e.attendees}
                      </td>
                      <td className="border border-slate-200 px-3 py-3 italic text-slate-500">
                        {e.notes || "-"}
                      </td>
                      <td className="border border-slate-200 px-3 py-3">
                        <div className="flex gap-1.5 justify-center">
                          <button
                            onClick={() => handleEdit(e)}
                            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(e.id)}
                            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="border border-slate-200 text-center py-10 text-slate-500"
                    >
                      Belum ada data Copie Collationnee yang sesuai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {showNihilModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl border border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-900">
                Registrasi NIHIL Bulanan
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Catat bulan kosong (tidak ada klient) secara resmi untuk laporan bulanan.
              </p>

              <form onSubmit={handleSaveNihil}>
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Pilih Bulan
                    </label>
                    <select
                      value={nihilMonth}
                      onChange={(e) => setNihilMonth(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    >
                      {months.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Pilih Tahun
                    </label>
                    <select
                      value={nihilYear}
                      onChange={(e) => setNihilYear(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    >
                      <option value="2026">2026</option>
                      <option value="2025">2025</option>
                      <option value="2024">2024</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNihilModal(false)}
                    className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-yellow-500 hover:bg-yellow-600 text-white transition-colors cursor-pointer"
                  >
                    Simpan NIHIL
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
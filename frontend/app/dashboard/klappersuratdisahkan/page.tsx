import KlapperIndex from "@/components/KlapperIndex";

export default function KlapperLegalisasiPage() {
  return (
    <KlapperIndex
      config={{
        jenis: "legalisasi",
        pk: "id_klapper_legalisasi",
        judul: "Klapper Buku Daftar Surat di Bawah Tangan yang Disahkan",
        deskripsi:
          "Klapper alfabetis indeks nama penghadap / yang diwakili berdasarkan daftar surat disahkan (legalisasi).",
        kolom: [
          { key: "nama_penghadap", label: "Nama Penghadap / Yang Diwakili" },
          { key: "sifat_legalisasi", label: "Sifat Surat" },
          { key: "tanggal_legalisasi", label: "Tanggal Pengesahan", tipe: "tanggal" },
          { key: "nomor_legalisasi", label: "Nomor Pengesahan" },
        ],
        exportSlug: "klapper-legalisasi",
        sumberHref: "/dashboard/suratdisahkan",
        sumberLabel: "Buka Buku Surat Disahkan →",
        sumberCatatan:
          "Klapper terisi otomatis saat data dicatat di Buku Surat Disahkan. Halaman ini hanya untuk melihat dan mencari indeks.",
      }}
    />
  );
}

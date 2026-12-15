import KlapperIndex from "@/components/KlapperIndex";

export default function KlapperDaftarAkta() {
  return (
    <KlapperIndex
      config={{
        jenis: "akta",
        pk: "id_klapper_akta",
        judul: "Klapper Buku Daftar Akta",
        deskripsi:
          "Klapper alfabetis indeks nama penghadap berdasarkan buku daftar akta (reportorium).",
        kolom: [
          { key: "nama_penghadap", label: "Nama Penghadap" },
          { key: "sifat_akta", label: "Sifat Akta" },
          { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal" },
          { key: "nomor_akta", label: "Nomor Akta" },
        ],
        exportSlug: "klapper-akta",
        sumberHref: "/dashboard/daftarakta",
        sumberLabel: "Buka Buku Daftar Akta →",
        sumberCatatan:
          "Klapper terisi otomatis saat akta dicatat di Buku Daftar Akta. Halaman ini hanya untuk melihat dan mencari indeks.",
      }}
    />
  );
}

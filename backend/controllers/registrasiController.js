const db = require('../config/db');
const Registrasi = require('../models/Registrasi');
const BukuTamu = require('../models/BukuTamu');
const AuditService = require('../services/auditService');
const RekapService = require('../services/rekapService');
const AppError = require('../utils/AppError');
const {ok, created, paginated, metaHalaman} = require('../utils/response');

const ambilBaris = async (cfg, id) => {
    const baris = await Registrasi.cariById(cfg, id);
    if(!baris){
        throw new AppError('Data registrasi tidak ditemukan', 404);
    }
    return baris;
};

const pastikanKunjungan = async (idBukuTamu) => {
    if(idBukuTamu && !(await BukuTamu.cariById(idBukuTamu))){
        throw new AppError('Data kunjungan tidak ditemukan', 404);
    }
};

const tanggalDasar = (nilai) => String(nilai).slice(0, 10);

// Hapus penanda NIHIL pada bulan yang kini berisi data.
const batalkanNihil = async (req, cfg, bulan, tahun, alasan, client) => {
    const nihilLama = await Registrasi.cariNihil(cfg, bulan, tahun, client);
    if (!nihilLama) return false;
    await Registrasi.hapus(cfg, nihilLama[cfg.pk], client);
    await AuditService.catat({
        ...AuditService.dariRequest(req),
        aksi: 'HAPUS',
        tabel: cfg.tabel,
        idRecord: nihilLama[cfg.pk],
        dataLama: nihilLama,
        dataBaru: { alasan }
    }, client);
    return true;
};

const pastikanNomorBebas = async (cfg, nomor, bulan, tahun, kecualiId, client) => {
    if (await Registrasi.nomorTerpakai(cfg, nomor, bulan, tahun, kecualiId, client)) {
        throw new AppError(`Nomor ${nomor} sudah dipakai pada ${RekapService.namaPeriode(bulan, tahun)}`, 409);
    }
};

class RegistrasiController{
    static async daftar(req, res){
        const {page, limit, q, tahun, status} = req.query;
        const {baris, total} = await Registrasi.daftar(req.registrasi, {q, tahun, status, limit, offset: (page - 1) * limit});
        paginated(res, baris, metaHalaman(page, limit, total));
    }

    static async detail(req, res){
        ok(res, await ambilBaris(req.registrasi, req.params.id));
    }

    static async nihil(req, res){
        const cfg = req.registrasi;
        const { bulan, tahun } = req.body;

        if (RekapService.belumBerjalan(bulan, tahun)) {
            throw new AppError('Periode yang belum berjalan tidak dapat ditandai NIHIL', 400);
        }

        const baris = await db.transaction(async (client) => {
            await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${cfg.tabel}:${tahun}-${bulan}`]);

            const jumlah = await Registrasi.hitungData(cfg, bulan, tahun, client);
            if (jumlah > 0) {
                throw new AppError(
                    `${RekapService.namaPeriode(bulan, tahun)} sudah memiliki ${jumlah} data, tidak dapat ditandai NIHIL`,
                    409
                );
            }
            if (await Registrasi.cariNihil(cfg, bulan, tahun, client)) {
                throw new AppError(`${RekapService.namaPeriode(bulan, tahun)} sudah ditandai NIHIL`, 409);
            }

            const nihil = await Registrasi.buat(cfg, {
                nihil: true,
                [cfg.tanggal]: `${tahun}-${String(bulan).padStart(2, '0')}-01`
            }, client);
            await AuditService.catat({
                ...AuditService.dariRequest(req),
                aksi: 'NIHIL',
                tabel: cfg.tabel,
                idRecord: nihil[cfg.pk],
                dataBaru: { bulan, tahun, nihil: true }
            }, client);
            return nihil;
        });
        created(res, baris, 'Periode ditandai NIHIL');
    }

    static async tambah(req, res){
        const cfg = req.registrasi;
        if (req.body.nihil === true) {
            throw new AppError('Gunakan fitur NIHIL untuk menandai periode tanpa data', 400);
        }
        await pastikanKunjungan(req.body.id_buku_tamu);

        const baru = await db.transaction(async (client) => {
            const data = { ...req.body };
            const { bulan, tahun } = RekapService.periodeDariTanggal(tanggalDasar(data[cfg.tanggal]));

            await batalkanNihil(req, cfg, bulan, tahun, 'Status NIHIL dibatalkan karena ada data baru pada periode ini', client);
            if (data[cfg.nomor] === undefined) {
                data[cfg.nomor] = String(await Registrasi.nomorBerikut(cfg, bulan, tahun, client));
            } else {
                await pastikanNomorBebas(cfg, data[cfg.nomor], bulan, tahun, null, client);
            }

            const baris = await Registrasi.buat(cfg, data, client);
            await AuditService.catat({
                ...AuditService.dariRequest(req),
                aksi: 'TAMBAH',
                tabel: cfg.tabel,
                idRecord: baris[cfg.pk],
                dataBaru: baris
            }, client);
            return baris;
        });
        created(res, baru, 'Data registrasi berhasil ditambahkan');
    }

    static async ubah(req, res){
        const cfg = req.registrasi;
        const lama = await ambilBaris(cfg, req.params.id);
        if (lama.nihil) {
            throw new AppError('Baris NIHIL tidak dapat diubah. Hapus lalu catat data yang sebenarnya', 400);
        }
        await pastikanKunjungan(req.body.id_buku_tamu);

        const hasil = await db.transaction(async (client) => {
            const nomorBaru = req.body[cfg.nomor] ?? lama[cfg.nomor];
            const tanggalBaru = tanggalDasar(req.body[cfg.tanggal] ?? lama[cfg.tanggal]);
            const { bulan, tahun } = RekapService.periodeDariTanggal(tanggalBaru);
            const periodeLama = RekapService.periodeDariTanggal(tanggalDasar(lama[cfg.tanggal]));

            if (bulan !== periodeLama.bulan || tahun !== periodeLama.tahun) {
                await batalkanNihil(req, cfg, bulan, tahun, 'Status NIHIL dibatalkan karena ada data yang dipindahkan ke periode ini', client);
            }
            if (nomorBaru) {
                await pastikanNomorBebas(cfg, nomorBaru, bulan, tahun, lama[cfg.pk], client);
            }

            const baru = await Registrasi.ubah(cfg, lama[cfg.pk], req.body, client);
            if(!baru){
                throw new AppError('Data registrasi tidak ditemukan', 404);
            }
            await AuditService.catat({
                ...AuditService.dariRequest(req),
                aksi: 'UBAH',
                tabel: cfg.tabel,
                idRecord: lama[cfg.pk],
                ...AuditService.selisih(lama, baru, Object.keys(req.body))
            }, client);
            return baru;
        });

        ok(res, hasil, 'Data registrasi diperbarui');
    }

    static async hapus(req, res){
        const cfg = req.registrasi;
        const lama = await ambilBaris(cfg, req.params.id);

        await db.transaction(async (client) => {
            await Registrasi.hapus(cfg, lama[cfg.pk], client);
            await AuditService.catat({
                ...AuditService.dariRequest(req),
                aksi: 'HAPUS',
                tabel: cfg.tabel,
                idRecord: lama[cfg.pk],
                dataLama: lama
            }, client);
        });
        ok(res, null, 'Data registrasi dihapus');
    }
}

module.exports = RegistrasiController;
const env = require('../config/env');
const Profil = require('../models/Profil');
const AuditService = require('../services/auditService');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');
const { buatToken } = require('../utils/jwt');
const { cocokPassword, hashPassword } = require('../utils/crypto');
const db = require('../config/db');

const buatInisial = (nama) =>
    nama
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((kata) => kata[0].toUpperCase())
        .join('');

class AuthController {
    static async login(req, res) {
        const { username, password } = req.body;

        const akun = await Profil.cariUntukLogin(username);
        const cocok = await cocokPassword(password, akun ? akun.password : null);

        if (!akun || !cocok) {
        await AuditService.catat({
            idProfil: akun ? akun.id_profil : null,
            namaPengguna: username,
            aksi: 'LOGIN_GAGAL',
            tabel: 'profil',
            ip: req.ip
        });
        throw new AppError('Username atau password salah', 401);
        }

        if (akun.status !== 'aktif') {
        await AuditService.catat({
            idProfil: akun.id_profil,
            namaPengguna: akun.nama,
            aksi: 'LOGIN_GAGAL',
            tabel: 'profil',
            dataBaru: { alasan: 'akun nonaktif' },
            ip: req.ip
        });
        throw new AppError('Akun Anda dinonaktifkan, hubungi Notaris', 403);
        }

        await Profil.catatAktif(akun.id_profil);

        const token = buatToken({ sub: String(akun.id_profil), peran: akun.peran });

        await AuditService.catat({
        idProfil: akun.id_profil,
        namaPengguna: akun.nama,
        aksi: 'LOGIN',
        tabel: 'profil',
        idRecord: akun.id_profil,
        ip: req.ip
        });

        ok(
        res,
        {
            token,
            tipe: 'Bearer',
            kedaluwarsa: env.jwt.expiresIn,
            user: {
            id_profil: akun.id_profil,
            username: akun.username,
            nama: akun.nama,
            peran: akun.peran,
            inisial: akun.inisial,
            izin: akun.izin
            }
        },
        'Login berhasil'
        );
    }

    static async ubahProfil(req, res) {
        const { nama, username, password_lama: passwordLama } = req.body;
        const lama = req.user;
        const perubahan = {};

        if (nama !== undefined && nama !== lama.nama) {
            perubahan.nama = nama;
            // Inisial ikut diperbarui hanya jika sebelumnya otomatis dari nama.
            if (!lama.inisial || lama.inisial === buatInisial(lama.nama)) {
                perubahan.inisial = buatInisial(nama);
            }
        }

        if (username !== undefined && username !== lama.username) {
            const hash = await Profil.ambilHashPassword(lama.id_profil);
            if (!passwordLama || !(await cocokPassword(passwordLama, hash))) {
                throw new AppError('Kata sandi saat ini salah', 403);
            }
            const dipakai = await Profil.cariByUsername(username);
            if (dipakai && dipakai.id_profil !== lama.id_profil) {
                throw new AppError('Username sudah dipakai akun lain', 409);
            }
            perubahan.username = username;
        }

        if (Object.keys(perubahan).length === 0) {
            return ok(res, lama, 'Tidak ada perubahan');
        }

        const baru = await db.transaction(async (client) => {
            const hasil = await Profil.ubahProfil(lama.id_profil, perubahan, client);
            await AuditService.catat({
                ...AuditService.dariRequest(req),
                aksi: 'UBAH_PROFIL',
                tabel: 'profil',
                idRecord: lama.id_profil,
                dataLama: { nama: lama.nama, username: lama.username },
                dataBaru: { nama: hasil.nama, username: hasil.username }
            }, client);
            return hasil;
        });
        ok(res, baru, 'Profil berhasil diperbarui');
    }

    static async ubahPassword(req, res) {
        const { password_lama: passwordLama, password_baru: passwordBaru } = req.body;
        const hash = await Profil.ambilHashPassword(req.user.id_profil);
        if (!(await cocokPassword(passwordLama, hash))) {
            throw new AppError('Kata sandi saat ini salah', 403);
        }

        const passwordHash = await hashPassword(passwordBaru);
        await db.transaction(async (client) => {
            await Profil.ubahPassword(req.user.id_profil, passwordHash, client);
            await AuditService.catat({
                ...AuditService.dariRequest(req),
                aksi: 'UBAH_PASSWORD',
                tabel: 'profil',
                idRecord: req.user.id_profil
            }, client);
        });
        ok(res, null, 'Kata sandi berhasil diubah. Silakan masuk kembali');
    }

    static async me(req, res) {
        ok(res, req.user);
    }

    static async logout(req, res) {
        await Profil.setOffline(req.user.id_profil);
        await AuditService.catat({
        ...AuditService.dariRequest(req),
        aksi: 'LOGOUT',
        tabel: 'profil',
        idRecord: req.user.id_profil
        });
        ok(res, null, 'Logout berhasil');
    }
}

module.exports = AuthController;
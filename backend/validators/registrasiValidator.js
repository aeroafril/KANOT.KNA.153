const { z } = require('zod');
const U = require('./umum');
const AppError = require('../utils/AppError');
const { REGISTRASI } = require('../config/bukuConfig');
const { periode } = require('./reportoriumValidator');

const SKEMA = Object.fromEntries(
  Object.entries(REGISTRASI).map(([jenis, cfg]) => [jenis, U.bangunSkemaBuku(cfg)])
);

const cekJenis = (req, res, next) => {
  const cfg = REGISTRASI[req.params.jenis];
  if (!cfg) {
    throw new AppError('Jenis registrasi tidak dikenal', 404);
  }
  req.registrasi = cfg;
  next();
};

const validateRegistrasi = (mode) => (req, res, next) => {
  const hasil = SKEMA[req.params.jenis][mode].parse(req.body ?? {});
  req.body = Object.fromEntries(Object.entries(hasil).filter(([, nilai]) => nilai !== undefined));
  next();
};

const daftar = z.object({
  ...U.halaman,
  q: z.string().trim().max(150).optional(),
  tahun: U.opsional(U.idAngka('tahun').refine((n) => n >= 1900 && n <= 2200, 'tahun tidak valid')),
  status: z.string().trim().max(50).optional()
});

const paramJenisId = z.object({ jenis: z.string(), id: U.idAngka('ID') });

module.exports = { cekJenis, validateRegistrasi, daftar, paramJenisId, nihil: periode };
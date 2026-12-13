const {z} = require('zod');

// Bulan dan tahun harus dikirim berpasangan (atau tidak sama sekali).
const ringkasan = z.object({
    bulan: z.coerce.number().int().min(1).max(12).optional(),
    tahun: z.coerce.number().int().min(2000).max(2100).optional()
}).refine((q) => (q.bulan === undefined) === (q.tahun === undefined), 'Bulan dan tahun harus diisi bersamaan');

module.exports = { ringkasan };

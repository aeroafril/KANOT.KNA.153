require('dotenv').config({ quiet: true });

const ambil = (nama) => {
    const kandidat = [nama, nama.replace(/-/g, '_'), nama.replace(/_/g, '-')];
    for (const kunci of kandidat) {
        if (process.env[kunci] !== undefined) {
        return process.env[kunci];
        }
    }
    return undefined;
};

const adaIsi = (nilai) => nilai !== undefined && nilai !== '';

const urlDatabase = ambil('DATABASE_URL');
const kunciDatabase = ['DB-USER', 'DB-HOST', 'DB-NAME', 'DB-PASSWORD'];
const kunciRahasia = ['JWT_SECRET', 'ENCRYPTION_KEY', 'HMAC_KEY'];

const hilangDatabase = adaIsi(urlDatabase) ? [] : kunciDatabase.filter((k) => !adaIsi(ambil(k)));
const hilangRahasia = kunciRahasia.filter((k) => !adaIsi(ambil(k)));
const hilang = [...hilangDatabase, ...hilangRahasia];

if (hilang.length > 0) {
    const petunjuk =
        hilangRahasia.length > 0
        ? `\nBuat nilai acak dengan: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
        : '';
    throw new Error(`Variabel .env belum diisi: ${hilang.join(', ')}${petunjuk}`);
}

const portDatabase = adaIsi(ambil('DB-PORT')) ? Number(ambil('DB-PORT')) : 5432;
if (!Number.isInteger(portDatabase) || portDatabase < 1 || portDatabase > 65535) {
    throw new Error('DB-PORT harus berupa angka port yang valid (contoh: 5432)');
}

if (ambil('JWT_SECRET').length < 32) {
    throw new Error('JWT_SECRET minimal 32 karakter');
}

if (ambil('HMAC_KEY').length < 32) {
    throw new Error('HMAC_KEY minimal 32 karakter');
}

if (!/^[0-9a-fA-F]{64}$/.test(ambil('ENCRYPTION_KEY'))) {
    throw new Error('ENCRYPTION_KEY harus 64 karakter heksadesimal (32 byte)');
}

const trustProxyMentah = ambil('TRUST_PROXY');
const trustProxy = adaIsi(trustProxyMentah) ? Number(trustProxyMentah) : null;
if (trustProxy !== null && (!Number.isInteger(trustProxy) || trustProxy < 0 || trustProxy > 10)) {
    throw new Error('TRUST_PROXY harus bilangan bulat 0-10 (jumlah proxy di depan backend)');
}

module.exports = {
    ambil,
    trustProxy,
    nodeEnv: ambil('NODE_ENV') || 'development',
    port: Number(ambil('PORT')) || 5000,
    corsOrigin: ambil('CORS_ORIGIN') || 'http://localhost:3000',
    db: {
        koneksi: adaIsi(urlDatabase)
        ? { connectionString: urlDatabase }
        : {
            user: ambil('DB-USER'),
            host: ambil('DB-HOST'),
            database: ambil('DB-NAME'),
            password: ambil('DB-PASSWORD'),
            port: portDatabase
            },
        ssl: ambil('DB-SSL') === 'true'
    },
    jwt: {
        secret: ambil('JWT_SECRET'),
        expiresIn: ambil('JWT_EXPIRES_IN') || '8h'
    },
    encryptionKey: ambil('ENCRYPTION_KEY'),
    hmacKey: ambil('HMAC_KEY')
};
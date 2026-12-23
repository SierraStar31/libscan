// Dimuat paling awal oleh berkas uji sebelum modul aplikasi diimpor.
// Nilai uji; koneksi database tidak dibuka oleh uji tingkat service.
process.env.DATABASE_URL ??=
  "postgresql://test:test@localhost:5432/test?schema=public";
process.env.JWT_SECRET ??= "test-only-secret-minimal-32-characters";
process.env.APP_TIMEZONE ??= "Asia/Makassar";
process.env.ALLOWED_EMAIL_DOMAIN ??= "students.universitasmulia.ac.id";

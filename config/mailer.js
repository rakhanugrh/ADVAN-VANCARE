const nodemailer = require('nodemailer');
const advanLogoBase64 = require('./advanLogoBase64');

const LOGO_ATTACHMENT = [
  {
    filename: 'advan-header.png',
    content: Buffer.from(advanLogoBase64, 'base64'),
    cid: 'advanLogo'
  }
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isValidEmailAddress(value) {
  if (typeof value !== 'string' || value.length > 254 || /[\r\n]/.test(value)) {
    return false;
  }

  const email = value.trim();
  const parts = email.split('@');
  if (parts.length !== 2) return false;

  const [localPart, domain] = parts;
  if (localPart.length > 64 ||
      !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(localPart) ||
      localPart.startsWith('.') ||
      localPart.endsWith('.') ||
      localPart.includes('..')) {
    return false;
  }

  const labels = domain.split('.');
  return domain.length <= 253 &&
    labels.length >= 2 &&
    labels[labels.length - 1].length >= 2 &&
    labels.every(label =>
      label.length >= 1 &&
      label.length <= 63 &&
      /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label)
    );
}

function sanitizeHeaderValue(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Buat transporter Nodemailer untuk Gmail SMTP
 */
function createTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  const isConfigured =
    user &&
    pass &&
    !user.includes('your_email') &&
    !pass.includes('your_16_digit');

  if (!isConfigured) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: user,
      pass: pass
    }
  });
}

/**
 * Format tanggal ke format lokal Indonesia
 */
function formatDateIndo(dateStr) {
  try {
    const d = dateStr ? new Date(dateStr) : new Date();
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateStr;
  }
}

/**
 * Kirim email konfirmasi tanda terima klaim ke pelanggan
 * @param {Object} claim - Data klaim
 */
async function sendClaimReceivedEmail(claim) {
  if (!claim || !isValidEmailAddress(claim.customer_email)) {
    return { success: false, error: 'Alamat email pelanggan tidak valid.' };
  }

  const customerEmail = claim.customer_email.trim().toLowerCase();
  const customerName = escapeHtml(claim.customer_name);
  const ticketNumber = escapeHtml(claim.ticket_number);
  const mainDealerName = escapeHtml(claim.main_dealer_name || claim.nama_md || '-');
  const mainDealerAddress = escapeHtml(claim.main_dealer_address || claim.alamat_md || '-');
  const productName = escapeHtml(claim.product_name);
  const serialNumber = escapeHtml(claim.serial_number);
  const purchaseDate = escapeHtml(claim.purchase_date || '-');
  const issueDescription = escapeHtml(claim.issue_description).replace(/\r?\n/g, '<br>');
  const transporter = createTransporter();
  const fromName = process.env.EMAIL_FROM_NAME || 'VANCARE Advan Customer Care';
  const fromAddress = process.env.EMAIL_USER || 'no-reply@vancare.advan.id';

  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; color: #333; }
      .container { max-width: 600px; background: #ffffff; margin: 0 auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); }
      .header { background: linear-gradient(135deg, #070e24 0%, #0c1736 60%, #e6007e 100%); padding: 30px 25px; text-align: center; color: #fff; }
      .header h1 { margin: 0 0 8px 0; font-size: 26px; letter-spacing: 1px; }
      .header p { margin: 0; font-size: 14px; opacity: 0.9; }
      .badge-ticket { display: inline-block; background-color: #e6007e; color: white; padding: 6px 18px; border-radius: 20px; font-weight: bold; font-size: 14px; margin-top: 12px; box-shadow: 0 4px 12px rgba(230,0,126,0.3); }
      .content { padding: 30px 25px; line-height: 1.6; }
      .info-box { background-color: #fdf2f8; border-left: 4px solid #e6007e; padding: 15px; border-radius: 6px; margin: 20px 0; font-size: 14px; }
      .table-data { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
      .table-data td { padding: 10px; border-bottom: 1px solid #edf2f7; }
      .table-data td.label { font-weight: 600; width: 38%; color: #475569; }
      .footer { background: #070e24; color: #94a3b8; text-align: center; padding: 20px; font-size: 12px; line-height: 1.5; }
      .footer a { color: #e6007e; text-decoration: none; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <div style="text-align: center; margin-bottom: 12px;">
          <img src="cid:advanLogo" alt="ADVAN" style="height: 48px; max-width: 180px; width: auto; object-fit: contain; display: inline-block;">
          <div style="font-size: 22px; font-weight: 900; letter-spacing: 2px; color: #ffffff; margin-top: 4px;">
            VAN<span style="color: #e6007e;">CARE</span>
          </div>
        </div>
        <h1 style="margin: 0 0 6px 0; font-size: 20px; font-weight: 700; color: #ffffff;">PENERIMAAN TIKET KLAIM GARANSI</h1>
        <p style="margin: 0; font-size: 13px; opacity: 0.9; color: #cbd5e1;">Pusat Layanan Garansi & Perbaikan Resmi</p>
        <div class="badge-ticket">No. Tiket: ${ticketNumber}</div>
      </div>
      <div class="content">
        <p>Halo <strong>${customerName}</strong>,</p>
        <p>Terima kasih telah mengajukan klaim garansi produk Advan Anda. Permohonan klaim Anda telah berhasil kami terima dan saat ini sedang dalam proses review oleh tim teknisi spesialis VANCARE.</p>
        
        <div class="info-box">
          <strong>Detail Tiket Klaim Garansi:</strong>
          <table class="table-data">
            <tr><td class="label">Nomor Tiket</td><td><strong>${ticketNumber}</strong></td></tr>
            <tr><td class="label">Nama MD</td><td>${mainDealerName}</td></tr>
            <tr><td class="label">Alamat Lengkap MD</td><td>${mainDealerAddress}</td></tr>
            <tr><td class="label">Produk Advan</td><td>${productName}</td></tr>
            <tr><td class="label">Nomor Seri (SN)</td><td><code>${serialNumber}</code></td></tr>
            <tr><td class="label">Tanggal Beli</td><td>${purchaseDate}</td></tr>
            <tr><td class="label">Kendala / Kerusakan</td><td>${issueDescription}</td></tr>
            <tr><td class="label">Status Saat Ini</td><td><span style="color:#d97706; font-weight:bold;">PENDING (Dalam Pemeriksaan)</span></td></tr>
          </table>
        </div>

        <p>Tim VANCARE akan melakukan verifikasi data dan kelengkapan bukti dalam waktu maksimal <strong>1 x 24 Jam Kerja</strong>. Anda akan menerima notifikasi email berikutnya setelah permohonan disetujui.</p>
      </div>
      <div class="footer">
        <p>Email ini dikirim secara otomatis oleh Sistem VANCARE Advan Indonesia.</p>
      </div>
    </div>
  </body>
  </html>
  `;

  if (!transporter) {
    console.log(`[Mailer Mock] Email penerimaan klaim dikirim ke: ${customerEmail} (Tiket: ${sanitizeHeaderValue(claim.ticket_number)})`);
    return { success: true, mocked: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: customerEmail,
      subject: `[VANCARE ADVAN] Penerimaan Tiket Klaim Garansi #${sanitizeHeaderValue(claim.ticket_number)} - ${sanitizeHeaderValue(claim.product_name)}`,
      html: htmlContent,
      attachments: LOGO_ATTACHMENT
    });
    console.log(`[Mailer] Email tanda terima berhasil terkirim: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Mailer] Gagal mengirim email tanda terima:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Kirim email konfirmasi klaim garansi DISETUJUI (APPROVED) ke pelanggan
 * @param {Object} claim - Data klaim lengkap
 */
async function sendClaimApprovalEmail(claim) {
  if (!claim || !isValidEmailAddress(claim.customer_email)) {
    return { success: false, error: 'Alamat email pelanggan tidak valid.' };
  }

  const customerEmail = claim.customer_email.trim().toLowerCase();
  const customerName = escapeHtml(claim.customer_name);
  const ticketNumber = escapeHtml(claim.ticket_number);
  const mainDealerName = escapeHtml(claim.main_dealer_name || claim.nama_md || '-');
  const mainDealerAddress = escapeHtml(claim.main_dealer_address || claim.alamat_md || '-');
  const productName = escapeHtml(claim.product_name);
  const serialNumber = escapeHtml(claim.serial_number);
  const approvedDate = escapeHtml(formatDateIndo(new Date()));
  const issueDescription = escapeHtml(claim.issue_description).replace(/\r?\n/g, '<br>');
  const transporter = createTransporter();
  const fromName = process.env.EMAIL_FROM_NAME || 'VANCARE Advan Customer Care';
  const fromAddress = process.env.EMAIL_USER || 'no-reply@vancare.advan.id';

  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
      .container { max-width: 620px; background: #ffffff; margin: 0 auto; border-radius: 14px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.08); }
      .header { background: linear-gradient(135deg, #070e24 0%, #0c1736 50%, #e6007e 100%); padding: 35px 25px; text-align: center; color: #ffffff; }
      .header-icon { font-size: 40px; margin-bottom: 10px; }
      .header h1 { margin: 0 0 6px 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px; }
      .badge-approved { display: inline-block; background-color: #ffffff; color: #e6007e; padding: 8px 22px; border-radius: 30px; font-weight: 800; font-size: 15px; margin-top: 12px; box-shadow: 0 4px 15px rgba(230,0,126,0.3); }
      .content { padding: 30px 28px; line-height: 1.6; }
      .greeting { font-size: 16px; margin-bottom: 15px; }
      .card-ticket { background: #fdf2f8; border: 1px solid #fbcfe8; border-radius: 10px; padding: 18px; margin: 20px 0; }
      .card-ticket table { width: 100%; border-collapse: collapse; font-size: 14px; }
      .card-ticket td { padding: 8px 6px; }
      .card-ticket td.title { color: #64748b; font-weight: 600; width: 35%; }
      .card-ticket td.val { color: #0f172a; font-weight: 600; }
      .steps-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 20px; margin: 25px 0; }
      .steps-box h3 { margin: 0 0 12px 0; color: #166534; font-size: 16px; }
      .step-item { display: flex; align-items: baseline; margin-bottom: 12px; font-size: 14px; color: #1e293b; line-height: 1.6; }
      .step-num { font-size: 14px; color: #1e293b; font-weight: normal; margin-right: 8px; flex-shrink: 0; }
      .service-center { background: #fdf2f8; border-left: 4px solid #e6007e; padding: 15px; border-radius: 6px; margin-top: 20px; font-size: 13px; line-height: 1.6; color: #831843; }
      .footer { background: #070e24; color: #94a3b8; text-align: center; padding: 25px 20px; font-size: 12px; line-height: 1.6; }
      .footer strong { color: #f8fafc; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <div style="text-align: center; margin-bottom: 12px;">
          <img src="cid:advanLogo" alt="ADVAN" style="height: 48px; max-width: 180px; width: auto; object-fit: contain; display: inline-block;">
          <div style="font-size: 22px; font-weight: 900; letter-spacing: 2px; color: #ffffff; margin-top: 4px;">
            VAN<span style="color: #e6007e;">CARE</span>
          </div>
        </div>
        <h1>KLAIM GARANSI DISETUJUI</h1>
        <p style="margin: 0; opacity: 0.95; font-size: 13px;">Layanan Purna Jual Resmi VANCARE Advan</p>
        <div class="badge-approved">STATUS: APPROVED</div>
      </div>
      
      <div class="content">
        <div class="greeting">
          Yth. Bpk/Ibu <strong>${customerName}</strong>,
        </div>
        <p>Kabar baik! Permohonan klaim garansi untuk produk Advan Anda telah diverifikasi dan <strong>RESMI DISETUJUI</strong> oleh Tim Manajemen Garansi VANCARE.</p>
        
        <div class="card-ticket">
          <table>
            <tr><td class="title">Nomor Tiket</td><td class="val"><span style="color:#047857; font-size:16px;">${ticketNumber}</span></td></tr>
            <tr><td class="title">Nama MD</td><td class="val">${mainDealerName}</td></tr>
            <tr><td class="title">Alamat Lengkap MD</td><td class="val">${mainDealerAddress}</td></tr>
            <tr><td class="title">Nama Produk</td><td class="val">${productName}</td></tr>
            <tr><td class="title">Serial Number (SN)</td><td class="val">${serialNumber}</td></tr>
            <tr><td class="title">Tanggal Disetujui</td><td class="val">${approvedDate}</td></tr>
            <tr><td class="title">Kerusakan Dilaporkan</td><td class="val">${issueDescription}</td></tr>
          </table>
        </div>

        <div class="steps-box">
          <h3>Panduan Langkah Penanganan Unit:</h3>
          <div class="step-item">
            <span class="step-num">1.</span>
            <div><strong>Cetak / Simpan Nomor Tiket:</strong> Tunjukkan email ini atau catat nomor tiket <strong>${ticketNumber}</strong> saat menyerahkan unit.</div>
          </div>
          <div class="step-item">
            <span class="step-num">2.</span>
            <div><strong>Kelengkapan Unit:</strong> Sertakan unit perangkat beserta aksesoris bawaan (charger/kabel) dan kartu garansi/faktur pembelian (jika ada).</div>
          </div>
          <div class="step-item">
            <span class="step-num">3.</span>
            <div><strong>Kunjungan atau Pengiriman:</strong> Anda dapat langsung datang ke Service Center VANCARE terdekat atau mengirimkan unit via kurir/ekspedisi yang aman.</div>
          </div>
        </div>

        <div class="service-center">
          <strong>Pusat Layanan Utama VANCARE Advan:</strong><br>
          Gedung VANCARE Service Center Advan Indonesia<br>
          Blok 23A, Jl. Kw. Industri Candi Tahap V Jl. Gatot Subroto, Ngaliyan, Kec. Ngaliyan, Kota Semarang, Jawa Tengah 50184, Indonesia<br>
          Jam Operasional: Senin - Sabtu (08.30 - 17.00 WIB)<br>
          Hotline / WhatsApp Care: <strong>0812-3456-7890</strong>
        </div>
      </div>

      <div class="footer">
        <p>Terima kasih telah mempercayakan perangkat Anda kepada produk lokal bergaransi resmi Advan Indonesia.<br>
        <strong>Tim Layanan Garansi & Perbaikan VANCARE Advan</strong></p>
      </div>
    </div>
  </body>
  </html>
  `;

  if (!transporter) {
    console.log(`========================================================================`);
    console.log(`[Mailer Mock] NOTIFIKASI APPROVAL DIKIRIM KE: ${customerEmail}`);
    console.log(`Subjek: [KLAIM DISETUJUI] Tiket #${sanitizeHeaderValue(claim.ticket_number)} - ${sanitizeHeaderValue(claim.product_name)}`);
    console.log(`Pelanggan: ${sanitizeHeaderValue(claim.customer_name)} | SN: ${sanitizeHeaderValue(claim.serial_number)}`);
    console.log(`========================================================================`);
    return { success: true, mocked: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: customerEmail,
      subject: `[KLAIM DISETUJUI] Permohonan Garansi VANCARE Advan #${sanitizeHeaderValue(claim.ticket_number)}`,
      html: htmlContent,
      attachments: LOGO_ATTACHMENT
    });
    console.log(`[Mailer] Notifikasi Approval berhasil terkirim ke ${customerEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Mailer] Gagal mengirim email approval:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Kirim email pemberitahuan klaim garansi DITOLAK (REJECTED) ke pelanggan
 * @param {Object} claim - Data klaim lengkap dengan rejected_reason
 */
async function sendClaimRejectionEmail(claim) {
  if (!claim || !isValidEmailAddress(claim.customer_email)) {
    return { success: false, error: 'Alamat email pelanggan tidak valid.' };
  }

  const customerEmail = claim.customer_email.trim().toLowerCase();
  const customerName = escapeHtml(claim.customer_name);
  const ticketNumber = escapeHtml(claim.ticket_number);
  const mainDealerName = escapeHtml(claim.main_dealer_name || claim.nama_md || '-');
  const mainDealerAddress = escapeHtml(claim.main_dealer_address || claim.alamat_md || '-');
  const productName = escapeHtml(claim.product_name);
  const serialNumber = escapeHtml(claim.serial_number);
  const rejectedReason = escapeHtml(
    claim.rejected_reason || 'Tidak memenuhi syarat & ketentuan masa garansi resmi Advan Indonesia.'
  ).replace(/\r?\n/g, '<br>');
  const transporter = createTransporter();
  const fromName = process.env.EMAIL_FROM_NAME || 'VANCARE Advan Customer Care';
  const fromAddress = process.env.EMAIL_USER || 'no-reply@vancare.advan.id';

  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
      .container { max-width: 600px; background: #ffffff; margin: 0 auto; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); }
      .header { background: linear-gradient(135deg, #090a0f 0%, #1c1f2e 100%); padding: 30px 25px; text-align: center; color: #ffffff; }
      .header h1 { margin: 0 0 6px 0; font-size: 22px; font-weight: 700; color: #f43f5e; }
      .badge-rejected { display: inline-block; background-color: #f43f5e; color: #ffffff; padding: 6px 18px; border-radius: 20px; font-weight: bold; font-size: 13px; margin-top: 10px; }
      .content { padding: 30px 25px; line-height: 1.6; font-size: 14px; }
      .reason-box { background: #fff1f2; border-left: 4px solid #f43f5e; padding: 15px; border-radius: 6px; margin: 20px 0; color: #881337; }
      .info-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
      .info-table td { padding: 8px 4px; border-bottom: 1px solid #f1f5f9; }
      .info-table td.label { color: #64748b; font-weight: 600; width: 35%; }
      .footer { background: #090a0f; color: #94a3b8; text-align: center; padding: 20px; font-size: 12px; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <div style="text-align: center; margin-bottom: 12px;">
          <img src="cid:advanLogo" alt="ADVAN" style="height: 48px; max-width: 180px; width: auto; object-fit: contain; display: inline-block;">
          <div style="font-size: 22px; font-weight: 900; letter-spacing: 2px; color: #ffffff; margin-top: 4px;">
            VAN<span style="color: #e6007e;">CARE</span>
          </div>
        </div>
        <h1 style="margin: 0 0 6px 0; font-size: 20px; font-weight: 700; color: #f43f5e;">KLAIM GARANSI TIDAK DAPAT DISETUJUI</h1>
        <p style="margin: 0; font-size: 13px; opacity: 0.85; color: #cbd5e1;">Pemberitahuan Status Klaim VANCARE Advan</p>
        <div class="badge-rejected">STATUS: DITOLAK (REJECTED)</div>
      </div>
      <div class="content">
        <p>Yth. Bpk/Ibu <strong>${customerName}</strong>,</p>
        <p>Terima kasih telah mengajukan klaim garansi untuk produk Advan Anda. Berdasarkan hasil verifikasi dokumen dan bukti yang diajukan oleh tim teknisi VANCARE, kami menyampaikan bahwa permohonan klaim tiket <strong>#${ticketNumber}</strong> saat ini <strong>belum dapat disetujui</strong>.</p>
        
        <div class="reason-box">
          <strong>Alasan Penolakan:</strong><br>
          <p style="margin: 6px 0 0 0;">${rejectedReason}</p>
        </div>

        <table class="info-table">
          <tr><td class="label">Nomor Tiket</td><td><strong>${ticketNumber}</strong></td></tr>
          <tr><td class="label">Nama MD</td><td>${mainDealerName}</td></tr>
          <tr><td class="label">Alamat Lengkap MD</td><td>${mainDealerAddress}</td></tr>
          <tr><td class="label">Produk Advan</td><td>${productName}</td></tr>
          <tr><td class="label">Serial Number (SN)</td><td><code>${serialNumber}</code></td></tr>
        </table>

        <p style="margin-top: 20px;">
          Jika Anda memerlukan penjelasan lebih lanjut atau ingin melakukan servis berbayar di luar garansi resmi, silakan hubungi Customer Care VANCARE melalui WhatsApp resmi kami.
        </p>
      </div>
      <div class="footer">
        Hotline WhatsApp: 0812-3456-7890 | Blok 23A, Jl. Kw. Industri Candi Tahap V Jl. Gatot Subroto, Ngaliyan, Kec. Ngaliyan, Kota Semarang, Jawa Tengah 50184, Indonesia<br>
        &copy; 2026 Advan Indonesia. All rights reserved.
      </div>
    </div>
  </body>
  </html>
  `;

  if (!transporter) {
    console.log(`[Mailer Mock] Email penolakan klaim #${sanitizeHeaderValue(claim.ticket_number)} terkirim ke: ${customerEmail}`);
    return { success: true, mocked: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: customerEmail,
      subject: `[STATUS KLAIM] Pemberitahuan Klaim Garansi VANCARE Advan #${sanitizeHeaderValue(claim.ticket_number)}`,
      html: htmlContent,
      attachments: LOGO_ATTACHMENT
    });
    console.log(`[Mailer] Notifikasi penolakan berhasil terkirim ke ${customerEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Mailer] Gagal mengirim email penolakan:`, err.message);
    return { success: false, error: err.message };
  }
}

module.exports = {
  sendClaimReceivedEmail,
  sendClaimApprovalEmail,
  sendClaimRejectionEmail,
  isValidEmailAddress
};

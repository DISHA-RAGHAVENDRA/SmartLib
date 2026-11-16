import QRCode from 'qrcode';

export async function generateBookQR(bookId: string, title: string, isbn: string): Promise<string> {
  try {
    const payload = JSON.stringify({
      app: 'smartlib',
      bookId,
      isbn,
      title,
      timestamp: Date.now(),
    });
    return await QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      color: {
        dark: '#1e293b',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('Failed to generate QR:', err);
    return '';
  }
}

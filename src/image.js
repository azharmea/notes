// ছবি ছোট করা। iPhone-এর Safari webp বানাতে পারে না, তাই সেখানে jpeg।
export async function shrink(file, fit = (w, h) => Math.min(1, 1800 / Math.max(w, h))) {
  const bmp = await createImageBitmap(file), k = fit(bmp.width, bmp.height), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
  const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close?.();
  const to = type => new Promise(r => cv.toBlob(r, type, .86));
  let b = await to('image/webp'); if (b?.type === 'image/webp') return b;
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  b = await to('image/jpeg'); if (!b) throw new Error('image'); return b;
}

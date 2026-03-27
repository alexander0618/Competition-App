const CATEGORIES = ['Junior', 'Open', 'Family', 'Seniori', 'Veterani', 'Elite', 'Feminin'];

async function apiCall(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Răspuns invalid de la server.');
  }
  if (!res.ok) throw new Error(data.error || 'Eroare');
  return data;
}

export { CATEGORIES, apiCall };
